import Link from 'next/link';
import { getDictionary } from '@/lib/i18n';
import { localePath, type Locale } from '@/lib/i18n/config';

// Switches between a customer's appointments and her shop orders.
export function AccountTabs({ locale, current }: { locale: Locale; current: 'appointments' | 'orders' }) {
  const t = getDictionary(locale);
  return <nav className="tabs-lite container" aria-label={t.nav.myAppointments}>
    <Link href={localePath(locale, '/account/appointments')} aria-current={current === 'appointments' ? 'page' : undefined}>{t.orders.tabs.appointments}</Link>
    <Link href={localePath(locale, '/account/orders')} aria-current={current === 'orders' ? 'page' : undefined}>{t.orders.tabs.orders}</Link>
  </nav>;
}
