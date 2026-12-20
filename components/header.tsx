import Link from 'next/link';
import { BrandMark } from '@/components/art';
import { MainNav } from '@/components/main-nav';
import { AccountMenu } from '@/components/account-menu';
import { LanguageSwitcher } from '@/components/language-switcher';
import { CartLink } from '@/components/cart-link';
import { getDictionary } from '@/lib/i18n';
import { localePath, type Locale } from '@/lib/i18n/config';

export function Header({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return <header className="site-header"><div className="container bar">
    <Link href={localePath(locale, '/')} className="brand"><BrandMark /><span><span className="brand-name">{t.brand.name}</span><span className="brand-sub">{t.brand.sub}</span></span></Link>
    <MainNav />
    <div className="header-actions"><LanguageSwitcher /><CartLink /><AccountMenu /><Link className="btn btn-small" href={localePath(locale, '/book')}>{t.nav.bookNow}</Link></div>
  </div></header>;
}
