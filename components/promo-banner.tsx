import { getPromotion } from '@/lib/data';
import { Rich } from '@/components/rich';
import { fmt, getDictionary } from '@/lib/i18n';
import type { Locale } from '@/lib/i18n/config';

// Shows the salon's current promotion (from the database) above the header. Hidden when there is none.
export async function PromoBanner({ locale }: { locale: Locale }) {
  const p = await getPromotion(locale);
  if (!p) return null;
  const t = getDictionary(locale);
  const sep = locale === 'ar' ? '، ' : '. ';
  return <aside className="promo" aria-label={t.common.promoLabel}>
    <b>{p.title}</b>{p.discount_percent ? ` — ${fmt(t.common.offPercent, { n: Number(p.discount_percent) })}` : ''}{p.description ? `${sep}${p.description}` : ''}
    {p.code ? <> · <Rich text={t.common.useCode} parts={{ code: <code dir="ltr">{p.code}</code> }} /></> : null}
  </aside>;
}
