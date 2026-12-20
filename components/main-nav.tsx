'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { stripLocale } from '@/lib/i18n/config';
import { useI18n } from '@/components/i18n-provider';

export function MainNav() {
  const { t, path } = useI18n();
  const current = stripLocale(usePathname()) || '/';
  const links = [['/', t.nav.home], ['/services', t.nav.services], ['/shop', t.nav.shop], ['/book', t.nav.appointments], ['/contact', t.nav.contact]] as const;
  return <nav className="nav" aria-label={t.a11y.mainNav}>{links.map(([href, label]) => <Link key={href} href={path(href)} aria-current={(href === '/' ? current === '/' : current.startsWith(href)) ? 'page' : undefined}>{label}</Link>)}</nav>;
}
