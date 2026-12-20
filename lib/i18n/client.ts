import { LANG_COOKIE, type Locale } from '@/lib/i18n/config';

// Remembers the visitor's language for a year, so the site opens in it next time.
export function rememberLanguage(locale: Locale) {
  document.cookie = `${LANG_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}
