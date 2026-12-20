import { createPublicClient, isSupabaseConfigured } from '@/lib/supabase/public';
import { realValue } from '@/lib/format';
import { pick, type Translations } from '@/lib/i18n';
import type { Locale } from '@/lib/i18n/config';

// Every public page reads through these functions. The rule is the same everywhere:
//  - Supabase not connected yet  -> clearly labelled sample content (so the site is never blank)
//  - Supabase connected          -> only what is really in the database, even when that is nothing
// Text comes back already in the visitor's language: the "translations" column of each row is used when it has
// that language, and the English text is the fallback, so nothing disappears while a translation is missing.
export type Service = { id: string; name: string; slug: string; short_description: string | null; description: string | null; duration_minutes: number; price_dzd: number; image_url: string | null; category: string | null };
export type Product = { id: string; name: string; slug: string; brand: string | null; description: string | null; price_dzd: number; compare_at_price_dzd: number | null; stock_quantity: number; image_url: string | null; is_featured: boolean; category: string | null };
export type Staff = { id: string; display_name: string; job_title: string | null; bio: string | null; photo_url: string | null };
export type Promotion = { id: string; title: string; description: string | null; code: string | null; discount_percent: number | null; ends_at: string | null };
export type SalonInfo = { name: string; tagline: string; address: string; phone: string; whatsapp: string; email: string; hours: string; instagram: string; facebook: string; tiktok: string };
export type Loaded<T> = { configured: boolean; failed: boolean; items: T[] };

type T = Translations;
const tr = (ar: Record<string, string>, fr: Record<string, string>): T => ({ ar, fr });
const cats: Record<string, T> = {
  Skincare: tr({ name: 'العناية بالبشرة' }, { name: 'Soins de la peau' }),
  'Haircare & Styling': tr({ name: 'العناية بالشعر والتصفيف' }, { name: 'Soins capillaires & coiffure' }),
  Makeup: tr({ name: 'المكياج' }, { name: 'Maquillage' }),
  Nails: tr({ name: 'الأظافر' }, { name: 'Ongles' }),
  'Arabian Beauty Rituals': tr({ name: 'طقوس الجمال العربية' }, { name: 'Rituels de beauté orientaux' }),
  'Bridal Packages': tr({ name: 'باقات العروس' }, { name: 'Forfaits mariée' }),
  Haircare: tr({ name: 'العناية بالشعر' }, { name: 'Soins capillaires' }),
  'Beauty sets': tr({ name: 'مجموعات الجمال' }, { name: 'Coffrets beauté' })
};
type SampleService = [string, string, string, number, number, string, T];
const sampleServiceRows: SampleService[] = [
  ['Radiance Facial', 'radiance-facial', 'A personalised facial focused on cleansing, hydration and a healthy-looking glow.', 60, 4000, 'Skincare', tr({ name: 'جلسة النضارة للوجه', short_description: 'جلسة عناية بالوجه تركّز على التنظيف والترطيب.' }, { name: 'Soin éclat du visage', short_description: 'Un soin du visage axé sur le nettoyage et l’hydratation.' })],
  ['Hair Ritual', 'hair-ritual', 'Nourishing care, a gentle wash and professional styling.', 75, 3500, 'Haircare & Styling', tr({ name: 'طقوس العناية بالشعر', short_description: 'عناية مغذية وغسل وتصفيف احترافي.' }, { name: 'Rituel capillaire', short_description: 'Soin nourrissant, shampoing et coiffage professionnel.' })],
  ['Event Makeup', 'event-makeup', 'Polished makeup for celebrations, engagements and special occasions.', 90, 6000, 'Makeup', tr({ name: 'مكياج المناسبات', short_description: 'مكياج أنيق للاحتفالات والخطوبة والمناسبات الخاصة.' }, { name: 'Maquillage de soirée', short_description: 'Un maquillage soigné pour les fêtes, fiançailles et occasions spéciales.' })],
  ['Manicure & Pedicure', 'nail-care', 'Care and finishing for hands, feet and nails.', 60, 2500, 'Nails', tr({ name: 'مانيكير وباديكير', short_description: 'عناية وتشطيب لليدين والقدمين والأظافر.' }, { name: 'Manucure & pédicure', short_description: 'Soin et finition pour les mains, les pieds et les ongles.' })],
  ['Arabian Body Ritual', 'arabian-body-ritual', 'A relaxing body-care experience inspired by traditional rituals.', 90, 5000, 'Arabian Beauty Rituals', tr({ name: 'طقوس الجسم العربية', short_description: 'تجربة عناية بالجسم مريحة مستوحاة من الطقوس التقليدية.' }, { name: 'Rituel corporel oriental', short_description: 'Une expérience de soin du corps relaxante, inspirée des rituels traditionnels.' })],
  ['Bridal Beauty', 'bridal-beauty', 'Coordinated beauty preparation for your special day.', 45, 0, 'Bridal Packages', tr({ name: 'جمال العروس', short_description: 'تحضير جمالي متكامل ليومك الخاص.' }, { name: 'Beauté de la mariée', short_description: 'Une préparation beauté coordonnée pour votre grand jour.' })]
];
const sampleProductRows: [string, string, number, T][] = [
  ['Nourishing Face Oil', 'Skincare', 2800, tr({ name: 'زيت الوجه المغذي' }, { name: 'Huile nourrissante pour le visage' })],
  ['Daily Hydration Cream', 'Skincare', 3200, tr({ name: 'كريم الترطيب اليومي' }, { name: 'Crème hydratante quotidienne' })],
  ['Repair Hair Mask', 'Haircare', 2400, tr({ name: 'قناع الشعر المرمِّم' }, { name: 'Masque capillaire réparateur' })],
  ['Rose Beauty Set', 'Beauty sets', 5500, tr({ name: 'مجموعة الجمال بالورد' }, { name: 'Coffret beauté à la rose' })]
];
const sampleProductNote = tr({ description: 'عنصر تجريبي. تظهر المنتجات الحقيقية بعد ربط الصالون لكتالوجه.' }, { description: 'Article d’exemple. Les vrais produits apparaîtront quand le salon aura connecté son catalogue.' });

