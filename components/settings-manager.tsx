'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { realValue } from '@/lib/format';

type Json = Record<string, unknown>;
export type SettingsRows = { public_business_profile?: Json; public_contact?: Json; public_social_links?: Json };
type Tr = Record<string, Record<string, string>>;
const trOf = (obj: Json): Tr => ((obj.translations as Tr | undefined) ?? {});
// Keeps every other translated field, changes only the ones on this form (an empty box removes that translation).
function withTranslations(obj: Json, lang: 'ar' | 'fr', fields: Record<string, string>): Tr {
  const all = { ...trOf(obj) }, merged = { ...(all[lang] ?? {}) };
  for (const [k, v] of Object.entries(fields)) { if (v.trim()) merged[k] = v.trim(); else delete merged[k]; }
  if (Object.keys(merged).length) all[lang] = merged; else delete all[lang];
  return all;
}

// Owner-only. Saves the salon's public details into site_settings, which the public pages read.
export function SettingsManager({ initial }: { initial: SettingsRows }) {
  const p = initial.public_business_profile ?? {}, c = initial.public_contact ?? {}, s = initial.public_social_links ?? {};
  const [form, setForm] = useState({
    tagline: realValue(p.tagline), address: realValue(c.address), phone: realValue(c.phone), whatsapp: realValue(c.whatsapp), email: realValue(c.email), hours: realValue(c.hours),
    instagram: realValue(s.instagram), facebook: realValue(s.facebook), tiktok: realValue(s.tiktok),
    ar_tagline: trOf(p).ar?.tagline ?? '', ar_address: trOf(c).ar?.address ?? '', ar_hours: trOf(c).ar?.hours ?? '',
    fr_tagline: trOf(p).fr?.tagline ?? '', fr_address: trOf(c).fr?.address ?? '', fr_hours: trOf(c).fr?.hours ?? ''
  });
  const [msg, setMsg] = useState(''); const [bad, setBad] = useState(false); const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(''); setBad(false);
    for (const k of ['instagram', 'facebook', 'tiktok'] as const) if (form[k] && !/^https:\/\//i.test(form[k])) { setBad(true); setMsg('Social links must start with https://'); return; }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) { setBad(true); setMsg('That email address does not look right.'); return; }
    setBusy(true);
    const supabase = createClient(), { data: { user } } = await supabase.auth.getUser();
    // Existing keys (for example name or currency) are kept; only the fields on this form change.
    const profileTr = withTranslations({ translations: withTranslations(p, 'ar', { tagline: form.ar_tagline }) }, 'fr', { tagline: form.fr_tagline });
    const contactTr = withTranslations({ translations: withTranslations(c, 'ar', { address: form.ar_address, hours: form.ar_hours }) }, 'fr', { address: form.fr_address, hours: form.fr_hours });
    const rows = [
      { key: 'public_business_profile', value: { ...p, tagline: form.tagline, translations: profileTr } },
      { key: 'public_contact', value: { ...c, address: form.address, phone: form.phone, whatsapp: form.whatsapp, email: form.email, hours: form.hours, translations: contactTr } },
      { key: 'public_social_links', value: { ...s, instagram: form.instagram, facebook: form.facebook, tiktok: form.tiktok } }
    ].map(r => ({ ...r, updated_by: user?.id ?? null, updated_at: new Date().toISOString() }));
    const { error } = await supabase.from('site_settings').upsert(rows, { onConflict: 'key' });
    if (error) { setBad(true); setMsg(error.message); } else { await fetch('/api/revalidate', { method: 'POST' }); setMsg('Saved. The public pages now show these details.'); }
    setBusy(false);
  }
  const f = (k: keyof typeof form, label: string, extra: object = {}) => <div><label className="label" htmlFor={`s-${k}`}>{label}</label><input id={`s-${k}`} className="field" value={form[k]} onChange={e => set(k, e.target.value)} {...extra} /></div>;
  return <form onSubmit={save} noValidate className="card form-card" style={{ marginTop: 18 }}>
    <div className="two">{f('phone', 'Phone', { type: 'tel', maxLength: 30 })}{f('whatsapp', 'WhatsApp number', { type: 'tel', maxLength: 30, placeholder: '+213…' })}</div>
    <div className="two">{f('email', 'Public email', { type: 'email', maxLength: 120 })}{f('hours', 'Opening hours', { maxLength: 160, placeholder: 'Sat–Thu 9:00–19:00' })}</div>
    {f('address', 'Address', { maxLength: 240 })}{f('tagline', 'Tagline', { maxLength: 120 })}
    <fieldset className="form-card" style={{ border: '1px solid var(--line)', borderRadius: 16, padding: 16, margin: 0 }}>
      <legend style={{ padding: '0 8px', fontWeight: 700 }}>Arabic and French (optional)</legend>
      <p className="hint" style={{ margin: 0 }}>Shown to customers who use the site in Arabic or French. If left empty, the English text is shown.</p>
      <div className="two">
        {f('ar_tagline', 'Tagline in Arabic', { dir: 'rtl', lang: 'ar', maxLength: 120 })}{f('fr_tagline', 'Tagline in French', { lang: 'fr', maxLength: 120 })}
        {f('ar_address', 'Address in Arabic', { dir: 'rtl', lang: 'ar', maxLength: 240 })}{f('fr_address', 'Address in French', { lang: 'fr', maxLength: 240 })}
        {f('ar_hours', 'Opening hours in Arabic', { dir: 'rtl', lang: 'ar', maxLength: 160 })}{f('fr_hours', 'Opening hours in French', { lang: 'fr', maxLength: 160 })}
      </div>
    </fieldset>
    <div className="two">{f('instagram', 'Instagram link', { type: 'url', placeholder: 'https://…' })}{f('facebook', 'Facebook link', { type: 'url', placeholder: 'https://…' })}</div>
    {f('tiktok', 'TikTok link', { type: 'url', placeholder: 'https://…' })}
    <div><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save salon details'}</button></div>
    {msg && <p role="status" className={`status${bad ? ' error' : ''}`}>{msg}</p>}
  </form>;
}
