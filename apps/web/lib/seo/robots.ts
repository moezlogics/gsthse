import type { Metadata } from 'next';

/*
 * One robots value for indexable pages, with Google's preview limits lifted
 * (large image previews, full snippets) — page-level robots replace the root
 * layout's, so every page that sets robots uses these.
 */
const GOOGLE = { 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } as const;

export const INDEX: Metadata['robots'] = { index: true, follow: true, googleBot: { index: true, follow: true, ...GOOGLE } };
export const NOINDEX: Metadata['robots'] = { index: false, follow: true, googleBot: { index: false, follow: true } };

/** A share image made by /og for a title (and a second line). */
export const ogImage = (title: string, sub?: string) =>
  `/og?title=${encodeURIComponent(title)}${sub ? `&sub=${encodeURIComponent(sub)}` : ''}`;

/** Private pages (a booking, your trips): not indexed, links not followed. */
export const PRIVATE: Metadata['robots'] = { index: false, follow: false, googleBot: { index: false, follow: false } };
