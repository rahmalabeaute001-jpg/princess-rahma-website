import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, Flower2, Heart, MapPin, Phone, Sparkles } from 'lucide-react';
import { Arch, HeroArt, PetalFloat } from '@/components/art';
import { ServiceCard } from '@/components/service-card';
import { ProductCard } from '@/components/product-card';
import { getProducts, getSalon, getServices, getStaff } from '@/lib/data';
import { getDictionary } from '@/lib/i18n';
import { localePath } from '@/lib/i18n/config';
import { alternatesFor, readLocale } from '@/lib/i18n/page';

export const revalidate = 60;
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params);
  return { alternates: alternatesFor(locale, '/') };
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await readLocale(params);
  const t = getDictionary(locale), h = t.home, p = (path: string) => localePath(locale, path);
  const [services, products, staff, salon] = await Promise.all([getServices(locale), getProducts(locale), getStaff(locale), getSalon(locale, { name: t.brand.name, tagline: t.brand.tagline })]);
  const featured = services.items.slice(0, 3);
  const picks = products.items.filter(x => x.is_featured).slice(0, 4);
  const showVisit = salon.address || salon.phone || salon.hours;
  const icons = [<Sparkles key="a" size={30} aria-hidden="true" />, <Flower2 key="b" size={30} aria-hidden="true" />, <Heart key="c" size={30} aria-hidden="true" />];
  return <>
    <section className="hero"><div className="container">
      <div>
        <span className="eyebrow">{h.eyebrow}</span>
        <h1>{h.title1}<br /><em>{h.title2}</em><br />{h.title3}</h1>
        <p className="lead">{h.lead}</p>
        <div className="hero-actions"><Link href={p('/book')} className="btn">{h.reserve}</Link><Link href={p('/services')} className="btn btn-light">{h.explore}</Link></div>
      </div>
      <div className="hero-art"><HeroArt label={t.brand.name} /><PetalFloat className="pf1" /><PetalFloat className="pf2" /><PetalFloat className="pf3" /></div>
    </div></section>

    <section className="section"><div className="container">
      <div className="section-head"><span className="eyebrow">{h.pillarsEyebrow}</span><h2>{h.pillarsTitle}</h2><p>{h.pillarsText}</p></div>
      <div className="grid cols3">{h.pillars.map((x, i) => <div className="card pillar" key={x.title}>{icons[i]}<h3>{x.title}</h3><p>{x.text}</p></div>)}</div>
    </div></section>

    <section className="section tint"><div className="container">
      <div className="section-head"><span className="eyebrow">{h.servicesEyebrow}</span><h2>{h.servicesTitle}</h2><p>{services.configured ? h.servicesNote : h.servicesSample}</p></div>
      {featured.length ? <div className="grid cols3">{featured.map(s => <ServiceCard key={s.id} service={s} locale={locale} />)}</div> : <div className="empty">{services.failed ? h.servicesFailed : h.servicesEmpty}</div>}
      <div style={{ textAlign: 'center', marginTop: 34 }}><Link href={p('/services')} className="btn btn-light">{h.viewAll}</Link></div>
    </div></section>

    <section id="story" className="section"><div className="container split">
      <Arch seed="story" />
      <div>
        <span className="eyebrow">{h.storyEyebrow}</span>
        <h2>{h.storyTitle}</h2>
        <p>{h.storyText}</p>
        <Link href={p('/book')} className="btn">{h.storyCta}</Link>
      </div>
    </div></section>

    {staff.length > 0 && <section className="section tint"><div className="container">
      <div className="section-head"><span className="eyebrow">{h.teamEyebrow}</span><h2>{h.teamTitle}</h2></div>
      <div className="centered">{staff.map(m => <div className="team" key={m.id}><Arch src={m.photo_url} alt={m.display_name} seed={m.display_name} /><h3>{m.display_name}</h3>{m.job_title && <p className="muted" style={{ margin: '2px 0 0', fontSize: 14 }}>{m.job_title}</p>}</div>)}</div>
    </div></section>}

    {picks.length > 0 && <section className="section"><div className="container">
      <div className="section-head"><span className="eyebrow">{h.picksEyebrow}</span><h2>{h.picksTitle}</h2></div>
      <div className="centered">{picks.map(x => <ProductCard key={x.id} product={x} locale={locale} canOrder={products.configured} />)}</div>
      <div style={{ textAlign: 'center', marginTop: 34 }}><Link href={p('/shop')} className="btn btn-light">{h.picksCta}</Link></div>
    </div></section>}

    {showVisit && <section className="section tint tight"><div className="container"><div className="section-head" style={{ marginBottom: 26 }}><h2>{h.visitTitle}</h2></div>
      <div className="card form-card visit" style={{ maxWidth: 760, margin: 'auto' }}><dl>
        {salon.address && <div><dt>{h.address}</dt><dd style={{ display: 'flex', gap: 8 }}><MapPin size={17} aria-hidden="true" style={{ flex: 'none', marginTop: 4 }} />{salon.address}</dd></div>}
        {salon.hours && <div><dt>{h.hours}</dt><dd style={{ display: 'flex', gap: 8 }}><Clock size={17} aria-hidden="true" style={{ flex: 'none', marginTop: 4 }} />{salon.hours}</dd></div>}
      </dl><div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
        {salon.phone && <dl style={{ margin: 0 }}><div><dt>{h.callOrMessage}</dt><dd style={{ display: 'flex', gap: 8 }}><Phone size={17} aria-hidden="true" style={{ flex: 'none', marginTop: 4 }} /><bdi dir="ltr">{salon.phone}</bdi></dd></div></dl>}
        <div><Link href={p('/contact')} className="btn btn-light btn-small">{h.sendMessage}</Link></div>
      </div></div></div></section>}

    <section className="cta-band"><div className="container"><span className="eyebrow">{h.ctaEyebrow}</span><h2>{h.ctaTitle}</h2><Link href={p('/book')} className="btn btn-gold">{h.ctaButton}</Link></div></section>
  </>;
}
