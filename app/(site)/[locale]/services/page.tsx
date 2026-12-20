import type { Metadata } from 'next';
import Link from 'next/link';
import { ServiceCard } from '@/components/service-card';
import { Rich } from '@/components/rich';
import { getServices } from '@/lib/data';
import { getDictionary } from '@/lib/i18n';
import { localePath } from '@/lib/i18n/config';
import { alternatesFor, readLocale } from '@/lib/i18n/page';

export const revalidate = 60;
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return { title: t.meta.services, description: t.meta.servicesDesc, alternates: alternatesFor(locale, '/services') };
}

export default async function Services({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await readLocale(params), t = getDictionary(locale), s = t.services;
  const { items, configured, failed } = await getServices(locale);
  const groups = new Map<string, typeof items>();
  items.forEach(x => { const k = x.category || t.common.moreServices; groups.set(k, [...(groups.get(k) ?? []), x]); });
  return <>
    <div className="page-head container"><span className="eyebrow">{s.eyebrow}</span><h1>{s.title}</h1><p className="lead" style={{ margin: '0 auto' }}>{s.lead}</p></div>
    <section className="section tight"><div className="container">
      {!configured && <div className="notice" style={{ marginBottom: 28 }}>{s.sample}</div>}
      {failed && <div className="notice">{s.failed}</div>}
      {configured && !failed && items.length === 0 && <div className="empty"><Rich text={s.empty} parts={{ link: <Link className="link" href={localePath(locale, '/contact')}>{s.contactLink}</Link> }} /></div>}
      {[...groups.entries()].map(([name, list]) => <div key={name} style={{ marginBottom: 54 }}>
        <h2 style={{ fontSize: 'clamp(28px,3.4vw,38px)', marginBottom: 22 }}>{name}</h2>
        <div className="grid cols3">{list.map(x => <ServiceCard key={x.id} service={x} locale={locale} />)}</div>
      </div>)}
    </div></section>
  </>;
}
