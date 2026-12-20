import { I18nProvider } from '@/components/i18n-provider';
import { CartProvider } from '@/components/cart-provider';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PromoBanner } from '@/components/promo-banner';
import { TabBar } from '@/components/tab-bar';
import { PwaRegister } from '@/components/pwa';
import { getDictionary } from '@/lib/i18n';
import type { Locale } from '@/lib/i18n/config';

// The frame around every page: skip link, promotion banner, header, footer and the phone tab bar.
export function SiteShell({ locale, children, tabBar = true }: { locale: Locale; children: React.ReactNode; tabBar?: boolean }) {
  const t = getDictionary(locale);
  return <I18nProvider locale={locale}><CartProvider>
    <a className="skip" href="#main">{t.a11y.skip}</a>
    <PwaRegister /><PromoBanner locale={locale} /><Header locale={locale} /><main id="main">{children}</main><Footer locale={locale} />{tabBar && <TabBar />}
  </CartProvider></I18nProvider>;
}
