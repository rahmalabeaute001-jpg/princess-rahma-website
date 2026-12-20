import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/public';
import { AccountTabs } from '@/components/account-tabs';
import { fmt, getDictionary } from '@/lib/i18n';
import { dateTime, localePath, money } from '@/lib/i18n/config';
import { readLocale } from '@/lib/i18n/page';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return { title: t.orders.title, robots: { index: false } };
}

export default async function MyOrders({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await readLocale(params), t = getDictionary(locale), o = t.orders;
  const p = (path: string) => localePath(locale, path);
  const head = <><div style={{ paddingTop: 28 }}><AccountTabs locale={locale} current="orders" /></div><div className="page-head container" style={{ paddingTop: 20 }}><h1>{o.title}</h1><p className="lead" style={{ margin: '0 auto' }}>{o.lead}</p></div></>;
  if (!isSupabaseConfigured()) return <>{head}<section className="section tight"><div className="container"><div className="notice">{t.account.notConnected}</div></div></section></>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <>{head}<section className="section tight"><div className="container" style={{ textAlign: 'center' }}><p className="muted">{o.signInPrompt}</p><Link className="btn" href={`${p('/login')}?next=${encodeURIComponent(p('/account/orders'))}`}>{t.nav.signIn}</Link></div></section></>;
  const { data: rows, error } = await supabase.from('orders').select('id,order_number,status,payment_status,total_dzd,created_at,order_items(quantity)').eq('customer_id', user.id).order('created_at', { ascending: false });
  const status = o.status as Record<string, string>;
  return <>{head}
    <section className="section tight"><div className="container" style={{ maxWidth: 780 }}>
      {error ? <div className="notice">{o.loadError}</div>
        : !rows?.length ? <div className="empty"><p style={{ marginTop: 0 }}>{o.none}</p><Link className="btn" href={p('/shop')}>{o.shop}</Link></div>
        : <div style={{ display: 'grid', gap: 14 }}>{rows.map(r => <article className="card" key={r.id} style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <h2 style={{ fontSize: 26 }}><Link href={p(`/account/orders/${r.id}`)}>{fmt(o.orderNo, { number: r.order_number })}</Link></h2><span className={`badge ${r.status}`}>{status[r.status] ?? r.status}</span></div>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: 14 }}>{fmt(o.placedOn, { date: dateTime(r.created_at, locale) })} · {(r.order_items ?? []).reduce((n: number, i: { quantity: number }) => n + i.quantity, 0)} {o.items.toLowerCase()}</p>
            <p style={{ margin: '8px 0 0', fontWeight: 700 }}>{money(Number(r.total_dzd), locale)}</p>
          </article>)}</div>}
    </div></section></>;
}
