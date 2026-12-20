import type { Metadata, Viewport } from 'next';
import '../../globals.css';
import { SiteShell } from '@/components/site-shell';
import { getDictionary } from '@/lib/i18n';
import { dirOf, locales } from '@/lib/i18n/config';
import { readLocale } from '@/lib/i18n/page';
import { siteUrl } from '@/lib/site';

export const revalidate = 60;
export const dynamicParams = false;
export const generateStaticParams = () => locales.map(locale => ({ locale }));

const ogLocale = { en: 'en_GB', ar: 'ar_DZ', fr: 'fr_DZ' } as const;
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await readLocale(params), t = getDictionary(locale);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: t.meta.title, template: `%s | ${t.brand.name}` }, description: t.meta.description, applicationName: 'Princess Rahma',
    openGraph: { siteName: t.brand.name, type: 'website', locale: ogLocale[locale], title: t.meta.title, description: t.meta.ogDescription },
    icons: { icon: [{ url: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { url: '/icon-512.png', sizes: '512x512', type: 'image/png' }], apple: '/apple-touch-icon.png' },
    appleWebApp: { capable: true, title: 'Princess Rahma', statusBarStyle: 'default' }
  };
}
export const viewport: Viewport = { themeColor: '#fcf7f3', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const locale = await readLocale(params);
  const arabicFonts = locale === 'ar' ? '&family=Amiri:wght@400;700&family=Tajawal:wght@400;500;700' : '';
  return <html lang={locale} dir={dirOf(locale)}><head>
    {/* Fonts are loaded with plain links (not next/font) so the build does not need internet access to Google. */}
    <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
    <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=DM+Sans:wght@400;500;600;700${arabicFonts}&display=swap`} />
  </head><body><SiteShell locale={locale}>{children}</SiteShell></body></html>;
}
