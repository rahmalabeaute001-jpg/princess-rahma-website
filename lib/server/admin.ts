import { createClient } from '@supabase/supabase-js';

// The website's own server may use the service-role key in two places only: recording a card payment and attaching a
// payment reference. It is never sent to the browser. Without the key, card payments are simply switched off.
export const adminConfigured = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
}
