import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/public';

// Called by the salon workspace right after a save, so changes show on the public pages straight away
// instead of waiting for the one-minute refresh. Only signed-in salon team members may call it.
export async function POST() {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: 'Not connected.' }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in is required.' }, { status: 401 });
  const { data: profile } = await supabase.from('profiles').select('role,is_active').eq('id', user.id).maybeSingle();
  if (!profile?.is_active || !['owner', 'manager', 'staff'].includes(profile.role)) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
