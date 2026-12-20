import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  const prefixes = ['', '/ar', '/fr'];
  const private_ = prefixes.flatMap(p => [`${p}/account`, `${p}/login`, `${p}/cart`, `${p}/checkout`]);
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/auth/', ...private_] }], sitemap: `${siteUrl()}/sitemap.xml` };
}
