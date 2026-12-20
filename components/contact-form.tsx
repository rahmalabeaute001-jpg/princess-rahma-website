'use client';
import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { createClient, hasSupabase } from '@/lib/supabase/client';
import { fmt } from '@/lib/i18n';
import { useI18n } from '@/components/i18n-provider';

// Messages are saved in the database table contact_messages, where the salon team reads them in the workspace.
export function ContactForm({ about }: { about?: string }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError('');
    const fd = new FormData(e.currentTarget);
    if (String(fd.get('website') || '')) { setSent(true); return; } // hidden spam trap: bots fill it, people never see it
    const name = String(fd.get('name') || '').trim(), email = String(fd.get('email') || '').trim(), phone = String(fd.get('phone') || '').trim();
    const subject = String(fd.get('subject') || '').trim(), message = String(fd.get('message') || '').trim();
    if (!name) { setError(t.contact.errName); return; }
    if (!email && !phone) { setError(t.contact.errReply); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setError(t.contact.errEmail); return; }
    if (message.length < 5) { setError(t.contact.errMessage); return; }
    if (!hasSupabase()) { setError(t.contact.errNotConnected); return; }
    setBusy(true);
    const { error: err } = await createClient().from('contact_messages').insert({ sender_name: name, sender_email: email || null, sender_phone: phone || null, subject: subject || null, message });
    setBusy(false);
    if (err) setError(t.contact.errSend); else setSent(true);
  }
  if (sent) return <div className="card form-card" style={{ textAlign: 'center' }} role="status"><CheckCircle2 size={44} aria-hidden="true" style={{ color: 'var(--orchid)', margin: 'auto' }} /><h2 style={{ fontSize: 32 }}>{t.contact.sentTitle}</h2><p className="muted" style={{ margin: 0 }}>{t.contact.sentText}</p></div>;
  return <form onSubmit={submit} className="card form-card" noValidate>
    <h2 style={{ fontSize: 30 }}>{t.contact.formTitle}</h2>
    <div className="two"><div><label className="label" htmlFor="c-name">{t.contact.name}</label><input id="c-name" name="name" className="field" autoComplete="name" maxLength={120} required /></div><div><label className="label" htmlFor="c-phone">{t.contact.phoneField}</label><input id="c-phone" name="phone" type="tel" inputMode="tel" dir="ltr" className="field" autoComplete="tel" maxLength={30} /></div></div>
    <div><label className="label" htmlFor="c-email">{t.contact.emailField}</label><input id="c-email" name="email" type="email" dir="ltr" className="field" autoComplete="email" maxLength={254} /><p className="hint">{t.contact.emailHint}</p></div>
    <div><label className="label" htmlFor="c-subject">{t.contact.subject}</label><input id="c-subject" name="subject" className="field" maxLength={200} defaultValue={about ? fmt(t.contact.aboutPrefill, { product: about }) : ''} /></div>
    <div><label className="label" htmlFor="c-message">{t.contact.message}</label><textarea id="c-message" name="message" className="field" rows={5} maxLength={2000} required /></div>
    <div className="hp" aria-hidden="true"><label>{t.contact.spamLabel}<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <button className="btn" disabled={busy}>{busy ? t.contact.sending : t.contact.send}</button>
    {error && <p role="alert" className="status error">{error}</p>}
  </form>;
}
