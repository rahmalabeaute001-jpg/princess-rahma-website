// The shopping cart lives in the visitor's own browser (localStorage). It only remembers product ids and quantities;
// prices and stock are always read fresh from the database, and the server re-checks everything when the order is placed.
export type CartLine = { id: string; qty: number };
export const CART_KEY = 'pr_cart_v1';
export const CART_EVENT = 'pr-cart';
export const MAX_QTY = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseCart(raw: string | null): CartLine[] {
  try {
    const data = JSON.parse(raw ?? '[]');
    if (!Array.isArray(data)) return [];
    const seen = new Set<string>();
    return data.flatMap((x: unknown) => {
      const line = x as Partial<CartLine>;
      if (!line || typeof line.id !== 'string' || !UUID.test(line.id) || seen.has(line.id)) return [];
      seen.add(line.id);
      const qty = Math.min(MAX_QTY, Math.max(1, Math.floor(Number(line.qty) || 1)));
      return [{ id: line.id, qty }];
    }).slice(0, 30);
  } catch { return []; }
}
export function writeCart(lines: CartLine[]) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(lines)); } catch { /* private mode: the cart then lasts only for this page visit */ }
  window.dispatchEvent(new Event(CART_EVENT));
}
export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0);
