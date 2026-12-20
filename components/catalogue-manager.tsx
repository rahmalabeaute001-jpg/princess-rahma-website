'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { makeSlug } from '@/lib/format';

// Arabic and French text is stored beside the English in a "translations" column: {"ar": {"name": "…"}, "fr": {…}}
type Tr = Record<string, Record<string, string>>;
const textField = (kind: 'service' | 'product') => (kind === 'service' ? 'short_description' : 'description');
function mergeTranslations(existing: Tr, edits: Tr): Tr {
  const out: Tr = { ...existing };
  for (const lang of Object.keys(edits)) {
    const merged: Record<string, string> = { ...(existing[lang] ?? {}) };
    for (const [key, value] of Object.entries(edits[lang])) { if (value.trim()) merged[key] = value.trim(); else delete merged[key]; }
    if (Object.keys(merged).length) out[lang] = merged; else delete out[lang];
  }
  return out;
}

type Category = { id: string; name: string };
type Service = { id: string; name: string; slug: string; short_description: string | null; description: string | null; duration_minutes: number; price_dzd: number; image_url: string | null; category_id: string | null; is_active: boolean; translations: Tr | null };
type Product = { id: string; name: string; slug: string; sku: string | null; brand: string | null; description: string | null; price_dzd: number; compare_at_price_dzd: number | null; stock_quantity: number; image_url: string | null; category_id: string | null; is_featured: boolean; is_active: boolean; translations: Tr | null };
type Props = { services: Service[]; products: Product[]; serviceCategories: Category[]; productCategories: Category[] };
type Kind = 'service' | 'product';

const fieldStyle: React.CSSProperties = { width: '100%', padding: '11px 12px', border: '1px solid var(--line)', borderRadius: 8, background: 'var(--surface)', color: 'var(--ink)', marginTop: 6 };
const buttonStyle: React.CSSProperties = { padding: '9px 14px', borderRadius: 8, border: '1px solid var(--line)', cursor: 'pointer', background: 'var(--surface)', color: 'var(--ink)' };

