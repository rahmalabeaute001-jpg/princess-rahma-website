'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/cart-provider';
import { useI18n } from '@/components/i18n-provider';

export function AddToCart({ productId, disabled }: { productId: string; disabled?: boolean }) {
  const { add } = useCart();
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return <>
    <button type="button" className="btn btn-small" disabled={disabled} onClick={() => { add(productId, 1); setDone(true); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setDone(false), 1800); }}>
      {done ? <Check size={15} aria-hidden="true" /> : <ShoppingBag size={15} aria-hidden="true" />}{done ? t.shop.added : t.shop.addToCart}
    </button>
    <span className="sr-only" role="status" aria-live="polite">{done ? t.shop.added : ''}</span>
  </>;
}
