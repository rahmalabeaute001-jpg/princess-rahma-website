import { createHmac, timingSafeEqual } from 'node:crypto';
import { adminConfigured } from '@/lib/server/admin';

// Chargily Pay v2 (cards EDAHABIA and CIB). The secret key stays on the server.
export const chargilyConfigured = () => Boolean(process.env.CHARGILY_SECRET_KEY) && adminConfigured();
const apiBase = () => (process.env.CHARGILY_API_URL || (process.env.CHARGILY_MODE === 'live' ? 'https://pay.chargily.net/api/v2' : 'https://pay.chargily.net/test/api/v2')).replace(/\/+$/, '');

export async function createCheckout(input: { amount: number; orderId: string; orderNumber: string; locale: string; successUrl: string; failureUrl: string; webhookUrl: string }) {
  const res = await fetch(`${apiBase()}/checkouts`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.CHARGILY_SECRET_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: Math.round(input.amount), currency: 'dzd', success_url: input.successUrl, failure_url: input.failureUrl, webhook_endpoint: input.webhookUrl,
      description: `Princess Rahma order ${input.orderNumber}`, locale: ['ar', 'fr', 'en'].includes(input.locale) ? input.locale : 'en',
      metadata: { order_id: input.orderId, order_number: input.orderNumber }
    })
  });
  if (!res.ok) throw new Error(`payment provider answered ${res.status}`);
  const data = (await res.json()) as { id?: string; checkout_url?: string };
  if (!data.checkout_url || !data.id) throw new Error('payment provider gave no checkout address');
  return { id: data.id, url: data.checkout_url };
}

// The provider signs every notification with the secret key. Anything with a wrong or missing signature is ignored.
export function verifySignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.CHARGILY_SECRET_KEY;
  if (!secret || !signature) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected), b = Buffer.from(signature.trim().toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}
