-- PRINCESS RAHMA 0004: online ordering for the beauty shop.
-- Run AFTER 0001, 0002 and 0003. Safe to run more than once. Changes no existing rows.
--
-- Customers cannot write to the orders tables directly. They call place_order(), which checks everything on the
-- server: it takes prices from the products table (never from the browser), reserves stock atomically, applies the
-- delivery rules from the salon's shop settings and records the order, its lines and its payment in one step.
begin;

-- 1. What an order needs to remember ------------------------------------------------------------------------
alter table public.orders add column if not exists fulfilment text not null default 'delivery';
alter table public.orders add column if not exists payment_method text not null default 'cash_on_delivery';
alter table public.orders add column if not exists customer_phone text;
alter table public.orders add column if not exists stock_restored boolean not null default false;

alter table public.orders drop constraint if exists orders_fulfilment_check;
alter table public.orders add constraint orders_fulfilment_check check (fulfilment in ('delivery', 'pickup'));
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check check (payment_method in ('cash_on_delivery', 'pay_at_salon', 'card_online'));
alter table public.orders drop constraint if exists orders_phone_format;
alter table public.orders add constraint orders_phone_format check (customer_phone is null or customer_phone ~ '^[+0-9 ()-]{6,20}$') not valid;

create index if not exists orders_customer_created_idx on public.orders (customer_id, created_at desc);
create index if not exists orders_status_created_idx on public.orders (status, created_at desc);
create index if not exists payments_order_idx on public.payments (order_id);

-- 2. Shop settings the website may read (delivery fee, which options are open) ------------------------------
drop policy if exists "public reads shop settings" on public.site_settings;
create policy "public reads shop settings" on public.site_settings for select to anon, authenticated using (key = 'public_shop');
insert into public.site_settings (key, value) values
  ('public_shop', '{"delivery_enabled": true, "pickup_enabled": true, "cash_on_delivery_enabled": true, "card_online_enabled": false, "delivery_fee_dzd": 600, "free_delivery_over_dzd": 10000}'::jsonb)
on conflict (key) do nothing;

