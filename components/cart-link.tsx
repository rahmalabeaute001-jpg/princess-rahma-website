'use client';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/cart-provider';
import { useI18n } from '@/components/i18n-provider';

export function CartLink() {
  const { count } = useCart();
  const { t, path } = useI18n();
  return <Link href={path('/cart')} className="menu-btn cart-link">
    <ShoppingBag size={17} aria-hidden="true" /><span className="sr-only">{t.nav.cart}</span>{count > 0 && <span className="cart-badge">{count}</span>}
  </Link>;
}
