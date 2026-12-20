'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Rich } from '@/components/rich';
import { useI18n } from '@/components/i18n-provider';
import { authError } from '@/lib/i18n/auth-errors';

export function PasswordForm() {
  const { t, path } = useI18n();
  const router = useRouter();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { createClient().auth.getUser().then(({ data }) => setSignedIn(Boolean(data.user))); }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget), password = String(fd.get('password')), again = String(fd.get('again'));
    if (password !== again) { setMessage(t.auth.mismatch); return; }
    setBusy(true); setMessage('');
    const { error } = await createClient().auth.updateUser({ password });
    if (error) { setMessage(authError(error, t)); setBusy(false); return; }
    router.push(path('/account/appointments')); router.refresh();
  }
  return <section className="section tight"><div className="container" style={{ maxWidth: 480 }}>
    <div className="page-head" style={{ padding: '0 0 24px' }}><h1 style={{ fontSize: 'clamp(38px,6vw,54px)' }}>{t.auth.passwordTitle}</h1></div>
    {signedIn === false ? <div className="notice"><Rich text={t.auth.resetExpired} parts={{ link: <Link className="link" href={path('/login')}>{t.auth.requestNew}</Link> }} /></div> :
    <form onSubmit={submit} className="card form-card">
      <div><label className="label" htmlFor="password">{t.auth.newPassword}</label><input id="password" className="field" name="password" type="password" dir="ltr" minLength={8} autoComplete="new-password" required /><p className="hint">{t.auth.passwordHint}</p></div>
      <div><label className="label" htmlFor="again">{t.auth.repeatPassword}</label><input id="again" className="field" name="again" type="password" dir="ltr" minLength={8} autoComplete="new-password" required /></div>
      <button className="btn" disabled={busy || signedIn === null}>{busy ? t.auth.saving : t.auth.save}</button>
      {message && <p role="status" className="status error">{message}</p>}
    </form>}
  </div></section>;
}
