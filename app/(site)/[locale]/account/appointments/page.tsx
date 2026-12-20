import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/public';
import { Rich } from '@/components/rich';
import { fmt, getDictionary } from '@/lib/i18n';
import { dateTime, localePath } from '@/lib/i18n/config';
import { pick, type Translations } from '@/lib/i18n';
import { readLocale } from '@/lib/i18n/page';
import { AccountTabs } from '@/components/account-tabs';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return { title: t.meta.account, robots: { index: false } };
}

export default async function MyAppointments({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await readLocale(params), t = getDictionary(locale), a = t.account;
  const p = (path: string) => localePath(locale, path);
  if (!isSupabaseConfigured()) return <section className="section"><div className="container" style={{ maxWidth: 560, textAlign: 'center' }}><h1 style={{ fontSize: 46 }}>{a.title}</h1><p className="muted">{a.notConnected}</p></div></section>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <section className="section"><div className="container" style={{ maxWidth: 560, textAlign: 'center' }}><h1 style={{ fontSize: 46 }}>{a.title}</h1><p className="muted">{a.signInPrompt}</p><Link className="btn" href={`${p('/login')}?next=${encodeURIComponent(p('/account/appointments'))}`}>{t.nav.signIn}</Link></div></section>;

  const { data: rows, error } = await supabase.from('appointments').select('id,service_id,requested_at,status,customer_note').eq('customer_id', user.id).order('requested_at', { ascending: false });
  const serviceIds = [...new Set((rows || []).map(r => r.service_id))];
  const { data: services } = serviceIds.length ? await supabase.from('services').select('id,name,translations').in('id', serviceIds) : { data: [] };
  const names = new Map((services || []).map(s => [s.id, pick(s.name, s.translations as Translations, 'name', locale)]));
  const hints = a.hints as Record<string, string>, labels = a.statuses as Record<string, string>;
  return <>
    <div style={{ paddingTop: 28 }}><AccountTabs locale={locale} current="appointments" /></div>
    <div className="page-head container" style={{ paddingTop: 20 }}><span className="eyebrow">{a.eyebrow}</span><h1>{a.title}</h1><p className="lead" style={{ margin: '0 auto' }}>{a.lead}</p></div>
    <section className="section tight"><div className="container" style={{ maxWidth: 780 }}>
      {error ? <div className="notice">{a.loadError}</div>
        : !rows?.length ? <div className="empty"><p style={{ marginTop: 0 }}>{a.none}</p><Link className="btn" href={p('/book')}>{a.request}</Link></div>
        : <div style={{ display: 'grid', gap: 14 }}>{rows.map(r => <article className="card" key={r.id} style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}><h2 style={{ fontSize: 28 }}>{names.get(r.service_id) || a.fallbackService}</h2><span className={`badge ${r.status}`}>{labels[r.status] ?? r.status}</span></div>
            <p style={{ margin: '8px 0 0', fontWeight: 600 }}>{dateTime(r.requested_at, locale, 'full')}</p>
            <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>{hints[r.status] ?? ''}</p>
            {r.customer_note && <p style={{ margin: '10px 0 0', fontSize: 14 }}>{fmt(a.yourNote, { note: r.customer_note })}</p>}
          </article>)}</div>}
      {!!rows?.length && <p className="hint" style={{ textAlign: 'center', marginTop: 24 }}><Rich text={a.change} parts={{ link: <Link className="link" href={p('/contact')}>{a.contactLink}</Link> }} /></p>}
    </div></section>
  </>;
}
