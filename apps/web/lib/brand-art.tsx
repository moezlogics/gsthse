/*
 * The brand mark as plain SVG for generated images (next/og): favicon, app
 * icons and share images. Same drawing as components/BrandLogo.tsx.
 */
export const INK = '#16204a';
export const LAPIS = '#3346d3';
export const SAFFRON = '#f5a524';
export const MIST = '#f3f4f9';

export function MarkSvg({ size, rounded = true }: { size: number; rounded?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="100" height="100" rx={rounded ? 26 : 0} fill={INK} />
      <path d="M28 84 V48 a22 22 0 0 1 44 0 V84 Z" fill="#ffffff" />
      <path d="M38 84 V52 a12 12 0 0 1 24 0 V84 Z" fill={LAPIS} />
      <line x1="50" y1="30" x2="50" y2="40" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="45" r="6.5" fill={SAFFRON} />
    </svg>
  );
}
