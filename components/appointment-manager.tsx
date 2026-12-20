'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
type Appointment = {
  id: string;
  requested_at: string;
  status: AppointmentStatus;
  customer_note: string | null;
  customer_name: string;
  customer_phone: string | null;
  customer_language: string | null;
  service_name: string;
  staff_name: string | null;
};

const statuses: { value: AppointmentStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'no_show', label: 'No-show' },
];

export function AppointmentManager({ appointments, canManage }: { appointments: Appointment[]; canManage: boolean }) {
  const [rows, setRows] = useState(appointments);
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  async function changeStatus(id: string, status: AppointmentStatus) {
    setSaving(id);
    setMessage('');
    const supabase = createClient();
    const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
    if (error) {
      setMessage(`Could not update appointment: ${error.message}`);
    } else {
      setRows((current) => current.map((row) => row.id === id ? { ...row, status } : row));
      setMessage('Appointment status updated.');
    }
    setSaving(null);
  }

  if (!rows.length) return <div className="notice">There are no appointment requests yet. New customer requests will appear here.</div>;

  return <div style={{ display: 'grid', gap: 12 }}>
    {message && <p role="status" style={{ fontSize: 13, color: 'var(--rose)' }}>{message}</p>}
    {rows.map((row) => <article className="card" key={row.id} style={{ padding: 18, display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'start' }}>
        <div>
          <strong>{row.service_name}</strong>
          <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 4 }}>{new Date(row.requested_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Algiers' })}</div>
        </div>
        <span className="eyebrow" style={{ color: row.status === 'confirmed' ? '#2f6a47' : row.status === 'cancelled' ? 'var(--orchid-deep)' : 'var(--gold-ink)' }}>{row.status.replace('_', ' ')}</span>
      </div>
      <div style={{ fontSize: 13 }}><strong>{row.customer_name}</strong>{row.customer_phone ? <span style={{ color: 'var(--muted)' }}> · {row.customer_phone}</span> : null}{row.customer_language ? <span style={{ color: 'var(--muted)' }}> · speaks {({ ar: 'Arabic', fr: 'French', en: 'English' } as Record<string, string>)[row.customer_language] ?? row.customer_language}</span> : null}</div>
      {row.staff_name && <div style={{ fontSize: 12, color: 'var(--muted)' }}>Professional: {row.staff_name}</div>}
      {row.customer_note && <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>Note: {row.customer_note}</p>}
      {canManage && <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <label htmlFor={`status-${row.id}`} className="label" style={{ margin: 0 }}>Update status</label>
        <select id={`status-${row.id}`} className="field" style={{ width: 'auto', minWidth: 160, padding: '9px 11px' }} value={row.status} disabled={saving === row.id} onChange={(event) => changeStatus(row.id, event.target.value as AppointmentStatus)}>
          {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
        </select>
        {saving === row.id && <span style={{ fontSize: 12, color: 'var(--muted)' }}>Saving…</span>}
      </div>}
    </article>)}
  </div>;
}