-- 3. Placing an order ------------------------------------------------------------------------------------------
create or replace function public.place_order(
  p_items jsonb, p_fulfilment text, p_payment_method text, p_recipient_name text, p_phone text,
  p_wilaya text, p_city text, p_address text, p_instructions text, p_note text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_set jsonb;
  v_order public.orders;
  v_line record;
  v_prod record;
  v_subtotal numeric := 0;
  v_fee numeric := 0;
  v_free numeric;
  v_pay_status public.payment_status;
begin
  if v_uid is null then raise exception 'sign_in_required'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and is_active) then raise exception 'account_inactive'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then raise exception 'invalid_items'; end if;
  if p_fulfilment not in ('delivery', 'pickup') then raise exception 'invalid_fulfilment'; end if;
  if p_payment_method not in ('cash_on_delivery', 'pay_at_salon', 'card_online') then raise exception 'payment_not_allowed'; end if;

  v_set := coalesce((select value from public.site_settings where key = 'public_shop'), '{}'::jsonb);
  if p_fulfilment = 'delivery' and coalesce((v_set ->> 'delivery_enabled')::boolean, true) is not true then raise exception 'delivery_disabled'; end if;
  if p_fulfilment = 'pickup' and coalesce((v_set ->> 'pickup_enabled')::boolean, true) is not true then raise exception 'pickup_disabled'; end if;
  -- Cash is for deliveries, paying at the salon is for pick-ups, cards work for both when the salon has switched them on.
  if p_payment_method = 'cash_on_delivery' and (p_fulfilment <> 'delivery' or coalesce((v_set ->> 'cash_on_delivery_enabled')::boolean, true) is not true) then raise exception 'payment_not_allowed'; end if;
  if p_payment_method = 'pay_at_salon' and p_fulfilment <> 'pickup' then raise exception 'payment_not_allowed'; end if;
  if p_payment_method = 'card_online' and coalesce((v_set ->> 'card_online_enabled')::boolean, false) is not true then raise exception 'payment_not_allowed'; end if;

  if p_phone is null or p_phone !~ '^[+0-9 ()-]{6,20}$' then raise exception 'invalid_phone'; end if;
  if p_recipient_name is null or length(btrim(p_recipient_name)) not between 2 and 120 then raise exception 'invalid_name'; end if;
  if p_fulfilment = 'delivery' and (coalesce(length(btrim(p_wilaya)), 0) < 2 or coalesce(length(btrim(p_address)), 0) < 4) then raise exception 'address_required'; end if;

  v_pay_status := case when p_payment_method = 'card_online' then 'pending'::public.payment_status else 'unpaid'::public.payment_status end;
  insert into public.orders (customer_id, fulfilment, payment_method, customer_phone, payment_status, customer_note, address_snapshot)
  values (v_uid, p_fulfilment, p_payment_method, btrim(p_phone), v_pay_status, nullif(left(btrim(coalesce(p_note, '')), 1000), ''),
          case when p_fulfilment = 'delivery' then jsonb_build_object(
            'recipient_name', btrim(p_recipient_name), 'phone', btrim(p_phone), 'wilaya', btrim(p_wilaya), 'city', nullif(btrim(coalesce(p_city, '')), ''),
            'address_line', btrim(p_address), 'delivery_instructions', nullif(left(btrim(coalesce(p_instructions, '')), 500), ''))
          else jsonb_build_object('recipient_name', btrim(p_recipient_name), 'phone', btrim(p_phone)) end)
  returning * into v_order;

  -- Lines are processed in a fixed order, so two customers ordering the same products cannot block each other.
  for v_line in
    select x.product_id, sum(x.quantity)::int as qty
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity int)
    group by x.product_id order by x.product_id
  loop
    if v_line.product_id is null or v_line.qty < 1 or v_line.qty > 20 then raise exception 'invalid_quantity'; end if;
    select p.id, p.name, p.price_dzd, p.stock_quantity, p.is_active into v_prod from public.products p where p.id = v_line.product_id for update;
    if not found or not v_prod.is_active then raise exception 'product_unavailable' using detail = v_line.product_id::text; end if;
    if v_prod.stock_quantity < v_line.qty then raise exception 'out_of_stock' using detail = v_line.product_id::text, hint = v_prod.stock_quantity::text; end if;
    insert into public.order_items (order_id, product_id, product_name_snapshot, quantity, unit_price_dzd, line_total_dzd)
    values (v_order.id, v_prod.id, v_prod.name, v_line.qty, v_prod.price_dzd, v_prod.price_dzd * v_line.qty);
    update public.products set stock_quantity = stock_quantity - v_line.qty where id = v_prod.id;
    insert into public.inventory_movements (product_id, quantity_change, reason, reference, created_by)
    values (v_prod.id, -v_line.qty, 'order', v_order.order_number, v_uid);
    v_subtotal := v_subtotal + v_prod.price_dzd * v_line.qty;
  end loop;

  if p_fulfilment = 'delivery' then
    v_free := nullif(v_set ->> 'free_delivery_over_dzd', '')::numeric;
    v_fee := case when v_free is not null and v_free > 0 and v_subtotal >= v_free then 0 else coalesce((v_set ->> 'delivery_fee_dzd')::numeric, 0) end;
  end if;
  update public.orders set subtotal_dzd = v_subtotal, delivery_fee_dzd = v_fee, total_dzd = v_subtotal + v_fee where id = v_order.id returning * into v_order;
  insert into public.payments (order_id, provider, amount_dzd, status)
  values (v_order.id, case p_payment_method when 'card_online' then 'chargily' when 'cash_on_delivery' then 'cash' else 'salon' end, v_order.total_dzd, 'pending');

  return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number, 'total_dzd', v_order.total_dzd,
                            'payment_method', v_order.payment_method, 'payment_status', v_order.payment_status);
end $$;

-- 4. Closing an order puts its stock back, exactly once; a closed order cannot be re-opened --------------------
create or replace function private.orders_before_update() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_line record;
begin
  if old.status in ('cancelled', 'refunded') and new.status not in ('cancelled', 'refunded') then raise exception 'order_closed'; end if;
  if new.status in ('cancelled', 'refunded') and old.status not in ('cancelled', 'refunded') and not new.stock_restored then
    for v_line in select product_id, quantity from public.order_items where order_id = new.id and product_id is not null order by product_id loop
      update public.products set stock_quantity = stock_quantity + v_line.quantity where id = v_line.product_id;
      insert into public.inventory_movements (product_id, quantity_change, reason, reference) values (v_line.product_id, v_line.quantity, 'order_cancelled', new.order_number);
    end loop;
    new.stock_restored := true;
    if new.payment_status in ('unpaid', 'pending') then
      update public.payments set status = 'failed' where order_id = new.id and status = 'pending';
    end if;
  end if;
  return new;
end $$;
revoke all on function private.orders_before_update() from public;
drop trigger if exists orders_before_update on public.orders;
create trigger orders_before_update before update on public.orders for each row execute function private.orders_before_update();

