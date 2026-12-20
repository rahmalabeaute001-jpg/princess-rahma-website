'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { dateTime, money } from '@/lib/format';

type Status = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
export type OrderRow = {
  id: string; order_number: string; status: Status; payment_status: string; payment_method: string; fulfilment: string;
  subtotal_dzd: number; delivery_fee_dzd: number; total_dzd: number; customer_name: string; customer_phone: string | null; customer_note: string | null;
  address_snapshot: { recipient_name?: string; wilaya?: string; city?: string; address_line?: string; delivery_instructions?: string } | null;
  created_at: string; items: { product_name_snapshot: string; quantity: number; line_total_dzd: number }[];
};
const statuses: Status[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
const labels: Record<string, string> = { pending: 'Received', processing: 'Being prepared', shipped: 'On its way', delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded', unpaid: 'To pay', paid: 'Paid', failed: 'Payment failed', cash_on_delivery: 'Cash on delivery', pay_at_salon: 'Pay at salon', card_online: 'Card online' };
const message = (code: string) => code === 'order_closed' ? 'A cancelled or refunded order cannot be re-opened.' : code === 'not_allowed' ? 'Only a manager or the owner can do that.' : 'That change could not be saved.';

// Shop orders. Managers move an order through its stages and record cash received; plain staff can read them to prepare parcels.
export function OrderManager({ orders, canManage }: { orders: OrderRow[]; canManage: boolean }) {
  const [rows, setRows] = useState(orders);
  const [note, setNote] = useState('');
  const [bad, setBad] = useState(false);
  async function setStatus(id: string, status: Status) {
    const { error } = await createClient().from('orders').update({ status }).eq('id', id);
    if (error) { setBad(true); setNote(message(error.message)); return; }
    setBad(false); setNote('Order updated.'); setRows(r => r.map(o => (o.id === id ? { ...o, status } : o)));
  }
  async function markPaid(id: string) {
    const { error } = await createClient().rpc('staff_mark_order_paid', { p_order: id });
    if (error) { setBad(true); setNote(message(error.message)); return; }
    setBad(false); setNote('Payment recorded.'); setRows(r => r.map(o => (o.id === id ? { ...o, payment_status: 'paid' } : o)));
  }
  if (!rows.length) return <div className="notice">No shop orders yet. Orders placed on the website appear here.</div>;
  return <div style={{ display: 'grid', gap: 14 }}>
    {note && <p role="status" className={`status${bad ? ' error' : ''}`} style={{ margin: 0 }}>{note}</p>}
    {rows.map(o => {
      const a = o.address_snapshot, digits = (o.customer_phone ?? '').replace(/[^\d]/g, '');
      const closed = o.status === 'cancelled' || o.status === 'refunded';
      return <article key={o.id} className="card" style={{ padding: 20, display: 'grid', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <strong>{o.order_number}</strong><span style={{ color: 'var(--muted)', fontSize: 13 }}>{dateTime(o.created_at)}</span></div>
        <div style={{ fontSize: 14 }}>{o.customer_name}{o.customer_phone ? <> · <span dir="ltr">{o.customer_phone}</span> · <a className="link" href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></> : null}</div>
        <div style={{ fontSize: 14 }}>{o.fulfilment === 'delivery' && a ? `Deliver to ${a.recipient_name ?? ''}: ${a.address_line ?? ''}${a.city ? `, ${a.city}` : ''}, ${a.wilaya ?? ''}${a.delivery_instructions ? ` (${a.delivery_instructions})` : ''}` : 'Pick up at the salon'}</div>
        <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 14 }}>{o.items.map((i, n) => <li key={n}>{i.product_name_snapshot} × {i.quantity} — {money(Number(i.line_total_dzd))}</li>)}</ul>
        <div style={{ fontSize: 14 }}>Subtotal {money(Number(o.subtotal_dzd))} · Delivery {money(Number(o.delivery_fee_dzd))} · <strong>Total {money(Number(o.total_dzd))}</strong></div>
        <div style={{ fontSize: 14 }}>{labels[o.payment_method] ?? o.payment_method} · <strong>{labels[o.payment_status] ?? o.payment_status}</strong>{o.customer_note ? ` · Note: ${o.customer_note}` : ''}</div>
        {canManage && <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <label className="sr-only" htmlFor={`os-${o.id}`}>Order status</label>
          <select id={`os-${o.id}`} className="field" style={{ width: 'auto', minHeight: 40, padding: '6px 12px' }} value={o.status} disabled={closed} onChange={e => void setStatus(o.id, e.target.value as Status)}>{statuses.map(s => <option key={s} value={s}>{labels[s]}</option>)}</select>
          {!closed && o.payment_status !== 'paid' && <button className="btn btn-light btn-small" onClick={() => void markPaid(o.id)}>Mark payment received</button>}
        </div>}
        {!canManage && <div style={{ fontSize: 14 }}>Status: <strong>{labels[o.status]}</strong></div>}
      </article>;
    })}
  </div>;
}
