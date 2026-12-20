import { NextResponse } from 'next/server';
import { chargilyConfigured } from '@/lib/server/chargily';

// Tells the checkout whether card payment is set up on the server. It reveals nothing else.
export async function GET() {
  return NextResponse.json({ card: chargilyConfigured() }, { headers: { 'Cache-Control': 'no-store' } });
}
