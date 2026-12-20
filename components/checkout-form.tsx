'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient, hasSupabase } from '@/lib/supabase/client';
import { useCart } from '@/components/cart-provider';
import { useI18n } from '@/components/i18n-provider';
import { fmt } from '@/lib/i18n';
import { money } from '@/lib/i18n/config';
import { deliveryFeeFor } from '@/lib/shop';
import { goTo } from '@/lib/navigate';
import { useCartProducts, useShopSettings } from '@/lib/use-cart-data';

type Fulfilment = 'delivery' | 'pickup';
type Pay = 'cash_on_delivery' | 'pay_at_salon' | 'card_online';

export function CheckoutForm() {
  const { t, locale, path } = useI18n();
  const router = useRouter();
  const { lines, clear } = useCart();
  const shop = useShopSettings();
  const { products, loading } = useCartProducts(lines.map(l => l.id), locale);
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [profile, setProfile] = useState({ name: '', phone: '' });
  const [cardReady, setCardReady] = useState(false);
  const [fulfilment, setFulfilment] = useState<Fulfilment | null>(null);
  const [pay, setPay] = useState<Pay | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!hasSupabase()) { Promise.resolve().then(() => setUserId(null)); return; }
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      setUserId(user?.id ?? null);
      if (user) { const { data } = await supabase.from('profiles').select('full_name,phone').eq('id', user.id).maybeSingle(); setProfile({ name: data?.full_name ?? '', phone: data?.phone ?? '' }); }
    });
    fetch('/api/payments/config').then(r => r.json()).then(j => setCardReady(Boolean(j.card))).catch(() => setCardReady(false));
  }, []);

  const mode: Fulfilment | null = fulfilment ?? (shop.delivery_enabled ? 'delivery' : shop.pickup_enabled ? 'pickup' : null);
  const options: { value: Pay; title: string; hint: string }[] = mode === 'delivery'
    ? [...(shop.cash_on_delivery_enabled ? [{ value: 'cash_on_delivery' as Pay, title: t.checkout.cash, hint: t.checkout.cashHint }] : []), ...(shop.card_online_enabled && cardReady ? [{ value: 'card_online' as Pay, title: t.checkout.card, hint: t.checkout.cardHint }] : [])]
    : mode === 'pickup' ? [{ value: 'pay_at_salon' as Pay, title: t.checkout.salon, hint: t.checkout.salonHint }, ...(shop.card_online_enabled && cardReady ? [{ value: 'card_online' as Pay, title: t.checkout.card, hint: t.checkout.cardHint }] : [])] : [];
  const method: Pay | null = options.find(o => o.value === pay)?.value ?? options[0]?.value ?? null;

  const items = lines.map(l => ({ line: l, p: products.get(l.id) })).filter(x => x.p && x.p.active && x.p.stock > 0);
  const subtotal = items.reduce((n, { line, p }) => n + p!.price * Math.min(line.qty, p!.stock), 0);
  const fee = mode === 'delivery' ? deliveryFeeFor(subtotal, shop) : 0;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMessage('');
    if (!mode || !method) { setMessage(t.checkout.errors.payment_not_allowed); return; }
    const fd = new FormData(e.currentTarget), get = (k: string) => String(fd.get(k) ?? '').trim();
    const phone = get('phone');
    if (get('name').length < 2) { setMessage(t.checkout.errors.invalid_name); return; }
    if (!/^[+0-9 ()-]{6,20}$/.test(phone)) { setMessage(t.checkout.errors.invalid_phone); return; }
    if (mode === 'delivery' && (get('wilaya').length < 2 || get('address').length < 4)) { setMessage(t.checkout.errors.address_required); return; }
    setBusy(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc('place_order', {
      p_items: lines.map(l => ({ product_id: l.id, quantity: l.qty })), p_fulfilment: mode, p_payment_method: method, p_recipient_name: get('name'), p_phone: phone,
      p_wilaya: get('wilaya'), p_city: get('city'), p_address: get('address'), p_instructions: get('instructions'), p_note: get('note')
    });
    if (error) {
      const errs = t.checkout.errors as Record<string, string>, code = error.message;
      const name = products.get(String(error.details ?? ''))?.name ?? '';
      setMessage(code === 'out_of_stock' ? (Number(error.hint) > 0 ? fmt(errs.out_of_stock, { name, n: String(error.hint) }) : fmt(errs.out_of_stock_zero, { name })) : (errs[code] ?? errs.generic));
      setBusy(false); return;
    }
    const order = data as { order_id: string };
    clear();
    // Remember the phone number and the language on her profile so the salon can reach her.
    if (userId) await supabase.from('profiles').update({ phone, preferred_language: locale }).eq('id', userId).then(() => undefined, () => undefined);
    if (method === 'card_online') {
      setMessage(t.checkout.redirecting);
      try {
        const res = await fetch('/api/orders/pay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order_id: order.order_id, locale }) });
        const j = await res.json();
        if (res.ok && j.url) { goTo(j.url); return; }
      } catch { /* falls through to the order page, which offers "Pay now" */ }
    }
    router.push(`${path(`/account/orders/${order.order_id}`)}?placed=1`);
  }

  if (userId === undefined || (lines.length > 0 && loading)) return <div className="card form-card" aria-busy="true">{t.common.loading}</div>;
  if (!lines.length || items.length === 0) return <div className="empty"><p>{t.checkout.emptyCart}</p><Link className="btn" href={path('/shop')}>{t.cart.browse}</Link></div>;
  if (userId === null) return <div className="card form-card" style={{ textAlign: 'center', maxWidth: 560, margin: 'auto' }}>
    <h2 style={{ fontSize: 32 }}>{t.checkout.signInTitle}</h2><p className="muted" style={{ margin: 0 }}>{t.checkout.signInText}</p>
    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}><Link className="btn" href={`${path('/login')}?next=${encodeURIComponent(path('/checkout'))}`}>{t.book.signIn}</Link><Link className="btn btn-light" href={`${path('/login')}?mode=up&next=${encodeURIComponent(path('/checkout'))}`}>{t.book.createAccount}</Link></div>
  </div>;

  const choice = (value: string, checked: boolean, onChange: () => void, name: string, title: string, hint: string) =>
    <label className="choice" key={value}><input type="radio" name={name} value={value} checked={checked} onChange={onChange} /><span><strong>{title}</strong><small>{hint}</small></span></label>;
  return <form onSubmit={submit} noValidate className="checkout-grid">
    <div className="card form-card">
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 10 }}><legend className="label">{t.checkout.fulfilment}</legend>
        {shop.delivery_enabled && choice('delivery', mode === 'delivery', () => setFulfilment('delivery'), 'fulfilment', t.checkout.delivery, '')}
        {shop.pickup_enabled && choice('pickup', mode === 'pickup', () => setFulfilment('pickup'), 'fulfilment', t.checkout.pickup, t.checkout.pickupNote)}
      </fieldset>
      <div className="two"><div><label className="label" htmlFor="co-name">{t.checkout.recipient}</label><input id="co-name" name="name" className="field" autoComplete="name" defaultValue={profile.name} key={`n-${profile.name}`} maxLength={120} required /></div>
        <div><label className="label" htmlFor="co-phone">{t.checkout.phone}</label><input id="co-phone" name="phone" type="tel" inputMode="tel" dir="ltr" className="field" autoComplete="tel" defaultValue={profile.phone} key={`p-${profile.phone}`} maxLength={20} placeholder="0555 12 34 56" required /></div></div>
      {mode === 'delivery' && <>
        <div className="two"><div><label className="label" htmlFor="co-wilaya">{t.checkout.wilaya}</label><input id="co-wilaya" name="wilaya" className="field" autoComplete="address-level1" maxLength={80} required /></div>
          <div><label className="label" htmlFor="co-city">{t.checkout.city}</label><input id="co-city" name="city" className="field" autoComplete="address-level2" maxLength={80} /></div></div>
        <div><label className="label" htmlFor="co-address">{t.checkout.address}</label><input id="co-address" name="address" className="field" autoComplete="street-address" maxLength={200} required /></div>
        <div><label className="label" htmlFor="co-ins">{t.checkout.instructions}</label><input id="co-ins" name="instructions" className="field" maxLength={500} /></div>
      </>}
      <div><label className="label" htmlFor="co-note">{t.checkout.note}</label><textarea id="co-note" name="note" className="field" rows={2} maxLength={1000} /></div>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 10 }}><legend className="label">{t.checkout.payment}</legend>
        {options.map(o => choice(o.value, method === o.value, () => setPay(o.value), 'pay', o.title, o.hint))}
      </fieldset>
      {message && <p role="alert" className="status error">{message}</p>}
      <button className="btn" disabled={busy || !method}>{busy ? t.checkout.placing : t.checkout.place}</button>
    </div>
    <aside className="card summary" aria-label={t.checkout.summary}>
      <h2 style={{ fontSize: 26 }}>{t.checkout.summary}</h2>
      {items.map(({ line, p }) => <div className="row" key={line.id}><span>{p!.name} × {Math.min(line.qty, p!.stock)}</span><span>{money(p!.price * Math.min(line.qty, p!.stock), locale)}</span></div>)}
      <div className="row"><span>{t.cart.subtotal}</span><span>{money(subtotal, locale)}</span></div>
      {mode === 'delivery' && <div className="row"><span>{t.checkout.deliveryFee}</span><span>{fee === 0 ? t.checkout.free : money(fee, locale)}</span></div>}
      <div className="row total"><span>{t.checkout.total}</span><span>{money(subtotal + fee, locale)}</span></div>
    </aside>
  </form>;
}
