import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/login-form';
import { getDictionary } from '@/lib/i18n';
import { alternatesFor, readLocale } from '@/lib/i18n/page';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return { title: t.meta.login, alternates: alternatesFor(locale, '/login'), robots: { index: false } };
}
export default async function Login({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await readLocale(params), t = getDictionary(locale);
  return <Suspense fallback={<div className="container" style={{ padding: '80px 0', textAlign: 'center' }} aria-busy="true">{t.common.loading}</div>}><LoginForm /></Suspense>;
}
