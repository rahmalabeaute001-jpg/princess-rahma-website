import { dateTime as dateTimeFor, money as moneyFor } from '@/lib/i18n/config';

// English-formatted helpers used by the staff workspace (which is English only).
export const money = (amount: number) => moneyFor(amount, 'en');
export const dateTime = (iso: string, style: 'full' | 'medium' = 'medium') => dateTimeFor(iso, 'en', style);

// Settings stored by the starter database contain placeholder text such as "Add salon phone".
// Treat that text as "not set yet" so it never appears on the public site.
export const realValue = (value: unknown): string => {
  const text = typeof value === 'string' ? value.trim() : '';
  return !text || /^add salon/i.test(text) ? '' : text;
};

export const slugify = (value: string) =>
  value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Names written in Arabic have no Latin letters, so a readable slug cannot be made from them.
export const makeSlug = (name: string) => slugify(name) || `item-${crypto.randomUUID().slice(0, 8)}`;