const sampleServices = (locale: Locale): Service[] => sampleServiceRows.map(([name, slug, d, m, p, c, t], i) => ({
  id: `sample-${i}`, name: pick(name, t, 'name', locale)!, slug, short_description: pick(d, t, 'short_description', locale), description: pick(d, t, 'short_description', locale),
  duration_minutes: m, price_dzd: p, image_url: null, category: pick(c, cats[c], 'name', locale)
}));
const sampleProducts = (locale: Locale): Product[] => sampleProductRows.map(([name, c, p, t], i) => ({
  id: `sample-p${i}`, name: pick(name, t, 'name', locale)!, slug: `sample-${i}`, brand: null,
  description: pick('Sample item. Real products appear after the salon connects its catalogue.', sampleProductNote, 'description', locale), price_dzd: p,
  compare_at_price_dzd: null, stock_quantity: 5, image_url: null, is_featured: i < 2, category: pick(c, cats[c], 'name', locale)
}));

async function run<R>(sample: R[], query: (db: ReturnType<typeof createPublicClient>) => PromiseLike<{ data: unknown; error: unknown }>, map: (row: never) => R): Promise<Loaded<R>> {
  if (!isSupabaseConfigured()) return { configured: false, failed: false, items: sample };
  try {
    const { data, error } = await query(createPublicClient());
    if (error || !Array.isArray(data)) return { configured: true, failed: true, items: [] };
    return { configured: true, failed: false, items: data.map(row => map(row as never)) };
  } catch { return { configured: true, failed: true, items: [] }; }
}
type CatRow = { name?: string; translations?: T } | null;
const categoryName = (value: unknown, locale: Locale): string | null => {
  const row = (Array.isArray(value) ? value[0] : value) as CatRow;
  return row?.name ? pick(row.name, row.translations, 'name', locale) : null;
};

