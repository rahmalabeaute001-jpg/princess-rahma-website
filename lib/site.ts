// Public address of the website (used for sharing previews, sitemap and sign-in email links).
// Netlify provides URL automatically; NEXT_PUBLIC_SITE_URL overrides it for a custom domain.
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || 'http://localhost:3000').replace(/\/+$/, '');

// Only allow sign-in redirects to pages on this site, never to another website.
export const safeNext = (value: string | null | undefined, fallback = '/account/appointments') =>
  value && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : fallback;
