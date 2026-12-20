import { en, type Dict } from './dictionaries/en';
import { ar } from './dictionaries/ar';
import { fr } from './dictionaries/fr';
import type { Locale } from './config';

export type { Dict };
const dictionaries: Record<Locale, Dict> = { en, ar, fr };
export const getDictionary = (locale: Locale): Dict => dictionaries[locale];

// Fills {placeholders} in a translated sentence.
export const fmt = (template: string, values: Record<string, string | number> = {}) =>
  template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''));

// Translations stored in the database (column "translations") look like {"ar": {"name": "…"}, "fr": {…}}.
// The English text in the main column is always the fallback, so nothing disappears when a translation is missing.
export type Translations = Partial<Record<Locale, Record<string, string | null | undefined>>> | null | undefined;
export function pick(base: string | null | undefined, translations: Translations, field: string, locale: Locale): string | null {
  if (locale !== 'en') {
    const text = translations?.[locale]?.[field];
    if (typeof text === 'string' && text.trim()) return text.trim();
  }
  return base ?? null;
}
