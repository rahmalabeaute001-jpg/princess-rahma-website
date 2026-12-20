import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { safeNext } from '@/lib/site';
import { currentLocaleOf, localePath } from '@/lib/i18n/config';
import { isSupabaseConfigured } from '@/lib/supabase/public';

// Where email links (confirm your account, reset your password) land. It turns the one-time
// code in the link into a signed-in session, then sends the person on to the right page.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNext(searchParams.get('next'));
  const loginPath = localePath(currentLocaleOf(next), '/login'); // send people back to the sign-in page in their own language
  const code = searchParams.get('code'), tokenHash = searchParams.get('token_hash'), type = searchParams.get('type') as EmailOtpType | null;
  if (!isSupabaseConfigured()) return NextResponse.redirect(`${origin}${loginPath}`);
  const supabase = await createClient();
  let failed = true;
  if (code) failed = Boolean((await supabase.auth.exchangeCodeForSession(code)).error);
  else if (tokenHash && type) failed = Boolean((await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error);
  return NextResponse.redirect(`${origin}${failed ? `${loginPath}?error=1` : next}`);
}
