import Link from 'next/link';
import { Arch } from '@/components/art';
import { AddToCart } from '@/components/add-to-cart';
import { fmt, getDictionary } from '@/lib/i18n';
import { localePath, money, type Locale } from '@/lib/i18n/config';
import type { Product } from '@/lib/data';

export function ProductCard({ product, locale, level = 3, canOrder = false }: { product: Product; locale: Locale; level?: 2 | 3; canOrder?: boolean }) {
  const t = getDictionary(locale);
  const Heading = level === 2 ? 'h2' : 'h3';
  const out = product.stock_quantity <= 0, low = !out && product.stock_quantity <= 5;
  return <article className="card product">
    <Arch src={product.image_url} alt={product.name} seed={product.category || product.name} />
    {product.category && <span className="tag" style={{ margin: '12px 4px 0' }}>{product.category}</span>}
    <Heading>{product.name}</Heading>
    <p>{product.brand ? `${product.brand}. ` : ''}{product.description || t.common.defaultProductText}</p>
    <div className="meta">
      <div><span className="price">{money(product.price_dzd, locale)}</span>{product.compare_at_price_dzd && product.compare_at_price_dzd > product.price_dzd && <span className="old-price">{money(product.compare_at_price_dzd, locale)}</span>}
        <div style={{ marginTop: 4 }}>{out ? <span className="tag out">{t.common.outOfStock}</span> : low ? <span className="tag warn">{fmt(t.common.onlyLeft, { n: product.stock_quantity })}</span> : <span className="tag">{t.common.inStock}</span>}</div></div>
      <div className="actions">{canOrder && !out && <AddToCart productId={product.id} />}<Link className="btn btn-light btn-small" href={`${localePath(locale, '/contact')}?about=${encodeURIComponent(product.name)}`}>{t.common.askUs}</Link></div>
    </div>
  </article>;
}
