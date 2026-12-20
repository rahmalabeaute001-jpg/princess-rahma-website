'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarHeart, House, ShoppingBag, Sparkles, User } from 'lucide-react';
import { stripLocale } from '@/lib/i18n/config';
import { useI18n } from '@/components/i18n-provider';

export function TabBar() {
  const { t, path } = useI18n();
  const current = stripLocale(usePathname()) || '/';
  const tabs = [['/', t.tabs.home, House], ['/services', t.tabs.services, Sparkles], ['/book', t.tabs.book, CalendarHeart], ['/shop', t.tabs.shop, ShoppingBag], ['/account/appointments', t.tabs.account, User]] as const;
  return <nav className="tabbar" aria-label={t.a11y.appNav}>{tabs.map(([href, label, Icon]) => {
    const on = href === '/' ? current === '/' : current.startsWith(href === '/account/appointments' ? '/account' : href);
    const isBook = href === '/book';
    return <Link key={href} href={path(href)} aria-current={on ? 'page' : undefined} className={isBook ? 'book' : undefined}>
      {isBook ? <span className="pill"><Icon size={22} aria-hidden="true" /></span> : <Icon size={22} aria-hidden="true" />}<span style={isBook ? { color: on ? 'var(--orchid-deep)' : 'var(--muted)' } : undefined}>{label}</span>
    </Link>;
  })}</nav>;
}
