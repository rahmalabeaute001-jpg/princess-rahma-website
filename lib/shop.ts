// Shop rules shared by the cart, the checkout and the staff screens. The database applies the same rules again when an order is placed.
export type ShopSettings = {
  delivery_enabled: boolean; pickup_enabled: boolean; cash_on_delivery_enabled: boolean; card_online_enabled: boolean;
  delivery_fee_dzd: number; free_delivery_over_dzd: number;
};
export const defaultShop: ShopSettings = { delivery_enabled: true, pickup_enabled: true, cash_on_delivery_enabled: true, card_online_enabled: false, delivery_fee_dzd: 600, free_delivery_over_dzd: 10000 };
export function parseShop(value: unknown): ShopSettings {
  const v = (value ?? {}) as Record<string, unknown>;
  const bool = (k: keyof ShopSettings, d: boolean) => (typeof v[k] === 'boolean' ? (v[k] as boolean) : d);
  const num = (k: keyof ShopSettings, d: number) => (Number.isFinite(Number(v[k])) && v[k] !== null && v[k] !== '' ? Number(v[k]) : d);
  return {
    delivery_enabled: bool('delivery_enabled', true), pickup_enabled: bool('pickup_enabled', true), cash_on_delivery_enabled: bool('cash_on_delivery_enabled', true), card_online_enabled: bool('card_online_enabled', false),
    delivery_fee_dzd: num('delivery_fee_dzd', 600), free_delivery_over_dzd: num('free_delivery_over_dzd', 10000)
  };
}
export const deliveryFeeFor = (subtotal: number, s: ShopSettings) => (s.free_delivery_over_dzd > 0 && subtotal >= s.free_delivery_over_dzd ? 0 : s.delivery_fee_dzd);
