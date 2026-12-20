import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Refreshes the sign-in session cookie on each request. `respond` builds the response (continue, rewrite or redirect),
// so the refreshed cookies always travel with whichever response is sent.
export async function updateSession(request: NextRequest, respond: () => NextResponse = () => NextResponse.next({ request })) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let response = respond();
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = respond();
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        // Responses that set cookies must never be stored by a shared cache.
        for (const [header, value] of Object.entries(headers ?? {})) response.headers.set(header, value);
      }
    }
  });
  await supabase.auth.getClaims();
  return response;
}
