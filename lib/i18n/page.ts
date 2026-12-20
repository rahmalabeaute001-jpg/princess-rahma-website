import { notFound } from 'next/navigation';
import { isLocale, localePath, locales, type Locale } from '@/lib/i18n/config';

// Reads and checks the language from the page address (/ar/..., /fr/..., or none for English).
export async function readLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}
// Tells search engines about the same page in the other languages.
export const alternatesFor = (locale: Locale, path: string) => ({
  canonical: localePath(locale, path),
  languages: { ...Object.fromEntries(locales.map(l => [l, localePath(l, path)])), 'x-default': localePath('en', path) }
});
