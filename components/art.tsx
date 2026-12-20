import { useId } from 'react';

// Built-in artwork: an Arabian-style arch, lattice and flower in the brand colours. It is used
// wherever the salon has not uploaded a photo yet, so the site is beautiful from day one and
// never depends on third-party stock photos.
const palettes = [
  ['#fbe4e4', '#d98aa3', '#8c3459'], // rose
  ['#f8ecd3', '#d9b56f', '#8b6a2d'], // gold
  ['#efe3f3', '#bd8fc9', '#68407f'], // orchid
  ['#e4f0e8', '#92bd9f', '#3e6d54'], // sage
];
const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function Lattice({ id, tone }: { id: string; tone: string }) {
  return <pattern id={id} width="60" height="60" patternUnits="userSpaceOnUse">
    <path d="M30 6 L36 24 L54 30 L36 36 L30 54 L24 36 L6 30 L24 24 Z" fill="none" stroke={tone} strokeOpacity=".55" strokeWidth="1.2" />
    <circle cx="0" cy="0" r="2.4" fill={tone} fillOpacity=".5" /><circle cx="60" cy="0" r="2.4" fill={tone} fillOpacity=".5" />
    <circle cx="0" cy="60" r="2.4" fill={tone} fillOpacity=".5" /><circle cx="60" cy="60" r="2.4" fill={tone} fillOpacity=".5" />
  </pattern>;
}
function Flower({ cx, cy, size, petals, light, dark, rotate = 0 }: { cx: number; cy: number; size: number; petals: number; light: string; dark: string; rotate?: number }) {
  return <g transform={`translate(${cx} ${cy}) rotate(${rotate})`}>
    {Array.from({ length: petals }, (_, i) => <ellipse key={i} cx="0" cy={-size * 0.52} rx={size * 0.2} ry={size * 0.5} fill={i % 2 ? light : dark} fillOpacity={i % 2 ? 0.9 : 0.78} transform={`rotate(${(360 / petals) * i})`} />)}
    <circle r={size * 0.17} fill="#e6c98d" /><circle r={size * 0.07} fill="#fff" fillOpacity=".8" />
  </g>;
}

export function HeroArt({ label = 'Decorative arch with a blooming flower' }: { label?: string }) {
  const uid = useId().replace(/:/g, '');
  return <svg viewBox="0 0 430 560" role="img" aria-label={label}>
    <defs>
      <linearGradient id={`${uid}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6d3d9" /><stop offset="1" stopColor="#c9708f" /></linearGradient>
      <Lattice id={`${uid}l`} tone="#ffffff" />
    </defs>
    <path d="M25 540V230a190 190 0 0 1 380 0v310z" fill="none" stroke="#bd9a5f" strokeWidth="2.5" />
    <path d="M43 540V230a172 172 0 0 1 344 0v310z" fill={`url(#${uid}g)`} />
    <path d="M43 540V230a172 172 0 0 1 344 0v310z" fill={`url(#${uid}l)`} />
    <path d="M70 540V236a145 145 0 0 1 290 0v304z" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.5" />
    <Flower cx={215} cy={372} size={150} petals={10} light="#fff3f4" dark="#8f3a5f" rotate={9} />
    <Flower cx={120} cy={228} size={44} petals={8} light="#fff3f4" dark="#a1406a" />
    <Flower cx={312} cy={190} size={30} petals={6} light="#fff3f4" dark="#a1406a" rotate={20} />
    <path d="M215 96l7 18 18 7-18 7-7 18-7-18-18-7 18-7z" fill="#e6c98d" />
  </svg>;
}

export function BrandMark() {
  return <svg className="brand-mark" viewBox="0 0 44 44" aria-hidden="true">
    <circle cx="22" cy="22" r="20.5" fill="#fffbf9" stroke="#bd9a5f" strokeWidth="1.5" />
    <Flower cx={22} cy={23} size={21} petals={8} light="#f6d3d9" dark="#a1406a" />
  </svg>;
}

export function PetalFloat({ className }: { className: string }) {
  return <svg className={`petal-float ${className}`} viewBox="0 0 40 60" aria-hidden="true"><path d="M20 2C32 18 38 34 20 58 2 34 8 18 20 2z" fill="#d98aa3" fillOpacity=".7" /></svg>;
}

export function ArtPlaceholder({ seed }: { seed: string }) {
  const uid = useId().replace(/:/g, '');
  const h = hash(seed), [light, mid, dark] = palettes[h % palettes.length];
  return <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id={`${uid}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={light} /><stop offset="1" stopColor={mid} /></linearGradient><Lattice id={`${uid}l`} tone="#ffffff" /></defs>
    <rect width="400" height="500" fill={`url(#${uid}g)`} /><rect width="400" height="500" fill={`url(#${uid}l)`} />
    <Flower cx={200} cy={250} size={190} petals={6 + (h % 3) * 2} light="#ffffff" dark={dark} rotate={h % 45} />
  </svg>;
}

type ArchProps = { src?: string | null; alt?: string; seed: string; wide?: boolean };
export function Arch({ src, alt = '', seed, wide }: ArchProps) {
  return <div className={`arch${wide ? ' wide' : ''}`}>
    {src ? (
      // Photos come from any https address the salon pastes in, so the plain <img> tag is used instead of next/image.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt} loading="lazy" decoding="async" width={800} height={1000} />
    ) : <ArtPlaceholder seed={seed} />}
  </div>;
}
