'use client';
import { createContext, useContext, type ReactNode } from 'react';
import { localePath, type Locale } from '@/lib/i18n/config';
import { getDictionary, type Dict } from '@/lib/i18n';

type Value = { locale: Locale; t: Dict; path: (p: string) => string };
const Ctx = createContext<Value | null>(null);

// Makes the visitor's language available to every client component (forms, menus, tab bar).
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <Ctx.Provider value={{ locale, t: getDictionary(locale), path: p => localePath(locale, p) }}>{children}</Ctx.Provider>;
}
export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n must be used inside I18nProvider');
  return v;
}
