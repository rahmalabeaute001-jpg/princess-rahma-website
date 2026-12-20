import type { Metadata } from 'next';
import { CheckoutForm } from '@/components/checkout-form';
import { getDictionary } from '@/lib/i18n';
import { readLocale } from '@/lib/i18n/page';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return { title: t.checkout.title, robots: { index: false } };
}
export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await readLocale(params), t = getDictionary(locale);
  return <>
    <div className="page-head container"><h1>{t.checkout.title}</h1><p className="lead" style={{ margin: '0 auto' }}>{t.checkout.lead}</p></div>
    <section className="section tight"><div className="container"><CheckoutForm /></div></section>
  </>;
}
