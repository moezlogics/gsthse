import type { MetadataRoute } from 'next';

/* Add-to-home-screen: opens like an app, in the brand's colours. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'GuestHouse.com.pk – Guest Houses in Pakistan',
    short_name: 'GuestHouse',
    description: 'Find guest houses across Pakistan: nightly rates, photos and amenities, and call or WhatsApp the owner directly.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f3f4f9',
    theme_color: '#16204a',
    lang: 'en-PK',
    categories: ['travel', 'lifestyle'],
    icons: [
      { src: '/icon', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
    ],
  };
}
