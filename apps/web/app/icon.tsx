import { ImageResponse } from 'next/og';
import { MarkSvg } from '@/lib/brand-art';

/* The favicon and app icon: the doorway-and-lamp mark. Also served at /favicon.ico (next.config rewrite). */
export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(<MarkSvg size={512} />, size);
}
