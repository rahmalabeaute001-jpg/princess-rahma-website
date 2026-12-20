'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useI18n } from '@/components/i18n-provider';

type ServiceOption = { id: string; name: string; slug: string; duration: number };

export function BookingForm({ services, preselect }: { services: ServiceOption[]; preselect?: string }) {
  const { t, locale, path } = useI18n();
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const chosen = services.find(s => s.slug === preselect)?.id ?? '';

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      setUserId(user?.id ?? null);
      if (user) { const { data } = await supabase.from('profiles').select('phone').eq('id', user.id).maybeSingle(); if (data?.phone) setPhone(data.phone); }
    });
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, data = new FormData(form);
    const date = String(data.get('date') || ''), time = String(data.get('time') || '');
    const when = new Date(`${date}T${time}:00`);
    const cleanPhone = phone.trim();
    setError(true);
    if (!date || !time || Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) { setStatus(t.book.errFuture); return; }
    if (!/^[+0-9 ()-]{6,20}$/.test(cleanPhone)) { setStatus(t.book.errPhone); return; }
    setBusy(true); setStatus('');
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setStatus(t.book.errSignIn); return; }
      // The phone number and the language the customer is using are saved on her profile, so the salon can reach her in her language.
      const saved = await supabase.from('profiles').update({ phone: cleanPhone, preferred_language: locale }).eq('id', user.id);
      if (saved.error) { setStatus(t.book.errPhoneSave); return; }
      const { error: insertError } = await supabase.from('appointments').insert({
        customer_id: user.id, service_id: String(data.get('service_id')), requested_at: when.toISOString(), customer_note: String(data.get('note') || '').trim() || null
      });
      if (insertError) { setStatus(t.book.errSubmit); return; }
      form.reset(); setDone(true); setError(false);
    } catch { setStatus(t.book.errSubmit); }
    finally { setBusy(false); }
  }

  if (userId === undefined) return <div className="card form-card" aria-busy="true">{t.common.loading}</div>;
  if (userId === null) return <div className="card form-card" style={{ textAlign: 'center' }}>
    <h2 style={{ fontSize: 32 }}>{t.book.signInTitle}</h2>
    <p className="muted" style={{ margin: 0 }}>{t.book.signInText}</p>
    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}><Link className="btn" href={`${path('/login')}?next=${encodeURIComponent(path(preselect ? `/book?service=${preselect}` : '/book'))}`}>{t.book.signIn}</Link><Link className="btn btn-light" href={`${path('/login')}?mode=up&next=${encodeURIComponent(path('/book'))}`}>{t.book.createAccount}</Link></div>
  </div>;
  if (done) return <div className="card form-card" style={{ textAlign: 'center' }} role="status"><CheckCircle2 size={44} aria-hidden="true" style={{ color: 'var(--orchid)', margin: 'auto' }} /><h2 style={{ fontSize: 32 }}>{t.book.sentTitle}</h2><p className="muted" style={{ margin: 0 }}>{t.book.sentText}</p><div><Link className="btn" href={path('/account/appointments')}>{t.book.viewMine}</Link></div></div>;

  return <form onSubmit={submit} className="card form-card" noValidate>
    <div><label className="label" htmlFor="service_id">{t.book.service}</label><select id="service_id" name="service_id" className="field" required defaultValue={chosen}><option value="" disabled>{t.book.selectService}</option>{services.map(s => <option key={s.id} value={s.id}>{s.name} ({s.duration} {t.common.min})</option>)}</select></div>
    <div className="two">
      <div><label className="label" htmlFor="booking-date">{t.book.date}</label><input id="booking-date" className="field" type="date" name="date" min={new Date().toLocaleDateString('en-CA')} required /></div>
      <div><label className="label" htmlFor="booking-time">{t.book.time}</label><input id="booking-time" className="field" type="time" name="time" required /></div>
    </div>
    <div><label className="label" htmlFor="booking-phone">{t.book.phone}</label><input id="booking-phone" className="field" type="tel" inputMode="tel" dir="ltr" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="0555 12 34 56" required /><p className="hint">{t.book.phoneHint}</p></div>
    <div><label className="label" htmlFor="booking-note">{t.book.notes}</label><textarea id="booking-note" className="field" rows={3} name="note" maxLength={1000} placeholder={t.book.notesPlaceholder} /></div>
    <button disabled={busy} className="btn">{busy ? t.book.sending : t.book.submit}</button>
    {status && <p role="status" aria-live="polite" className={`status${error ? ' error' : ''}`}>{status}</p>}
    <p className="hint" style={{ margin: 0 }}>{t.book.disclaimer}</p>
  </form>;
}
