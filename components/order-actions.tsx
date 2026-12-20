'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useI18n } from '@/components/i18n-provider';
import { goTo } from '@/lib/navigate';

// Buttons on an order: pay by card (again) and cancel while the salon has not started on it.
export function OrderActions({ orderId, canPay, canCancel }: { orderId: string; canPay: boolean; canCancel: boolean }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState('');

  async function pay() {
    setBusy(true); setMessage('');
    try {
      const res = await fetch('/api/orders/pay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order_id: orderId, locale }) });
      const j = await res.json();
      if (res.ok && j.url) { goTo(j.url); return; }
    } catch { /* shown below */ }
    setMessage(t.orders.payError); setBusy(false);
  }
  async function cancel() {
    setBusy(true); setMessage('');
    const { error } = await createClient().rpc('cancel_my_order', { p_order: orderId });
    if (error) { setMessage(t.orders.cancelFail); setBusy(false); setConfirming(false); return; }
    router.refresh();
  }
  return <div style={{ display: 'grid', gap: 10 }}>
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
      {canPay && <button className="btn" disabled={busy} onClick={pay}>{t.orders.payNow}</button>}
      {canCancel && !confirming && <button className="btn btn-light" disabled={busy} onClick={() => setConfirming(true)}>{t.orders.cancel}</button>}
      {canCancel && confirming && <><span style={{ alignSelf: 'center' }}>{t.orders.cancelConfirm}</span><button className="btn" disabled={busy} onClick={cancel}>{busy ? t.orders.cancelling : t.orders.cancel}</button><button className="btn btn-light" disabled={busy} onClick={() => setConfirming(false)}>×</button></>}
    </div>
    {message && <p role="alert" className="status error" style={{ margin: 0 }}>{message}</p>}
  </div>;
}
