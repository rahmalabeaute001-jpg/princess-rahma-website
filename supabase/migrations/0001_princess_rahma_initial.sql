-- PRINCESS RAHMA — initial Supabase schema
-- Run once in Supabase SQL Editor on a NEW, dedicated Princess Rahma project.
-- Do not run against Eagle Eye or any other existing application database.
-- Sample service prices below are placeholders and must be edited by the salon owner.

begin;

create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public;

create type public.app_role as enum ('customer', 'staff', 'manager', 'owner');
create type public.appointment_status as enum ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');
create type public.order_status as enum ('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded');
create type public.payment_status as enum ('unpaid', 'pending', 'paid', 'failed', 'refunded');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  preferred_language text not null default 'ar' check (preferred_language in ('ar','fr','en')),
  role public.app_role not null default 'customer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.service_categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  short_description text,
  description text,
  duration_minutes integer not null default 60 check (duration_minutes between 5 and 600),
  price_dzd numeric(12,2) not null default 0 check (price_dzd >= 0),
  image_url text,
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  display_name text not null,
  job_title text,
  bio text,
  photo_url text,
  is_bookable boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.staff_service_assignments (
  staff_id uuid not null references public.staff_members(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  primary key (staff_id, service_id)
);

create table public.staff_availability (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_members(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  is_available boolean not null default true,
  check (end_time > start_time),
  unique (staff_id, weekday, start_time)
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  service_id uuid not null references public.services(id) on delete restrict,
  staff_id uuid references public.staff_members(id) on delete set null,
  requested_at timestamptz not null,
  status public.appointment_status not null default 'pending',
  customer_note text,
  internal_note text,
  quoted_price_dzd numeric(12,2) check (quoted_price_dzd is null or quoted_price_dzd >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index appointments_customer_idx on public.appointments(customer_id, requested_at desc);
create index appointments_schedule_idx on public.appointments(requested_at, status);

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  display_order integer not null default 0,
  is_active boolean not null default true
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.product_categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  sku text unique,
  brand text,
  description text,
  price_dzd numeric(12,2) not null default 0 check (price_dzd >= 0),
  compare_at_price_dzd numeric(12,2) check (compare_at_price_dzd is null or compare_at_price_dzd >= price_dzd),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  image_url text,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  quantity_change integer not null check (quantity_change <> 0),
  reason text not null,
  reference text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  recipient_name text not null,
  phone text not null,
  wilaya text,
  city text,
  address_line text not null,
  postal_code text,
  delivery_instructions text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('PR-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'unpaid',
  subtotal_dzd numeric(12,2) not null default 0 check (subtotal_dzd >= 0),
  delivery_fee_dzd numeric(12,2) not null default 0 check (delivery_fee_dzd >= 0),
  total_dzd numeric(12,2) not null default 0 check (total_dzd >= 0),
  address_snapshot jsonb,
  customer_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name_snapshot text not null,
  quantity integer not null check (quantity > 0),
  unit_price_dzd numeric(12,2) not null check (unit_price_dzd >= 0),
  line_total_dzd numeric(12,2) not null check (line_total_dzd >= 0)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  appointment_id uuid references public.appointments(id) on delete set null,
  provider text,
  provider_reference text,
  amount_dzd numeric(12,2) not null check (amount_dzd >= 0),
  currency text not null default 'DZD',
  status public.payment_status not null default 'pending',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(order_id, appointment_id) = 1)
);

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  carrier text,
  tracking_number text,
  status text not null default 'awaiting_fulfilment',
  dispatched_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  title text,
  body text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  check (num_nonnulls(service_id, product_id) = 1)
);

create table public.beauty_articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  body text not null,
  cover_image_url text,
  language text not null default 'ar' check (language in ('ar','fr','en')),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  published_at timestamptz,
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  code text unique,
  discount_percent numeric(5,2) check (discount_percent between 0 and 100),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null,
  sender_email text,
  sender_phone text,
  subject text,
  message text not null,
  status text not null default 'new' check (status in ('new','in_progress','resolved','spam')),
  created_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Private role checks. Authorization is stored in profiles, never in user-editable auth metadata.
create or replace function private.is_staff_or_higher()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_active and p.role in ('staff','manager','owner'));
$$;
create or replace function private.is_manager_or_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_active and p.role in ('manager','owner'));
$$;
create or replace function private.is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_active and p.role = 'owner');
$$;
revoke all on function private.is_staff_or_higher() from public;
revoke all on function private.is_manager_or_owner() from public;
revoke all on function private.is_owner() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_staff_or_higher() to authenticated;
grant execute on function private.is_manager_or_owner() to authenticated;
grant execute on function private.is_owner() to authenticated;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'full_name',''))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.handle_new_user() to supabase_auth_admin;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
revoke all on function private.set_updated_at() from public;

