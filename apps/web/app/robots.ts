import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://guesthouse.com.pk';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/guest-houses',
          '/guest-house/',
          '/blog',
          '/about',
          '/contact',
          '/images/',
          '/assets/',
          '/css/',
          '/js/',
          '/_next/static/',
          '/_next/image',
          '/uploads/',
        ],
        disallow: [
          '/dashboard',
          '/login',
          '/register',
          '/signing-in',
          '/pending-activation',
          '/api',
          // Page data only; the CSS, JS and images under /_next are needed to render pages.
          '/_next/data/',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: [
          '/dashboard',
          '/login',
          '/register',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
