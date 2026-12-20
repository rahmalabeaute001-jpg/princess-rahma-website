'use client';
import { useEffect, useState } from 'react';
import { createClient, hasSupabase } from '@/lib/supabase/client';
import { pick, type Translations } from '@/lib/i18n';
import type { Locale } from '@/lib/i18n/config';
import { parseShop, defaultShop, type ShopSettings } from '@/lib/shop';

export type CartProduct = { id: string; name: string; price: number; compare: number | null; stock: number; image_url: string | null; active: boolean };

// Reads the current name, price and stock of the products in the cart straight from the database.
export function useCartProducts(ids: string[], locale: Locale) {
  const key = ids.join(',');
  const [state, setState] = useState<{ key: string; map: Map<string, CartProduct>; failed: boolean } | null>(null);
  useEffect(() => {
    if (!key || !hasSupabase()) return;
    let live = true;
    createClient().from('products').select('id,name,price_dzd,compare_at_price_dzd,stock_quantity,image_url,is_active,translations').in('id', key.split(',')).then(({ data, error }) => {
      if (!live) return;
      const map = new Map<string, CartProduct>();
      (data ?? []).forEach(r => map.set(r.id, { id: r.id, name: pick(r.name, r.translations as Translations, 'name', locale) ?? r.name, price: Number(r.price_dzd), compare: r.compare_at_price_dzd == null ? null : Number(r.compare_at_price_dzd), stock: Number(r.stock_quantity), image_url: r.image_url, active: r.is_active }));
      setState({ key, map, failed: Boolean(error) });
    });
    return () => { live = false; };
  }, [key, locale]);
  const ready = !key || !hasSupabase() || state?.key === key;
  return { products: state?.map ?? new Map<string, CartProduct>(), loading: !ready, failed: Boolean(ready && state?.failed) };
}

export function useShopSettings() {
  const [shop, setShop] = useState<ShopSettings>(defaultShop);
  useEffect(() => {
    if (!hasSupabase()) return;
    let live = true;
    createClient().from('site_settings').select('value').eq('key', 'public_shop').maybeSingle().then(({ data }) => { if (live && data) setShop(parseShop(data.value)); });
    return () => { live = false; };
  }, []);
  return shop;
}