create trigger profiles_updated_at before update on public.profiles for each row execute function private.set_updated_at();
create trigger services_updated_at before update on public.services for each row execute function private.set_updated_at();
create trigger appointments_updated_at before update on public.appointments for each row execute function private.set_updated_at();
create trigger products_updated_at before update on public.products for each row execute function private.set_updated_at();
create trigger orders_updated_at before update on public.orders for each row execute function private.set_updated_at();
create trigger articles_updated_at before update on public.beauty_articles for each row execute function private.set_updated_at();

-- RLS on every table in the exposed public schema.
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- Public catalogue reads.
create policy "active service categories are public" on public.service_categories for select to anon, authenticated using (is_active);
create policy "active services are public" on public.services for select to anon, authenticated using (is_active);
create policy "active product categories are public" on public.product_categories for select to anon, authenticated using (is_active);
create policy "active products are public" on public.products for select to anon, authenticated using (is_active);
create policy "published beauty articles are public" on public.beauty_articles for select to anon, authenticated using (status = 'published');
create policy "published reviews are public" on public.reviews for select to anon, authenticated using (is_published);
create policy "active promotions are public" on public.promotions for select to anon, authenticated using (is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));

-- Profile access: users can see and edit only their own basic profile fields.
create policy "users read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.is_staff_or_higher()));
create policy "users update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "staff manage profiles" on public.profiles for update to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));

-- Staff and owner management of operational data.
create policy "staff manage service categories" on public.service_categories for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "staff manage services" on public.services for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "staff manage staff members" on public.staff_members for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "staff manage staff assignments" on public.staff_service_assignments for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "staff manage availability" on public.staff_availability for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));

create policy "customers and assigned staff read appointments" on public.appointments for select to authenticated using (
  customer_id = (select auth.uid())
  or (select private.is_manager_or_owner())
  or exists (select 1 from public.staff_members sm where sm.id = appointments.staff_id and sm.profile_id = (select auth.uid()) and sm.is_active)
);
create policy "customers request own appointments" on public.appointments for insert to authenticated with check (
  customer_id = (select auth.uid()) and status = 'pending' and staff_id is null
  and internal_note is null and quoted_price_dzd is null and requested_at > now()
  and exists (select 1 from public.services s where s.id = appointments.service_id and s.is_active)
);
create policy "managers update appointments" on public.appointments for update to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "assigned staff update appointments" on public.appointments for update to authenticated using (
  exists (select 1 from public.staff_members sm where sm.id = appointments.staff_id and sm.profile_id = (select auth.uid()) and sm.is_active)
) with check (
  exists (select 1 from public.staff_members sm where sm.id = appointments.staff_id and sm.profile_id = (select auth.uid()) and sm.is_active)
);

create policy "staff manage product categories" on public.product_categories for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "staff manage products" on public.products for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "staff read inventory movements" on public.inventory_movements for select to authenticated using ((select private.is_staff_or_higher()));
create policy "managers manage inventory movements" on public.inventory_movements for insert to authenticated with check ((select private.is_manager_or_owner()) and (created_by is null or created_by = (select auth.uid())));

create policy "customers manage own addresses" on public.customer_addresses for all to authenticated using (customer_id = (select auth.uid()) or (select private.is_manager_or_owner())) with check (customer_id = (select auth.uid()) or (select private.is_manager_or_owner()));
create policy "customers read own orders" on public.orders for select to authenticated using (customer_id = (select auth.uid()) or (select private.is_staff_or_higher()));
create policy "staff manage orders" on public.orders for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "customers read own order items" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = (select auth.uid()) or (select private.is_staff_or_higher()))));
create policy "staff manage order items" on public.order_items for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "staff manage payments" on public.payments for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "staff manage deliveries" on public.deliveries for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));

create policy "customers create own reviews" on public.reviews for insert to authenticated with check (customer_id = (select auth.uid()) and is_published = false);
create policy "customers read own reviews" on public.reviews for select to authenticated using (customer_id = (select auth.uid()) or (select private.is_manager_or_owner()));
create policy "managers moderate reviews" on public.reviews for update to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "staff manage articles" on public.beauty_articles for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "staff manage promotions" on public.promotions for all to authenticated using ((select private.is_manager_or_owner())) with check ((select private.is_manager_or_owner()));
create policy "users read own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()) or (select private.is_manager_or_owner()));
create policy "users update own notifications" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "staff manage notifications" on public.notifications for insert to authenticated with check ((select private.is_staff_or_higher()));
create policy "anyone can send contact message" on public.contact_messages for insert to anon, authenticated with check (length(trim(message)) between 5 and 5000);
create policy "staff read contact messages" on public.contact_messages for select to authenticated using ((select private.is_staff_or_higher()));
create policy "staff update contact messages" on public.contact_messages for update to authenticated using ((select private.is_staff_or_higher())) with check ((select private.is_staff_or_higher()));
create policy "staff delete contact messages" on public.contact_messages for delete to authenticated using ((select private.is_staff_or_higher()));
create policy "public read public site settings" on public.site_settings for select to anon, authenticated using (key in ('public_business_profile','public_contact','public_social_links'));
create policy "owner manage site settings" on public.site_settings for all to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));