export function CatalogueManager({ services: initialServices, products: initialProducts, serviceCategories, productCategories }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [services, setServices] = useState(initialServices);
  const [products, setProducts] = useState(initialProducts);
  const [kind, setKind] = useState<Kind>('service');
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const blank = { name: '', category_id: '', description: '', short_description: '', duration_minutes: '60', price_dzd: '', compare_at_price_dzd: '', stock_quantity: '0', sku: '', brand: '', image_url: '', is_featured: false, name_ar: '', text_ar: '', name_fr: '', text_fr: '' };
  const [form, setForm] = useState(blank);
  const rows = kind === 'service' ? services : products;
  const categories = kind === 'service' ? serviceCategories : productCategories;

  function startNew(next: Kind) { setKind(next); setEditing(null); setForm(blank); setMessage(''); setError(''); }
  function startEdit(item: Service | Product) {
    setEditing(item.id); setMessage(''); setError('');
    setForm({ name_ar: item.translations?.ar?.name ?? '', text_ar: item.translations?.ar?.[textField('short_description' in item ? 'service' : 'product')] ?? '', name_fr: item.translations?.fr?.name ?? '', text_fr: item.translations?.fr?.[textField('short_description' in item ? 'service' : 'product')] ?? '', name: item.name, category_id: item.category_id || '', description: item.description || '', short_description: 'short_description' in item ? item.short_description || '' : '', duration_minutes: 'duration_minutes' in item ? String(item.duration_minutes) : '60', price_dzd: String(item.price_dzd), compare_at_price_dzd: 'compare_at_price_dzd' in item && item.compare_at_price_dzd != null ? String(item.compare_at_price_dzd) : '', stock_quantity: 'stock_quantity' in item ? String(item.stock_quantity) : '0', sku: 'sku' in item ? item.sku || '' : '', brand: 'brand' in item ? item.brand || '' : '', image_url: item.image_url || '', is_featured: 'is_featured' in item ? item.is_featured : false });
  }
  function setField(field: keyof typeof blank, value: string | boolean) { setForm(current => ({ ...current, [field]: value })); }

  async function uploadImage(file: File | undefined) {
    if (!file) return;
    setError(''); setMessage('');
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) { setError('Choose a JPG, PNG or WebP image.'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('Image must be 5 MB or smaller.'); return; }
    setUploading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setError('Please sign in again before uploading.'); setUploading(false); return; }
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `catalogue/${user.id}/${kind}-${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from('beauty-media').upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) setError(uploadError.message);
    else { const { data } = supabase.storage.from('beauty-media').getPublicUrl(path); setField('image_url', data.publicUrl); setMessage('Image uploaded. Save the catalogue item to apply it.'); }
    setUploading(false);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setMessage('');
    const price = Number(form.price_dzd);
    const duration = Number(form.duration_minutes);
    const stock = Number(form.stock_quantity);
    if (!form.name.trim() || !Number.isFinite(price) || price < 0) { setError('Enter a name and a valid non-negative price.'); return; }
    if (form.image_url && !/^https:\/\//i.test(form.image_url)) { setError('Image URL must start with https://'); return; }
    if (kind === 'service' && (!Number.isInteger(duration) || duration < 5 || duration > 600)) { setError('Duration must be between 5 and 600 minutes.'); return; }
    if (kind === 'product' && (!Number.isInteger(stock) || stock < 0)) { setError('Stock must be a whole number of zero or more.'); return; }
    if (kind === 'product' && form.compare_at_price_dzd && Number(form.compare_at_price_dzd) < price) { setError('The previous price must be equal to or higher than the current price.'); return; }
    setBusy(true);
    const common = { name: form.name.trim(), ...(editing ? {} : { slug: makeSlug(form.name) }), category_id: form.category_id || null, description: form.description.trim() || null, image_url: form.image_url.trim() || null, price_dzd: price };
    const payload: Record<string, unknown> = kind === 'service' ? { ...common, short_description: form.short_description.trim() || null, duration_minutes: duration } : { ...common, sku: form.sku.trim() || null, brand: form.brand.trim() || null, stock_quantity: stock, compare_at_price_dzd: form.compare_at_price_dzd ? Number(form.compare_at_price_dzd) : null, is_featured: form.is_featured };
    const table = kind === 'service' ? 'services' : 'products';
    const existing = ((rows as { id: string; translations: Tr | null }[]).find(r => r.id === editing)?.translations ?? {}) as Tr;
    payload.translations = mergeTranslations(existing, { ar: { name: form.name_ar, [textField(kind)]: form.text_ar }, fr: { name: form.name_fr, [textField(kind)]: form.text_fr } });
    const result = editing ? await supabase.from(table).update(payload).eq('id', editing) : await supabase.from(table).insert(payload);
    if (result.error) { setError(result.error.message); setBusy(false); return; }
    const refreshed = await supabase.from(table).select('*').order('created_at', { ascending: false });
    if (refreshed.error) setError(`Saved, but the list could not refresh: ${refreshed.error.message}`);
    else if (kind === 'service') setServices(refreshed.data as Service[]);
    else setProducts(refreshed.data as Product[]);
    await fetch('/api/revalidate', { method: 'POST' });
    setEditing(null); setForm(blank); setMessage(`${kind === 'service' ? 'Service' : 'Product'} saved. The public pages now show it.`); setBusy(false);
  }

  async function toggle(item: Service | Product) {
    setError(''); setMessage(''); setBusy(true);
    const table = kind === 'service' ? 'services' : 'products';
    const result = await supabase.from(table).update({ is_active: !item.is_active }).eq('id', item.id);
    if (result.error) setError(result.error.message);
    else {
      if (kind === 'service') setServices(current => current.map(row => row.id === item.id ? { ...row, is_active: !row.is_active } : row));
      else setProducts(current => current.map(row => row.id === item.id ? { ...row, is_active: !row.is_active } : row));
      await fetch('/api/revalidate', { method: 'POST' });
      setMessage(`${item.name} is now ${item.is_active ? 'hidden from' : 'visible in'} the public catalogue.`);
    }
    setBusy(false);
  }

  return <div style={{ marginTop: 44 }}>
    <div className="eyebrow">Owner and manager tools</div><h2 className="serif" style={{ fontSize: 34, marginTop: 8 }}>Catalogue management</h2>
    <p style={{ color: 'var(--muted)', marginTop: 4 }}>Add and update the salon’s services and beauty products. Changes are saved directly to the dedicated Supabase database.</p>
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '20px 0' }}>
      <button type="button" style={{ ...buttonStyle, background: kind === 'service' ? 'var(--rose)' : 'var(--surface)', color: kind === 'service' ? 'white' : 'var(--ink)' }} onClick={() => startNew('service')}>Services ({services.length})</button>
      <button type="button" style={{ ...buttonStyle, background: kind === 'product' ? 'var(--rose)' : 'var(--surface)', color: kind === 'product' ? 'white' : 'var(--ink)' }} onClick={() => startNew('product')}>Products ({products.length})</button>
      <button type="button" style={{ ...buttonStyle, marginLeft: 'auto' }} onClick={() => { setEditing(null); setForm(blank); setMessage(''); setError(''); }}>+ Add {kind}</button>
    </div>
    {(message || error) && <div className="notice" role="status" style={{ marginBottom: 16 }}>{error || message}</div>}
    <form onSubmit={save} className="card" style={{ padding: 20, marginBottom: 22 }}>
      <h3 style={{ fontWeight: 600, marginBottom: 14 }}>{editing ? 'Edit' : 'Add'} {kind}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
        <label>Name *<input required maxLength={120} value={form.name} onChange={e => setField('name', e.target.value)} style={fieldStyle} /></label>
        <label>Category<select value={form.category_id} onChange={e => setField('category_id', e.target.value)} style={fieldStyle}><option value="">Uncategorised</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label>Price (DZD) *<input required type="number" min="0" step="0.01" value={form.price_dzd} onChange={e => setField('price_dzd', e.target.value)} style={fieldStyle} /></label>
        <label>Image URL (HTTPS)<input type="url" placeholder="https://…" value={form.image_url} onChange={e => setField('image_url', e.target.value)} style={fieldStyle} /></label>
        <label>Or upload image (JPG, PNG or WebP; max 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={e => { void uploadImage(e.target.files?.[0]); e.currentTarget.value = ''; }} style={fieldStyle} />{uploading && <small>Uploading image…</small>}</label>
        {kind === 'service' ? <>
          <label>Duration (minutes)<input type="number" min="5" max="600" step="1" value={form.duration_minutes} onChange={e => setField('duration_minutes', e.target.value)} style={fieldStyle} /></label>
          <label>Short description<input maxLength={220} value={form.short_description} onChange={e => setField('short_description', e.target.value)} style={fieldStyle} /></label>
        </> : <>
          <label>Stock quantity<input type="number" min="0" step="1" value={form.stock_quantity} onChange={e => setField('stock_quantity', e.target.value)} style={fieldStyle} /></label>
          <label>Previous price (optional)<input type="number" min="0" step="0.01" value={form.compare_at_price_dzd} onChange={e => setField('compare_at_price_dzd', e.target.value)} style={fieldStyle} /></label>
          <label>Brand<input maxLength={100} value={form.brand} onChange={e => setField('brand', e.target.value)} style={fieldStyle} /></label>
          <label>SKU<input maxLength={80} value={form.sku} onChange={e => setField('sku', e.target.value)} style={fieldStyle} /></label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}><input type="checkbox" checked={form.is_featured} onChange={e => setField('is_featured', e.target.checked)} /> Feature this product</label>
        </>}
        <fieldset style={{ gridColumn: '1/-1', border: '1px solid var(--line)', borderRadius: 12, padding: 14, margin: 0 }}>
          <legend style={{ padding: '0 8px', fontWeight: 600 }}>Arabic and French (optional)</legend>
          <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--muted)' }}>Shown to customers who use the site in Arabic or French. If left empty, the English text is shown.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 14 }}>
            <label>Name in Arabic<input dir="rtl" lang="ar" maxLength={120} value={form.name_ar} onChange={e => setField('name_ar', e.target.value)} style={fieldStyle} /></label>
            <label>{kind === 'service' ? 'Short description' : 'Description'} in Arabic<input dir="rtl" lang="ar" maxLength={kind === 'service' ? 220 : 3000} value={form.text_ar} onChange={e => setField('text_ar', e.target.value)} style={fieldStyle} /></label>
            <label>Name in French<input lang="fr" maxLength={120} value={form.name_fr} onChange={e => setField('name_fr', e.target.value)} style={fieldStyle} /></label>
            <label>{kind === 'service' ? 'Short description' : 'Description'} in French<input lang="fr" maxLength={kind === 'service' ? 220 : 3000} value={form.text_fr} onChange={e => setField('text_fr', e.target.value)} style={fieldStyle} /></label>
          </div>
        </fieldset>
        <label style={{ gridColumn: '1/-1' }}>Description<textarea rows={3} maxLength={3000} value={form.description} onChange={e => setField('description', e.target.value)} style={fieldStyle} /></label>
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 16 }}><button disabled={busy} type="submit" style={{ ...buttonStyle, background: 'var(--rose)', color: 'white', opacity: busy ? .6 : 1 }}>{busy ? 'Saving…' : 'Save changes'}</button><button type="button" style={buttonStyle} onClick={() => { setEditing(null); setForm(blank); }}>Clear</button></div>
    </form>
    <div style={{ display: 'grid', gap: 10 }}>
      {rows.length === 0 && <p className="notice">No {kind}s have been added yet. Use the form above to create the first one.</p>}
      {rows.map(item => <div key={item.id} className="card" style={{ padding: 15, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0, flex: '1 1 220px' }}><strong>{item.name}</strong><div style={{ color: 'var(--muted)', fontSize: 13 }}>{Number(item.price_dzd).toLocaleString('en-DZ')} DZD {kind === 'service' ? `· ${(item as Service).duration_minutes} min` : `· Stock: ${(item as Product).stock_quantity}`}</div><div style={{ fontSize: 12, color: item.is_active ? 'var(--rose)' : 'var(--muted)' }}>{item.is_active ? 'Visible in catalogue' : 'Hidden / inactive'}</div></div>
        <div style={{ display: 'flex', gap: 8 }}><button type="button" style={buttonStyle} onClick={() => startEdit(item)}>Edit</button><button type="button" disabled={busy} style={buttonStyle} onClick={() => toggle(item)}>{item.is_active ? 'Deactivate' : 'Activate'}</button></div>
      </div>)}
    </div>
    <p style={{ color: 'var(--muted)', fontSize: 12, marginTop: 14 }}>Only owner/manager accounts can write these records. Supabase row-level security remains the final permission check.</p>
  </div>;
}
