import Link from 'next/link';
import { Clock } from 'lucide-react';
import { Arch } from '@/components/art';
import { fmt, getDictionary } from '@/lib/i18n';
import { localePath, money, type Locale } from '@/lib/i18n/config';
import type { Service } from '@/lib/data';

export function ServiceCard({ service, locale }: { service: Service; locale: Locale }) {
  const t = getDictionary(locale);
  return <article className="card service">
    <Arch src={service.image_url} alt={service.name} seed={service.category || service.name} />
    <div className="body">
      {service.category && <span className="tag" style={{ alignSelf: 'flex-start' }}>{service.category}</span>}
      <h3>{service.name}</h3>
      <p>{service.short_description || t.common.defaultServiceText}</p>
      <div className="meta">
        <div><span className="price">{service.price_dzd > 0 ? fmt(t.common.from, { price: money(service.price_dzd, locale) }) : t.common.consultation}</span><div className="hint" style={{ marginTop: 2, display: 'flex', alignItems: 'center', gap: 5 }}><Clock size={13} aria-hidden="true" />{service.duration_minutes} {t.common.min}</div></div>
        <Link href={`${localePath(locale, '/book')}?service=${encodeURIComponent(service.slug)}`} className="btn btn-small">{t.common.book}</Link>
      </div>
    </div>
  </article>;
}