-- Explicit Data API grants. RLS above remains the row-level security boundary.
grant usage on schema public to anon, authenticated;
grant select on public.service_categories, public.services, public.product_categories, public.products, public.beauty_articles, public.reviews, public.promotions to anon, authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select on public.profiles to authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, phone, preferred_language) on public.profiles to authenticated;
grant select, insert, update on public.appointments to authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;
grant select on public.orders, public.order_items, public.notifications to authenticated;
grant update on public.notifications to authenticated;
grant insert, select on public.reviews to authenticated;
grant select, insert, update, delete on public.service_categories, public.services, public.staff_members, public.staff_service_assignments, public.staff_availability, public.product_categories, public.products, public.inventory_movements, public.orders, public.order_items, public.payments, public.deliveries, public.beauty_articles, public.promotions, public.contact_messages, public.site_settings to authenticated;

-- Public-facing salon media bucket. Upload and mutation are staff-only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('beauty-media','beauty-media',true,6291456,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "public can view salon media" on storage.objects for select to anon, authenticated using (bucket_id = 'beauty-media');
create policy "staff upload salon media" on storage.objects for insert to authenticated with check (bucket_id = 'beauty-media' and (select private.is_staff_or_higher()));
create policy "staff update salon media" on storage.objects for update to authenticated using (bucket_id = 'beauty-media' and (select private.is_staff_or_higher())) with check (bucket_id = 'beauty-media' and (select private.is_staff_or_higher()));
create policy "staff delete salon media" on storage.objects for delete to authenticated using (bucket_id = 'beauty-media' and (select private.is_staff_or_higher()));

-- Starter catalogue: replace descriptions and sample prices before going live.
insert into public.service_categories(name,slug,description,display_order) values
('Skincare','skincare','Facial care and skin wellness',1),
('Haircare & Styling','haircare-styling','Hair treatments, styling and finishing',2),
('Makeup','makeup','Everyday, event and bridal makeup',3),
('Nails','nails','Manicure, pedicure and nail care',4),
('Arabian Beauty Rituals','arabian-beauty-rituals','Traditional-inspired body care experiences',5),
('Bridal Packages','bridal-packages','Beauty preparation for special occasions',6)
on conflict (slug) do nothing;

insert into public.services(category_id,name,slug,short_description,description,duration_minutes,price_dzd,display_order)
select c.id, v.name, v.slug, v.short_description, v.description, v.duration_minutes, v.price_dzd, v.display_order
from (values
('skincare','Radiance Facial','radiance-facial','A cleansing and hydration-focused facial.','Personalised facial experience. Confirm suitability and products with the salon professional.',60,4000,1),
('haircare-styling','Hair Ritual','hair-ritual','Nourishing care, wash and professional styling.','Hair consultation, care and styling adapted to hair type.',75,3500,2),
('makeup','Event Makeup','event-makeup','Makeup for celebrations and special occasions.','Event makeup appointment. Confirm look, products and timing with the artist.',90,6000,3),
('nails','Manicure & Pedicure','nail-care','Hand, foot and nail care.','Nail care appointment. Add-ons and final price confirmed by the salon.',60,2500,4),
('arabian-beauty-rituals','Arabian Body Ritual','arabian-body-ritual','A traditional-inspired body-care experience.','Body-care service delivered by trained salon staff.',90,5000,5),
('bridal-packages','Bridal Beauty Consultation','bridal-beauty','Plan your beauty preparation for your special day.','Consultation to plan makeup, hair and preparation services.',45,0,6)
) as v(category_slug,name,slug,short_description,description,duration_minutes,price_dzd,display_order)
join public.service_categories c on c.slug = v.category_slug
on conflict (slug) do nothing;

insert into public.product_categories(name,slug,description,display_order) values
('Skincare','skincare','Facial and body skincare',1),
('Haircare','haircare','Haircare and styling products',2),
('Makeup','makeup','Cosmetics and makeup essentials',3),
('Beauty Accessories','beauty-accessories','Beauty tools and accessories',4)
on conflict (slug) do nothing;

insert into public.site_settings(key,value) values
('public_business_profile','{"name":"Princess Rahma","tagline":"Your Beauty, Your Confidence, Your Royal Experience","currency":"DZD","country":"Algeria","languages":["ar","fr","en"]}'::jsonb),
('public_contact','{"address":"Add salon address","phone":"Add salon phone","email":"Add salon email"}'::jsonb),
('public_social_links','{}'::jsonb)
on conflict (key) do nothing;

commit;

-- IMPORTANT OWNER SETUP:
-- 1. Create your personal account through Supabase Authentication > Users or the website sign-up.
-- 2. Find that user's UUID in Authentication > Users.
-- 3. Replace YOUR_AUTH_USER_UUID below and run this separate statement once:
-- update public.profiles set role = 'owner' where id = 'YOUR_AUTH_USER_UUID';
-- Never expose a service-role key in the website. Never allow public sign-up metadata to set roles.