export const getServices = (locale: Locale) => run<Service>(sampleServices(locale),
  db => db.from('services').select('id,name,slug,short_description,description,duration_minutes,price_dzd,image_url,translations,service_categories(name,translations)').eq('is_active', true).order('display_order').order('name'),
  ((r: Service & { translations: T; service_categories: unknown }) => ({
    ...r, name: pick(r.name, r.translations, 'name', locale)!, short_description: pick(r.short_description, r.translations, 'short_description', locale),
    description: pick(r.description, r.translations, 'description', locale), category: categoryName(r.service_categories, locale), price_dzd: Number(r.price_dzd)
  })) as never);

export const getProducts = (locale: Locale) => run<Product>(sampleProducts(locale),
  db => db.from('products').select('id,name,slug,brand,description,price_dzd,compare_at_price_dzd,stock_quantity,image_url,is_featured,translations,product_categories(name,translations)').eq('is_active', true).order('is_featured', { ascending: false }).order('name'),
  ((r: Product & { translations: T; product_categories: unknown }) => ({
    ...r, name: pick(r.name, r.translations, 'name', locale)!, description: pick(r.description, r.translations, 'description', locale), category: categoryName(r.product_categories, locale),
    price_dzd: Number(r.price_dzd), compare_at_price_dzd: r.compare_at_price_dzd == null ? null : Number(r.compare_at_price_dzd)
  })) as never);

// Team members and promotions only exist once the salon adds them; there is no sample content.
export async function getStaff(locale: Locale): Promise<Staff[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const { data } = await createPublicClient().from('public_staff').select('id,display_name,job_title,bio,photo_url,translations').order('display_name');
    return ((data ?? []) as (Staff & { translations: T })[]).map(r => ({ ...r, job_title: pick(r.job_title, r.translations, 'job_title', locale), bio: pick(r.bio, r.translations, 'bio', locale) }));
  } catch { return []; }
}
export async function getPromotion(locale: Locale): Promise<Promotion | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data } = await createPublicClient().from('promotions').select('id,title,description,code,discount_percent,ends_at,translations').order('starts_at', { ascending: false, nullsFirst: false }).limit(1);
    const r = data?.[0] as (Promotion & { translations: T }) | undefined;
    return r ? { ...r, title: pick(r.title, r.translations, 'title', locale)!, description: pick(r.description, r.translations, 'description', locale) } : null;
  } catch { return null; }
}

// Salon details: the English values are stored in the settings; Arabic and French versions of the tagline, address and
// opening hours live under a "translations" key inside the same setting and are used when present.
export async function getSalon(locale: Locale, defaults: { name: string; tagline: string }): Promise<SalonInfo> {
  const empty: SalonInfo = { name: defaults.name, tagline: defaults.tagline, address: '', phone: '', whatsapp: '', email: '', hours: '', instagram: '', facebook: '', tiktok: '' };
  if (!isSupabaseConfigured()) return empty;
  try {
    const { data } = await createPublicClient().from('site_settings').select('key,value').in('key', ['public_business_profile', 'public_contact', 'public_social_links']);
    const by = Object.fromEntries((data ?? []).map(r => [r.key, (r.value ?? {}) as Record<string, unknown>]));
    const p = by.public_business_profile ?? {}, c = by.public_contact ?? {}, s = by.public_social_links ?? {};
    const local = (obj: Record<string, unknown>, field: string) => {
      const v = (obj.translations as Translations)?.[locale]?.[field];
      return locale !== 'en' && typeof v === 'string' && v.trim() ? v.trim() : realValue(obj[field]);
    };
    const dbName = realValue(p.name);
    return {
      name: locale === 'en' ? dbName || defaults.name : local(p, 'name') || (dbName && dbName !== 'Princess Rahma' ? dbName : defaults.name),
      tagline: locale === 'en' ? realValue(p.tagline) || defaults.tagline : local(p, 'tagline') || (realValue(p.tagline) && realValue(p.tagline) !== 'Your Beauty, Your Confidence, Your Royal Experience' ? realValue(p.tagline) : defaults.tagline),
      address: local(c, 'address'), phone: realValue(c.phone), whatsapp: realValue(c.whatsapp), email: realValue(c.email), hours: local(c, 'hours'),
      instagram: realValue(s.instagram), facebook: realValue(s.facebook), tiktok: realValue(s.tiktok)
    };
  } catch { return empty; }
}
