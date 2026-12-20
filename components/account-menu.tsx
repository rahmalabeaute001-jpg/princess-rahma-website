'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, LogOut, User } from 'lucide-react';
import { createClient, hasSupabase } from '@/lib/supabase/client';
import { useI18n } from '@/components/i18n-provider';

type Who = { name: string; role: string } | null;
export function AccountMenu() {
  const { t, path } = useI18n();
  const fallbackName = t.nav.myAppointments;
  const router = useRouter();
  const [who, setWho] = useState<Who>(null);
  const [ready, setReady] = useState(() => !hasSupabase());
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasSupabase()) return;
    const supabase = createClient();
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setWho(null); setReady(true); return; }
      const { data: profile } = await supabase.from('profiles').select('full_name,role').eq('id', user.id).maybeSingle();
      setWho({ name: (profile?.full_name || user.email || fallbackName).split(' ')[0], role: profile?.role || 'customer' });
      setReady(true);
    }
    // The listener reports the current session straight away, then again whenever the person signs in or out.
    const { data: sub } = supabase.auth.onAuthStateChange(() => { setTimeout(() => void load(), 0); });
    return () => sub.subscription.unsubscribe();
  }, [fallbackName]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close); return () => document.removeEventListener('mousedown', close);
  }, []);

  async function signOut() { await createClient().auth.signOut(); setOpen(false); setWho(null); router.push(path('/')); router.refresh(); }
  if (!ready) return <span style={{ width: 96, height: 42 }} aria-hidden="true" />;
  if (!who) return <Link href={path('/login')} className="menu-btn" aria-label={t.nav.signIn}><User size={16} aria-hidden="true" /><span className="acct-text">{t.nav.signIn}</span></Link>;
  const staff = ['owner', 'manager', 'staff'].includes(who.role);
  return <div className="menu-wrap" ref={box}>
    <button className="menu-btn" aria-label={who.name} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(o => !o)}><User size={16} aria-hidden="true" /><span className="acct-text">{who.name}</span> <ChevronDown size={14} aria-hidden="true" /></button>
    {open && <div className="menu-pop" role="menu">
      <Link role="menuitem" href={path('/account/appointments')} onClick={() => setOpen(false)}>{t.nav.myAppointments}</Link>
      <Link role="menuitem" href={path('/account/orders')} onClick={() => setOpen(false)}>{t.orders.title}</Link>
      {staff && <Link role="menuitem" href="/admin" onClick={() => setOpen(false)}>{t.nav.workspace}</Link>}
      <button role="menuitem" onClick={signOut}><LogOut size={14} aria-hidden="true" style={{ display: 'inline', marginInlineEnd: 8 }} />{t.nav.signOut}</button>
    </div>}
  </div>;
}
