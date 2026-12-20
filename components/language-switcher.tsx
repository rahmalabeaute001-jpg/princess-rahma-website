'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, Globe } from 'lucide-react';
import { localeNames, locales, localePath, stripLocale, type Locale } from '@/lib/i18n/config';
import { useI18n } from '@/components/i18n-provider';
import { createClient, hasSupabase } from '@/lib/supabase/client';
import { rememberLanguage } from '@/lib/i18n/client';

export function LanguageSwitcher() {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close); return () => document.removeEventListener('mousedown', close);
  }, []);
  const base = stripLocale(pathname) || '/';

  function choose(next: Locale) {
    // Remember the choice for next time, and tell the salon which language this customer prefers.
    rememberLanguage(next);
    setOpen(false);
    if (hasSupabase()) {
      const supabase = createClient();
      void supabase.auth.getUser().then(({ data }) => { if (data.user) void supabase.from('profiles').update({ preferred_language: next }).eq('id', data.user.id); });
    }
  }
  return <div className="menu-wrap" ref={box}>
    <button className="menu-btn lang-btn" aria-expanded={open} aria-haspopup="menu" aria-label={`${t.a11y.language}: ${localeNames[locale]}`} onClick={() => setOpen(o => !o)}><Globe size={16} aria-hidden="true" /><span className="lang-name">{localeNames[locale]}</span></button>
    {open && <div className="menu-pop" role="menu" aria-label={t.a11y.language}>
      {/* Plain links on purpose: switching language is a fresh page load, so a cached redirect can never send you back to the old language. */}
      {locales.map(l => (
        <a key={l} role="menuitem" href={localePath(l, base)} lang={l} hrefLang={l} onClick={() => choose(l)} aria-current={l === locale ? 'true' : undefined} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>{localeNames[l]}{l === locale && <Check size={15} aria-hidden="true" />}</a>
      ))}
    </div>}
  </div>;
}
