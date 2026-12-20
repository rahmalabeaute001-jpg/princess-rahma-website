import type { Dict } from '@/lib/i18n';

// Supabase sends its sign-in errors in English. This turns them into the visitor's language.
type AuthLike = { message?: string; code?: string } | null | undefined;
export function authError(err: AuthLike, t: Dict): string {
  const m = (err?.message ?? '').toLowerCase(), c = (err?.code ?? '').toLowerCase();
  if (c === 'invalid_credentials' || m.includes('invalid login credentials')) return t.auth.errInvalid;
  if (c === 'email_not_confirmed' || m.includes('not confirmed')) return t.auth.errUnconfirmed;
  if (c === 'user_already_exists' || m.includes('already registered')) return t.auth.errExists;
  if (c === 'weak_password' || m.includes('password should be') || m.includes('weak password')) return t.auth.errWeak;
  if (c.includes('rate_limit') || m.includes('rate limit') || m.includes('too many')) return t.auth.errRate;
  return t.auth.errGeneric;
}
