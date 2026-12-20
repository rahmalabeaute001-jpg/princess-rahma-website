import { NextResponse } from 'next/server';
import { createAdminClient, adminConfigured } from '@/lib/server/admin';
import { verifySignature } from '@/lib/server/chargily';

export const dynamic = 'force-dynamic';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The payment provider calls this when a card payment succeeds or fails. The signature is checked first; the amount is
// compared with the order's total inside the database, so a payment for the wrong amount can never mark an order as paid.
export async function POST(request: Request) {
  if (!adminConfigured()) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const raw = await request.text();
  if (!verifySignature(raw, request.headers.get('signature'))) return NextResponse.json({ error: 'bad_signature' }, { status: 401 });
  let event: { type?: string; data?: { id?: string; amount?: number | string; status?: string; metadata?: { order_id?: string } } };
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ error: 'invalid_json' }, { status: 400 }); }
  const orderId = event.data?.metadata?.order_id;
  const type = event.type ?? '';
  if (!orderId || !UUID.test(orderId) || !type.startsWith('checkout.')) return NextResponse.json({ ok: true, ignored: true });

  const paid = type === 'checkout.paid';
  const { error } = await createAdminClient().rpc('record_payment_result', { p_order: orderId, p_reference: event.data?.id ?? null, p_paid: paid, p_amount: paid ? Number(event.data?.amount) : 0 });
  if (error) {
    // Orders that no longer exist or were closed are not worth retrying; anything else is reported so the provider tries again.
    if (['order_not_found', 'order_closed', 'amount_mismatch', 'not_a_card_order'].includes(error.message)) return NextResponse.json({ ok: false, reason: error.message });
    return NextResponse.json({ error: 'could_not_record' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
