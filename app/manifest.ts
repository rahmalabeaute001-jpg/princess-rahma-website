import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'Princess Rahma | Beauty, Care & Confidence', short_name: 'Princess Rahma',
    description: 'Book beauty appointments, explore services and shop selected beauty essentials.',
    start_url: '/?source=pwa', scope: '/', display: 'standalone', orientation: 'portrait',
    background_color: '#fcf7f3', theme_color: '#fcf7f3', lang: 'en', dir: 'ltr', categories: ['lifestyle', 'shopping', 'health'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ],
    shortcuts: [
      { name: 'Book an appointment', url: '/book', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
      { name: 'Our services', url: '/services', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
      { name: 'Contact the salon', url: '/contact', icons: [{ src: '/icon-192.png', sizes: '192x192' }] }
    ]
  };
}
