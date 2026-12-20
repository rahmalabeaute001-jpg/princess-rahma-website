import type { Metadata } from 'next';
import { PasswordForm } from '@/components/password-form';
import { getDictionary } from '@/lib/i18n';
import { readLocale } from '@/lib/i18n/page';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return { title: t.meta.password, robots: { index: false } };
}
export default function UpdatePassword() { return <PasswordForm />; }
