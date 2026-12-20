'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Download } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
declare global { interface Window { __prInstall?: InstallEvent } }

// Registers the offline-ready worker, offers a calm "update" prompt when a new version is ready,
// and keeps the browser's install prompt so the Install button can use it.
export function PwaRegister() {
  const { t } = useI18n();
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); window.__prInstall = e as InstallEvent; window.dispatchEvent(new Event('pr-install-ready')); };
    const onInstalled = () => { window.__prInstall = undefined; window.dispatchEvent(new Event('pr-install-ready')); };
    window.addEventListener('beforeinstallprompt', onPrompt); window.addEventListener('appinstalled', onInstalled);
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; window.location.reload(); } });
      navigator.serviceWorker.register('/sw.js').then(reg => {
        if (reg.waiting && navigator.serviceWorker.controller) setWaiting(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const w = reg.installing;
          w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) setWaiting(w); });
        });
      }).catch(() => undefined);
    }
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);
  if (!waiting) return null;
  return <div className="toast" role="status"><span>{t.pwa.update}</span><button onClick={() => waiting.postMessage('SKIP_WAITING')}>{t.pwa.updateBtn}</button></div>;
}

const subscribeInstall = (callback: () => void) => { window.addEventListener('pr-install-ready', callback); return () => window.removeEventListener('pr-install-ready', callback); };
const noSubscribe = () => () => undefined;
const detectEnvironment = () => {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return 'installed';
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'other';
};

export function InstallButton() {
  const { t } = useI18n();
  const canInstall = useSyncExternalStore(subscribeInstall, () => Boolean(window.__prInstall), () => false);
  const environment = useSyncExternalStore(noSubscribe, detectEnvironment, () => 'server');
  if (environment === 'installed' || environment === 'server') return null;
  if (canInstall) return <button className="btn btn-gold btn-small" onClick={async () => { const e = window.__prInstall; if (!e) return; await e.prompt(); await e.userChoice; window.__prInstall = undefined; window.dispatchEvent(new Event('pr-install-ready')); }}><Download size={15} aria-hidden="true" /> {t.pwa.install}</button>;
  if (environment === 'ios') return <p style={{ fontSize: 13, margin: 0 }}>{t.pwa.ios}</p>;
  return null;
}
