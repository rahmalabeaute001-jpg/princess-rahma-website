import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';
import { localePath, locales } from '@/lib/i18n/config';

// Every public page in all three languages, each pointing to its translations.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ['/', '/services', '/shop', '/book', '/contact'].flatMap(path => locales.map(locale => ({
    url: `${base}${localePath(locale, path)}`, changeFrequency: 'weekly' as const, priority: path === '/' ? 1 : 0.7,
    alternates: { languages: Object.fromEntries(locales.map(l => [l, `${base}${localePath(l, path)}`])) }
  })));
}
