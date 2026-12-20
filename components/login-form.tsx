'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient, hasSupabase } from '@/lib/supabase/client';
import { safeNext } from '@/lib/site';
import { useI18n } from '@/components/i18n-provider';
import { authError } from '@/lib/i18n/auth-errors';

type Mode = 'in' | 'up' | 'reset';
export function LoginForm() {
  const { t, path } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'), path('/account/appointments'));
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'up' ? 'up' : 'in');
  const [message, setMessage] = useState(params.get('error') ? t.auth.linkExpired : '');
  const [failed, setFailed] = useState(Boolean(params.get('error')));
  const [busy, setBusy] = useState(false);
  const titles: Record<Mode, string> = { in: t.auth.titleIn, up: t.auth.titleUp, reset: t.auth.titleReset };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage(''); setFailed(false);
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get('email') || '').trim(), password = String(fd.get('password') || '');
    if (!hasSupabase()) { setFailed(true); setMessage(t.auth.notConnected); setBusy(false); return; }
    const supabase = createClient();
    const origin = window.location.origin;
    if (mode === 'in') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) { setFailed(true); setMessage(authError(error, t)); setBusy(false); return; }
      router.push(next); router.refresh(); return;
    }
    if (mode === 'up') {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: String(fd.get('name') || '').trim() }, emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` } });
      if (error) { setFailed(true); setMessage(authError(error, t)); }
      else if (data.session) { router.push(next); router.refresh(); return; }
      else setMessage(t.auth.created);
    } else {
      await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(path('/account/update-password'))}` });
      setMessage(t.auth.resetSent);
    }
    setBusy(false);
  }

  const linkBtn = { background: 'none', border: 0, cursor: 'pointer' } as const;
  return <section className="section tight"><div className="container" style={{ maxWidth: 480 }}>
    <div className="page-head" style={{ padding: '0 0 24px' }}><span className="eyebrow">{t.auth.eyebrow}</span><h1 style={{ fontSize: 'clamp(38px,6vw,54px)' }}>{titles[mode]}</h1><p className="muted" style={{ margin: 0 }}>{mode === 'reset' ? t.auth.subReset : t.auth.subDefault}</p></div>
    <form onSubmit={submit} className="card form-card">
      {mode === 'up' && <div><label className="label" htmlFor="name">{t.auth.fullName}</label><input id="name" className="field" name="name" autoComplete="name" required /></div>}
      <div><label className="label" htmlFor="email">{t.auth.email}</label><input id="email" className="field" name="email" type="email" dir="ltr" autoComplete="email" required /></div>
      {mode !== 'reset' && <div><label className="label" htmlFor="password">{t.auth.password}</label><input id="password" className="field" name="password" type="password" dir="ltr" minLength={8} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required />{mode === 'up' && <p className="hint">{t.auth.passwordHint}</p>}</div>}
      <button className="btn" disabled={busy}>{busy ? t.auth.wait : mode === 'in' ? t.auth.btnIn : mode === 'up' ? t.auth.btnUp : t.auth.btnReset}</button>
      {message && <p role="status" className={`status${failed ? ' error' : ''}`}>{message}</p>}
      <div style={{ display: 'grid', gap: 8, textAlign: 'center' }}>
        {mode === 'in' && <button type="button" className="link" style={linkBtn} onClick={() => { setMode('reset'); setMessage(''); }}>{t.auth.forgot}</button>}
        <button type="button" className="link" style={linkBtn} onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMessage(''); }}>{mode === 'in' ? t.auth.toUp : t.auth.toIn}</button>
      </div>
    </form>
  </div></section>;
}
