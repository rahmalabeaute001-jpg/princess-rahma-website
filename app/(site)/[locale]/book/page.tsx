import type { Metadata } from 'next';
import Link from 'next/link';
import { BookingForm } from '@/components/booking-form';
import { Rich } from '@/components/rich';
import { getServices } from '@/lib/data';
import { getDictionary } from '@/lib/i18n';
import { localePath } from '@/lib/i18n/config';
import { alternatesFor, readLocale } from '@/lib/i18n/page';

export const revalidate = 60;
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return { title: t.meta.book, alternates: alternatesFor(locale, '/book') };
}

export default async function Book({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ service?: string }> }) {
  const locale = await readLocale(params), t = getDictionary(locale), b = t.book;
  const { service } = await searchParams;
  const { items, configured, failed } = await getServices(locale);
  const bookable = configured ? items : [];
  return <>
    <div className="page-head container"><span className="eyebrow">{b.eyebrow}</span><h1>{b.title}</h1><p className="lead" style={{ margin: '0 auto' }}>{b.lead}</p></div>
    <section className="section tight"><div className="container" style={{ maxWidth: 680 }}>
      {!configured ? <div className="notice">{b.notConnected}</div>
        : failed ? <div className="notice">{b.failed}</div>
        : bookable.length === 0 ? <div className="empty"><Rich text={b.none} parts={{ link: <Link className="link" href={localePath(locale, '/contact')}>{b.contactLink}</Link> }} /></div>
        : <BookingForm services={bookable.map(s => ({ id: s.id, name: s.name, slug: s.slug, duration: s.duration_minutes }))} preselect={service} />}
    </div></section>
  </>;
}