-- 5. A customer may cancel her own order while it has not been prepared or paid -------------------------------
create or replace function public.cancel_my_order(p_order uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order and customer_id = auth.uid() for update;
  if not found then raise exception 'order_not_found'; end if;
  if v_order.status <> 'pending' or v_order.payment_status not in ('unpaid', 'pending', 'failed') then raise exception 'order_not_cancellable'; end if;
  update public.orders set status = 'cancelled' where id = v_order.id;
  return jsonb_build_object('order_id', v_order.id, 'status', 'cancelled');
end $$;

-- 6. Salon team: record that cash was collected --------------------------------------------------------------
create or replace function public.staff_mark_order_paid(p_order uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(private.is_manager_or_owner(), false) then raise exception 'not_allowed'; end if;
  update public.payments set status = 'paid', paid_at = now() where order_id = p_order and status in ('pending', 'failed');
  update public.orders set payment_status = 'paid' where id = p_order and status not in ('cancelled', 'refunded');
  if not found then raise exception 'order_not_found'; end if;
  return jsonb_build_object('order_id', p_order, 'payment_status', 'paid');
end $$;

-- 7. Online card payments: only the website's server (service role) may call these ----------------------------
create or replace function public.attach_payment_reference(p_order uuid, p_provider text, p_reference text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- A new payment attempt (also after a failed one) puts the payment back to "pending".
  update public.payments set provider = p_provider, provider_reference = p_reference, status = 'pending' where order_id = p_order and status in ('pending', 'failed');
  update public.orders set payment_status = 'pending' where id = p_order and payment_status = 'failed' and status = 'pending';
end $$;

create or replace function public.record_payment_result(p_order uuid, p_reference text, p_paid boolean, p_amount numeric) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order for update;
  if not found then raise exception 'order_not_found'; end if;
  if v_order.payment_method <> 'card_online' then raise exception 'not_a_card_order'; end if;
  if v_order.payment_status = 'paid' then return jsonb_build_object('order_id', p_order, 'payment_status', 'paid', 'repeat', true); end if;
  if p_paid then
    if v_order.status in ('cancelled', 'refunded') then raise exception 'order_closed'; end if;
    if p_amount is distinct from v_order.total_dzd then raise exception 'amount_mismatch'; end if;
    update public.payments set status = 'paid', paid_at = now(), provider_reference = coalesce(p_reference, provider_reference) where order_id = p_order and status <> 'paid';
    update public.orders set payment_status = 'paid', status = case when status = 'pending' then 'processing'::public.order_status else status end where id = p_order;
    return jsonb_build_object('order_id', p_order, 'payment_status', 'paid');
  end if;
  update public.payments set status = 'failed' where order_id = p_order and status = 'pending';
  update public.orders set payment_status = 'failed' where id = p_order and payment_status = 'pending';
  return jsonb_build_object('order_id', p_order, 'payment_status', 'failed');
end $$;

-- Card orders that were never paid free their stock again after a while.
create or replace function public.expire_unpaid_card_orders(p_minutes int default 120) returns int
language plpgsql security definer set search_path = '' as $$
declare v_count int;
begin
  with gone as (
    update public.orders set status = 'cancelled'
    where payment_method = 'card_online' and status = 'pending' and payment_status in ('pending', 'failed')
      and created_at < now() - make_interval(mins => p_minutes)
    returning id)
  select count(*) into v_count from gone;
  return v_count;
end $$;

-- 8. Who may call what ----------------------------------------------------------------------------------------
revoke all on function public.place_order(jsonb, text, text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.place_order(jsonb, text, text, text, text, text, text, text, text, text) to authenticated;
revoke all on function public.cancel_my_order(uuid) from public, anon;
grant execute on function public.cancel_my_order(uuid) to authenticated;
revoke all on function public.staff_mark_order_paid(uuid) from public, anon;
grant execute on function public.staff_mark_order_paid(uuid) to authenticated;
revoke all on function public.attach_payment_reference(uuid, text, text) from public, anon, authenticated;
revoke all on function public.record_payment_result(uuid, text, boolean, numeric) from public, anon, authenticated;
revoke all on function public.expire_unpaid_card_orders(int) from public, anon, authenticated;
grant execute on function public.attach_payment_reference(uuid, text, text) to service_role;
grant execute on function public.record_payment_result(uuid, text, boolean, numeric) to service_role;
grant execute on function public.expire_unpaid_card_orders(int) to service_role;

commit;
