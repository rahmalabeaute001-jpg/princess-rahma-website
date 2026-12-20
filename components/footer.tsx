import Link from 'next/link';
import { Clock, Instagram, Facebook, Mail, MapPin, Phone } from 'lucide-react';
import { getSalon } from '@/lib/data';
import { InstallButton } from '@/components/pwa';
import { getDictionary } from '@/lib/i18n';
import { localePath, type Locale } from '@/lib/i18n/config';

const digits = (v: string) => v.replace(/[^\d+]/g, '');
export async function Footer({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const s = await getSalon(locale, { name: t.brand.name, tagline: t.brand.tagline });
  const hasContact = s.address || s.phone || s.email || s.hours;
  const p = (path: string) => localePath(locale, path);
  const row = { display: 'flex', gap: 8 } as const;
  return <footer className="site-footer"><div className="container">
    <div className="footer-grid">
      <div><div className="footer-brand">{s.name}</div><p style={{ maxWidth: 340, marginTop: 10 }}>{s.tagline}</p><div style={{ marginTop: 16 }}><InstallButton /></div></div>
      <div><h2>{t.footer.explore}</h2><ul><li><Link href={p('/services')}>{t.footer.ourServices}</Link></li><li><Link href={p('/shop')}>{t.footer.shop}</Link></li><li><Link href={p('/book')}>{t.footer.book}</Link></li><li><Link href={p('/account/appointments')}>{t.footer.mine}</Link></li><li><Link href={p('/account/orders')}>{t.orders.title}</Link></li></ul></div>
      <div><h2>{t.footer.salon}</h2><ul><li><Link href={`${p('/')}#story`}>{t.footer.story}</Link></li><li><Link href={p('/contact')}>{t.footer.contact}</Link></li><li><Link href={p('/login')}>{t.footer.signIn}</Link></li></ul></div>
      <div><h2>{t.footer.visit}</h2>
        {hasContact ? <ul>
          {s.address && <li style={row}><MapPin size={16} aria-hidden="true" style={{ flex: 'none', marginTop: 3 }} />{s.address}</li>}
          {s.phone && <li style={row}><Phone size={16} aria-hidden="true" style={{ flex: 'none', marginTop: 3 }} /><a href={`tel:${digits(s.phone)}`} dir="ltr">{s.phone}</a></li>}
          {s.email && <li style={row}><Mail size={16} aria-hidden="true" style={{ flex: 'none', marginTop: 3 }} /><a href={`mailto:${s.email}`} dir="ltr">{s.email}</a></li>}
          {s.hours && <li style={row}><Clock size={16} aria-hidden="true" style={{ flex: 'none', marginTop: 3 }} />{s.hours}</li>}
        </ul> : <p>{t.footer.fallbackVisit}</p>}
        {(s.instagram || s.facebook || s.tiktok) && <p style={{ display: 'flex', gap: 14, marginTop: 14 }}>
          {s.instagram && <a href={s.instagram} aria-label="Instagram" rel="noopener noreferrer" target="_blank"><Instagram size={20} /></a>}
          {s.facebook && <a href={s.facebook} aria-label="Facebook" rel="noopener noreferrer" target="_blank"><Facebook size={20} /></a>}
          {s.tiktok && <a href={s.tiktok} rel="noopener noreferrer" target="_blank">TikTok</a>}
        </p>}
      </div>
    </div>
    <div className="legal"><span>© {new Date().getFullYear()} {s.name}. {t.footer.rights}</span><span>{t.footer.requests}</span></div>
  </div></footer>;
}
