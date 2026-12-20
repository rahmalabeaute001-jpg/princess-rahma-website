'use client';
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { CART_EVENT, CART_KEY, MAX_QTY, cartCount, parseCart, writeCart, type CartLine } from '@/lib/cart';

type Value = { lines: CartLine[]; count: number; add: (id: string, qty?: number) => void; setQty: (id: string, qty: number) => void; remove: (id: string) => void; clear: () => void };
const Ctx = createContext<Value | null>(null);
const subscribe = (cb: () => void) => { window.addEventListener(CART_EVENT, cb); window.addEventListener('storage', cb); return () => { window.removeEventListener(CART_EVENT, cb); window.removeEventListener('storage', cb); }; };
const snapshot = () => { try { return localStorage.getItem(CART_KEY) ?? '[]'; } catch { return '[]'; } };

// Keeps the cart in sync across every page and every open tab.
export function CartProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => '[]');
  const lines = useMemo(() => parseCart(raw), [raw]);
  const add = useCallback((id: string, qty = 1) => {
    const cur = parseCart(snapshot()), hit = cur.find(l => l.id === id);
    writeCart(hit ? cur.map(l => (l.id === id ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l)) : [...cur, { id, qty: Math.min(MAX_QTY, qty) }]);
  }, []);
  const setQty = useCallback((id: string, qty: number) => writeCart(parseCart(snapshot()).map(l => (l.id === id ? { ...l, qty: Math.min(MAX_QTY, Math.max(1, qty)) } : l))), []);
  const remove = useCallback((id: string) => writeCart(parseCart(snapshot()).filter(l => l.id !== id)), []);
  const clear = useCallback(() => writeCart([]), []);
  return <Ctx.Provider value={{ lines, count: cartCount(lines), add, setQty, remove, clear }}>{children}</Ctx.Provider>;
}
export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCart must be used inside CartProvider');
  return v;
}
