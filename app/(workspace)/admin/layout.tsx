import type { Metadata, Viewport } from 'next';
import '../../globals.css';
import { SiteShell } from '@/components/site-shell';

// The salon workspace is for the team and is in English. It has its own page frame, without the phone tab bar.
export const metadata: Metadata = { title: { default: 'Salon workspace', template: '%s | Princess Rahma' }, robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: '#fcf7f3', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" dir="ltr"><head>
    <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
    {/* eslint-disable-next-line @next/next/no-page-custom-font */}
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=DM+Sans:wght@400;500;600;700&display=swap" />
  </head><body><SiteShell locale="en" tabBar={false}>{children}</SiteShell></body></html>;
}
