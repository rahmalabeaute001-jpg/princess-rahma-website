'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { dateTime } from '@/lib/format';

type Status = 'new' | 'in_progress' | 'resolved' | 'spam';
export type ContactMessage = { id: string; sender_name: string; sender_email: string | null; sender_phone: string | null; subject: string | null; message: string; status: Status; created_at: string };
const labels: Record<Status, string> = { new: 'New', in_progress: 'In progress', resolved: 'Resolved', spam: 'Spam' };

// Customer messages sent from the Contact page (table contact_messages). Salon staff can read and update them.
export function MessageManager({ messages }: { messages: ContactMessage[] }) {
  const [rows, setRows] = useState(messages);
  const [note, setNote] = useState('');
  async function setStatus(id: string, status: Status) {
    const { error } = await createClient().from('contact_messages').update({ status }).eq('id', id);
    if (error) setNote(`Could not update the message: ${error.message}`);
    else { setRows(r => r.map(m => m.id === id ? { ...m, status } : m)); setNote(''); }
  }
  if (!rows.length) return <div className="notice">No customer messages yet. Messages sent from the Contact page appear here.</div>;
  return <div style={{ display: 'grid', gap: 12 }}>
    {note && <p role="status" className="status error">{note}</p>}
    {rows.map(m => <article key={m.id} className="card" style={{ padding: 18, display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}><strong>{m.subject || 'Message'}</strong><span className="hint" style={{ margin: 0 }}>{dateTime(m.created_at)}</span></div>
      <div style={{ fontSize: 14 }}>{m.sender_name}{m.sender_phone ? ` · ${m.sender_phone}` : ''}{m.sender_email ? ` · ${m.sender_email}` : ''}</div>
      <p style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: 14.5 }}>{m.message}</p>
      <div><label className="sr-only" htmlFor={`m-${m.id}`}>Status</label><select id={`m-${m.id}`} className="field" style={{ width: 'auto', minHeight: 40, padding: '6px 12px' }} value={m.status} onChange={e => setStatus(m.id, e.target.value as Status)}>{(Object.keys(labels) as Status[]).map(s => <option key={s} value={s}>{labels[s]}</option>)}</select></div>
    </article>)}
  </div>;
}
