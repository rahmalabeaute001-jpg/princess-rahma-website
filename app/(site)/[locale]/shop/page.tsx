import type { Metadata } from 'next';
import { ProductCard } from '@/components/product-card';
import { getProducts } from '@/lib/data';
import { getDictionary } from '@/lib/i18n';
import { alternatesFor, readLocale } from '@/lib/i18n/page';

export const revalidate = 60;
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return { title: t.meta.shop, description: t.meta.shopDesc, alternates: alternatesFor(locale, '/shop') };
}

export default async function Shop({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await readLocale(params), t = getDictionary(locale), s = t.shop;
  const { items, configured, failed } = await getProducts(locale);
  return <>
    <div className="page-head container"><span className="eyebrow">{s.eyebrow}</span><h1>{s.title}</h1><p className="lead" style={{ margin: '0 auto' }}>{s.lead}</p></div>
    <section className="section tight"><div className="container">
      {!configured && <div className="notice" style={{ marginBottom: 28 }}>{s.sample}</div>}
      {failed && <div className="notice">{s.failed}</div>}
      {configured && !failed && items.length === 0 && <div className="empty">{s.empty}</div>}
      {items.length > 0 && <div className="grid cols4">{items.map(x => <ProductCard key={x.id} product={x} locale={locale} level={2} canOrder={configured} />)}</div>}
      <div className="notice" style={{ marginTop: 34 }}>{configured ? s.checkout : s.orderingSoon}</div>
    </div></section>
  </>;
}
