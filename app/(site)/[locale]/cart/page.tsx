import type { Metadata } from 'next';
import { CartView } from '@/components/cart-view';
import { getDictionary } from '@/lib/i18n';
import { readLocale } from '@/lib/i18n/page';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return { title: t.cart.title, robots: { index: false } };
}
export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await readLocale(params), t = getDictionary(locale);
  return <>
    <div className="page-head container"><h1>{t.cart.title}</h1><p className="lead" style={{ margin: '0 auto' }}>{t.cart.lead}</p></div>
    <section className="section tight"><div className="container"><CartView /></div></section>
  </>;
}
