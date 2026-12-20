'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { parseShop, type ShopSettings } from '@/lib/shop';

// Owner-only: delivery, pick-up, payment options and the delivery fee.
export function ShopSettingsManager({ initial }: { initial: unknown }) {
  const [form, setForm] = useState<ShopSettings>(parseShop(initial));
  const [cardReady, setCardReady] = useState<boolean | null>(null);
  const [msg, setMsg] = useState(''); const [bad, setBad] = useState(false); const [busy, setBusy] = useState(false);
  useEffect(() => { fetch('/api/payments/config').then(r => r.json()).then(j => setCardReady(Boolean(j.card))).catch(() => setCardReady(false)); }, []);
  const flag = (k: 'delivery_enabled' | 'pickup_enabled' | 'cash_on_delivery_enabled' | 'card_online_enabled', label: string) =>
    <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}><input type="checkbox" checked={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.checked }))} /> {label}</label>;
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(''); setBad(false);
    if (!(form.delivery_fee_dzd >= 0) || !(form.free_delivery_over_dzd >= 0)) { setBad(true); setMsg('Amounts must be zero or more.'); return; }
    setBusy(true);
    const supabase = createClient(), { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('site_settings').upsert({ key: 'public_shop', value: form, updated_by: user?.id ?? null, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) { setBad(true); setMsg('Could not save the shop settings.'); } else { await fetch('/api/revalidate', { method: 'POST' }); setMsg('Saved. The cart and checkout use these rules straight away.'); }
    setBusy(false);
  }
  return <form onSubmit={save} className="card form-card" style={{ marginTop: 18 }}>
    <div style={{ display: 'grid', gap: 10 }}>{flag('delivery_enabled', 'Home delivery')}{flag('pickup_enabled', 'Pick up at the salon')}{flag('cash_on_delivery_enabled', 'Cash on delivery')}{flag('card_online_enabled', 'Online card payment (EDAHABIA / CIB)')}</div>
    <p className="hint" style={{ margin: 0 }}>{cardReady === null ? '' : cardReady ? 'The website is connected to the card payment provider.' : 'Card payment is not set up on the website yet, so customers will not see it. See the deployment guide to add the provider keys.'}</p>
    <div className="two">
      <div><label className="label" htmlFor="sh-fee">Delivery fee (DZD)</label><input id="sh-fee" className="field" type="number" min={0} step={50} value={form.delivery_fee_dzd} onChange={e => setForm(f => ({ ...f, delivery_fee_dzd: Number(e.target.value) }))} /></div>
      <div><label className="label" htmlFor="sh-free">Free delivery over (DZD, 0 = never)</label><input id="sh-free" className="field" type="number" min={0} step={500} value={form.free_delivery_over_dzd} onChange={e => setForm(f => ({ ...f, free_delivery_over_dzd: Number(e.target.value) }))} /></div>
    </div>
    <div><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save shop settings'}</button></div>
    {msg && <p role="status" className={`status${bad ? ' error' : ''}`}>{msg}</p>}
  </form>;
}
