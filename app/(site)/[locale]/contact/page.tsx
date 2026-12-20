import type { Metadata } from 'next';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ContactForm } from '@/components/contact-form';
import { getSalon } from '@/lib/data';
import { getDictionary } from '@/lib/i18n';
import { alternatesFor, readLocale } from '@/lib/i18n/page';

export const revalidate = 60;
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return { title: t.meta.contact, alternates: alternatesFor(locale, '/contact') };
}
const digits = (v: string) => v.replace(/[^\d]/g, '');

export default async function Contact({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ about?: string }> }) {
  const locale = await readLocale(params), t = getDictionary(locale), c = t.contact;
  const { about } = await searchParams;
  const s = await getSalon(locale, { name: t.brand.name, tagline: t.brand.tagline });
  const rows = [
    s.address && [MapPin, c.address, s.address], s.hours && [Clock, c.hours, s.hours],
    s.phone && [Phone, c.phone, <a key="p" className="link" dir="ltr" href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a>],
    s.whatsapp && [MessageCircle, c.whatsapp, <a key="w" className="link" dir="ltr" href={`https://wa.me/${digits(s.whatsapp)}`} rel="noopener noreferrer" target="_blank">{s.whatsapp}</a>],
    s.email && [Mail, c.email, <a key="e" className="link" dir="ltr" href={`mailto:${s.email}`}>{s.email}</a>]
  ].filter(Boolean) as [typeof MapPin, string, React.ReactNode][];
  return <>
    <div className="page-head container"><span className="eyebrow">{c.eyebrow}</span><h1>{c.title}</h1><p className="lead" style={{ margin: '0 auto' }}>{c.lead}</p></div>
    <section className="section tight"><div className="container split contact-split">
      <div className="card form-card">
        <h2 style={{ fontSize: 30 }}>{c.visitCall}</h2>
        {rows.length ? <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 16 }}>{rows.map(([Icon, label, value]) => <li key={label} style={{ display: 'flex', gap: 12 }}><Icon size={19} aria-hidden="true" style={{ color: 'var(--gold-ink)', flex: 'none', marginTop: 3 }} /><div><div className="eyebrow" style={{ fontSize: 11 }}>{label}</div><div style={{ marginTop: 2 }}>{value}</div></div></li>)}</ul>
          : <p className="muted" style={{ margin: 0 }}>{c.noDetails}</p>}
      </div>
      <ContactForm about={about} />
    </div></section>
  </>;
}
