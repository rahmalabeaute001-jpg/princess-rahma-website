import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/public';
import { createAdminClient } from '@/lib/server/admin';
import { chargilyConfigured, createCheckout } from '@/lib/server/chargily';
import { isLocale, localePath } from '@/lib/i18n/config';
import { siteUrl } from '@/lib/site';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Starts (or restarts) the card payment of one of the signed-in customer's own orders and returns the provider's payment page.
export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !chargilyConfigured()) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  let body: { order_id?: string; locale?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'invalid_request' }, { status: 400 }); }
  if (!body.order_id || !UUID.test(body.order_id)) return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  const locale = isLocale(body.locale) ? body.locale : 'en';

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'sign_in_required' }, { status: 401 });
  // Row-level security means this only finds orders that belong to the signed-in customer.
  const { data: order } = await supabase.from('orders').select('id,order_number,total_dzd,status,payment_status,payment_method').eq('id', body.order_id).maybeSingle();
  if (!order) return NextResponse.json({ error: 'order_not_found' }, { status: 404 });
  if (order.payment_method !== 'card_online' || order.status !== 'pending' || !['pending', 'failed'].includes(order.payment_status)) return NextResponse.json({ error: 'not_payable' }, { status: 409 });

  try {
    const base = siteUrl(), back = `${base}${localePath(locale, `/account/orders/${order.id}`)}`;
    const checkout = await createCheckout({ amount: Number(order.total_dzd), orderId: order.id, orderNumber: order.order_number, locale, successUrl: `${back}?payment=success`, failureUrl: `${back}?payment=failed`, webhookUrl: `${base}/api/webhooks/chargily` });
    await createAdminClient().rpc('attach_payment_reference', { p_order: order.id, p_provider: 'chargily', p_reference: checkout.id });
    return NextResponse.json({ url: checkout.url }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'provider_error' }, { status: 502 });
  }
}
