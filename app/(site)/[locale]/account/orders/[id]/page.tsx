import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/public';
import { AccountTabs } from '@/components/account-tabs';
import { OrderActions } from '@/components/order-actions';
import { fmt, getDictionary, pick, type Translations } from '@/lib/i18n';
import { dateTime, localePath, money } from '@/lib/i18n/config';
import { readLocale } from '@/lib/i18n/page';

export const dynamicParams = true;
export const dynamic = 'force-dynamic';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STEPS = ['pending', 'processing', 'shipped', 'delivered'];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return { title: t.orders.title, robots: { index: false } };
}

export default async function OrderPage({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ placed?: string; payment?: string }> }) {
  const { id } = await params;
  const locale = await readLocale(params), t = getDictionary(locale), o = t.orders;
  const { placed, payment } = await searchParams;
  const p = (path: string) => localePath(locale, path);
  if (!UUID.test(id) || !isSupabaseConfigured()) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <><div style={{ paddingTop: 28 }}><AccountTabs locale={locale} current="orders" /></div><section className="section tight"><div className="container" style={{ textAlign: 'center' }}><p className="muted">{o.signInPrompt}</p><Link className="btn" href={`${p('/login')}?next=${encodeURIComponent(p(`/account/orders/${id}`))}`}>{t.nav.signIn}</Link></div></section></>;

  // Row-level security: only the customer's own orders can be read here.
  const { data: order } = await supabase.from('orders').select('id,order_number,status,payment_status,payment_method,fulfilment,subtotal_dzd,delivery_fee_dzd,total_dzd,customer_phone,customer_note,address_snapshot,created_at,order_items(id,product_id,product_name_snapshot,quantity,unit_price_dzd,line_total_dzd)').eq('id', id).eq('customer_id', user.id).maybeSingle();
  if (!order) notFound();
  const productIds = (order.order_items ?? []).map((i: { product_id: string | null }) => i.product_id).filter(Boolean) as string[];
  const { data: prods } = productIds.length ? await supabase.from('products').select('id,name,translations').in('id', productIds) : { data: [] };
  const names = new Map((prods ?? []).map(x => [x.id, pick(x.name, x.translations as Translations, 'name', locale)]));
  const status = o.status as Record<string, string>, payStatus = o.payStatus as Record<string, string>, method = o.method as Record<string, string>, hints = o.hints as Record<string, string>;
  const step = STEPS.indexOf(order.status);
  const addr = order.address_snapshot as { recipient_name?: string; phone?: string; wilaya?: string; city?: string; address_line?: string; delivery_instructions?: string } | null;
  const canPay = order.payment_method === 'card_online' && order.status === 'pending' && ['pending', 'failed'].includes(order.payment_status);
  const canCancel = order.status === 'pending' && ['unpaid', 'pending', 'failed'].includes(order.payment_status);
  return <>
    <div style={{ paddingTop: 28 }}><AccountTabs locale={locale} current="orders" /></div>
    <div className="page-head container" style={{ paddingTop: 20 }}><h1 style={{ fontSize: 'clamp(34px,5vw,52px)' }}>{fmt(o.orderNo, { number: order.order_number })}</h1><p className="muted" style={{ margin: 0 }}>{fmt(o.placedOn, { date: dateTime(order.created_at, locale) })}</p></div>
    <section className="section tight"><div className="container" style={{ maxWidth: 780, display: 'grid', gap: 16 }}>
      {placed && <div className="notice" role="status">{o.thanks}</div>}
      {order.payment_status === 'paid' && payment === 'success' && <div className="notice" role="status">{o.paidThanks}</div>}
      {payment === 'failed' && order.payment_status !== 'paid' && <div className="notice" role="alert">{o.payFailed}</div>}
      <article className="card" style={{ padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}><strong>{status[order.status]}</strong><span className={`badge ${order.payment_status}`}>{payStatus[order.payment_status]}</span></div>
        {step >= 0 && <div className="steps" aria-hidden="true">{STEPS.map((s, i) => <span key={s} className={i <= step ? 'on' : ''} />)}</div>}
        <p className="muted" style={{ margin: '8px 0 14px', fontSize: 14 }}>{hints[order.status]}</p>
        <OrderActions orderId={order.id} canPay={canPay} canCancel={canCancel} />
      </article>
      <article className="card" style={{ padding: 22, display: 'grid', gap: 8 }}>
        <h2 style={{ fontSize: 24 }}>{o.items}</h2>
        {(order.order_items ?? []).map((i: { id: string; product_id: string | null; product_name_snapshot: string; quantity: number; line_total_dzd: number }) => <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span>{(i.product_id && names.get(i.product_id)) || i.product_name_snapshot} × {i.quantity}</span><span>{money(Number(i.line_total_dzd), locale)}</span></div>)}
        <hr style={{ border: 0, borderTop: '1px solid var(--line)', width: '100%' }} />
        {order.fulfilment === 'delivery' && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{o.delivery}</span><span>{Number(order.delivery_fee_dzd) === 0 ? t.checkout.free : money(Number(order.delivery_fee_dzd), locale)}</span></div>}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 18 }}><span>{o.total}</span><span>{money(Number(order.total_dzd), locale)}</span></div>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>{o.pay}: {method[order.payment_method]}</p>
      </article>
      <article className="card" style={{ padding: 22, display: 'grid', gap: 6 }}>
        <h2 style={{ fontSize: 24 }}>{order.fulfilment === 'delivery' ? o.deliverTo : o.pickupAt}</h2>
        {order.fulfilment === 'delivery' && addr && <p style={{ margin: 0 }}>{addr.recipient_name}<br />{addr.address_line}{addr.city ? `, ${addr.city}` : ''}, {addr.wilaya}{addr.delivery_instructions ? <><br /><span className="muted">{addr.delivery_instructions}</span></> : null}</p>}
        <p className="muted" style={{ margin: 0 }}>{o.phone}: <bdi dir="ltr">{order.customer_phone}</bdi></p>
        {order.customer_note && <p className="muted" style={{ margin: 0 }}>{o.note}: {order.customer_note}</p>}
      </article>
      <Link className="link" href={p('/account/orders')}>{o.back}</Link>
    </div></section>
  </>;
}
