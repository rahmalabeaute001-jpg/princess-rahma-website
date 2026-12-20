import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/proxy';
import { LANG_COOKIE, isLocale, type Locale } from '@/lib/i18n/config';

// Routes that are not translated pages (the staff workspace is English only; api and auth are not pages).
const NOT_PAGES = /^\/(admin|api|auth)(\/|$)/;
const FILE = /\.[a-zA-Z0-9]+$/;
const YEAR = 60 * 60 * 24 * 365;

// Picks the first language in the browser's Accept-Language list that the site offers.
function fromBrowser(header: string | null): Locale | null {
  if (!header) return null;
  const ranked = header.split(',').map(part => { const [tag, q] = part.trim().split(';q='); return { base: tag.split('-')[0].toLowerCase(), q: q ? Number(q) : 1 }; }).sort((a, b) => b.q - a.q);
  for (const { base } of ranked) if (isLocale(base)) return base;
  return null;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const passThrough = () => updateSession(request);
  if (NOT_PAGES.test(pathname) || FILE.test(pathname)) return passThrough();

  const first = pathname.split('/')[1];
  if (first === 'ar' || first === 'fr') return passThrough();
  if (first === 'en') { // English has no prefix: /en/services -> /services
    const clean = new URL(request.url); clean.pathname = pathname.slice(3) || '/';
    return updateSession(request, () => NextResponse.redirect(clean, 308));
  }

  // English address (no prefix). Send people to the language they chose, or the one their browser prefers.
  const saved = request.cookies.get(LANG_COOKIE)?.value;
  const detected = isLocale(saved) ? null : fromBrowser(request.headers.get('accept-language'));
  const target: Locale | null = isLocale(saved) ? saved : detected;
  if (target && target !== 'en' && request.method === 'GET') {
    const dest = new URL(request.url); dest.pathname = `/${target}${pathname === '/' ? '' : pathname}`; dest.search = search;
    const res = await updateSession(request, () => NextResponse.redirect(dest, 307));
    if (detected) res.cookies.set(LANG_COOKIE, detected, { path: '/', maxAge: YEAR, sameSite: 'lax' });
    return res;
  }
  const inner = new URL(request.url); inner.pathname = `/en${pathname === '/' ? '' : pathname}`;
  return updateSession(request, () => NextResponse.rewrite(inner, { request }));
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'] };
