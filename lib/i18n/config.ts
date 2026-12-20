export const locales = ['en', 'ar', 'fr'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';
export const isLocale = (value: unknown): value is Locale => typeof value === 'string' && (locales as readonly string[]).includes(value);
export const dirOf = (locale: Locale) => (locale === 'ar' ? 'rtl' : 'ltr');
export const localeNames: Record<Locale, string> = { en: 'English', ar: 'العربية', fr: 'Français' };
export const LANG_COOKIE = 'pr_lang';

// Numbers, prices and dates are formatted the way people in Algeria read them.
const numberTags: Record<Locale, string> = { en: 'fr-DZ', ar: 'ar-DZ', fr: 'fr-DZ' };
const dateTags: Record<Locale, string> = { en: 'en-GB', ar: 'ar-DZ', fr: 'fr-FR' };
export const money = (amount: number, locale: Locale) =>
  new Intl.NumberFormat(numberTags[locale], { style: 'currency', currency: 'DZD', maximumFractionDigits: 0 }).format(amount);
export const dateTime = (iso: string, locale: Locale, style: 'full' | 'medium' = 'medium') =>
  new Date(iso).toLocaleString(dateTags[locale], { dateStyle: style, timeStyle: 'short', timeZone: 'Africa/Algiers' });

// Adds the language prefix to a path: English keeps the plain address (/services), the others use /ar/services, /fr/services.
export const localePath = (locale: Locale, path: string) => {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (locale === defaultLocale) return clean;
  return clean === '/' ? `/${locale}` : `/${locale}${clean}`;
};
// Takes the language prefix off a path, so the same page can be linked in another language.
export const stripLocale = (pathname: string) => {
  const parts = pathname.split('/');
  return isLocale(parts[1]) ? `/${parts.slice(2).join('/')}` : pathname;
};
export const currentLocaleOf = (pathname: string): Locale => (isLocale(pathname.split('/')[1]) ? (pathname.split('/')[1] as Locale) : defaultLocale);
