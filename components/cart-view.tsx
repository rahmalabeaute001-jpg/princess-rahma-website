'use client';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { Arch } from '@/components/art';
import { useCart } from '@/components/cart-provider';
import { useI18n } from '@/components/i18n-provider';
import { fmt } from '@/lib/i18n';
import { money } from '@/lib/i18n/config';
import { MAX_QTY } from '@/lib/cart';
import { deliveryFeeFor } from '@/lib/shop';
import { useCartProducts, useShopSettings } from '@/lib/use-cart-data';

export function CartView() {
  const { t, locale, path } = useI18n();
  const { lines, setQty, remove } = useCart();
  const shop = useShopSettings();
  const { products, loading, failed } = useCartProducts(lines.map(l => l.id), locale);
  if (!lines.length) return <div className="empty"><ShoppingBag size={34} aria-hidden="true" /><p>{t.cart.empty}</p><Link className="btn" href={path('/shop')}>{t.cart.browse}</Link></div>;
  if (loading) return <div className="card form-card" aria-busy="true">{t.cart.loading}</div>;
  if (failed) return <div className="notice">{t.cart.failed}</div>;

  const rows = lines.map(l => ({ line: l, p: products.get(l.id) }));
  const bad = rows.some(({ line, p }) => !p || !p.active || p.stock < 1 || line.qty > p.stock);
  const subtotal = rows.reduce((n, { line, p }) => n + (p && p.active ? p.price * Math.min(line.qty, p.stock) : 0), 0);
  return <div className="checkout-grid">
    <div style={{ display: 'grid', gap: 14 }}>
      {rows.map(({ line, p }) => {
        if (!p || !p.active || p.stock < 1) return <div className="card line" key={line.id} role="alert"><div className="thumb" /><div><p style={{ margin: 0 }}>{p ? fmt(t.cart.unavailable, { name: p.name }) : t.cart.unavailable.replace('{name}', '')}</p></div><div className="end"><button className="linkbtn" onClick={() => remove(line.id)}>{t.cart.remove}</button></div></div>;
        const over = line.qty > p.stock;
        return <article className="card line" key={line.id}>
          <div className="thumb"><Arch src={p.image_url} alt={p.name} seed={p.name} /></div>
          <div><h2>{p.name}</h2><div className="sub">{money(p.price, locale)}{p.compare && p.compare > p.price ? <span className="old-price">{money(p.compare, locale)}</span> : null}</div>
            {over && <p className="status error" role="alert" style={{ margin: '6px 0 0', fontSize: 13 }}>{fmt(t.cart.limited, { n: p.stock, name: p.name })} <button className="linkbtn" onClick={() => setQty(line.id, p.stock)}>OK</button></p>}
            <button className="linkbtn" onClick={() => remove(line.id)}>{t.cart.remove}</button></div>
          <div className="end"><div className="stepper" role="group" aria-label={`${t.cart.qty}: ${p.name}`}>
            <button type="button" aria-label="−" disabled={line.qty <= 1} onClick={() => setQty(line.id, line.qty - 1)}>−</button><output aria-live="polite">{line.qty}</output>
            <button type="button" aria-label="+" disabled={line.qty >= Math.min(MAX_QTY, p.stock)} onClick={() => setQty(line.id, line.qty + 1)}>+</button></div>
            <div className="price" style={{ marginTop: 8, textAlign: 'end' }}>{money(p.price * Math.min(line.qty, p.stock), locale)}</div></div>
        </article>;
      })}
      <Link className="link" href={path('/shop')}>{t.cart.continueShopping}</Link>
    </div>
    <aside className="card summary" aria-label={t.checkout.summary}>
      <div className="row"><span>{t.cart.subtotal}</span><strong>{money(subtotal, locale)}</strong></div>
      <p className="hint" style={{ margin: 0 }}>{shop.delivery_enabled ? (shop.free_delivery_over_dzd > 0 ? fmt(t.cart.deliveryNote, { fee: money(deliveryFeeFor(0, shop), locale), free: money(shop.free_delivery_over_dzd, locale) }) : fmt(t.cart.deliveryNote, { fee: money(shop.delivery_fee_dzd, locale), free: '' })) : ''}</p>
      <p className="hint" style={{ margin: 0 }}>{t.cart.priceNote}</p>
      {bad ? <button className="btn" disabled>{t.cart.checkout}</button> : <Link className="btn" href={path('/checkout')}>{t.cart.checkout}</Link>}
    </aside>
  </div>;
}
