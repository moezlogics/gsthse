import { ImageResponse } from 'next/og';
import { MarkSvg } from '@/lib/brand-art';

/* iPhone home-screen icon: square (iOS rounds the corners itself). */
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(<MarkSvg size={180} rounded={false} />, size);
}
