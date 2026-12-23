import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://guesthouse.com.pk';

  return {
    // One group for everyone: a crawler with a group of its own ignores this one.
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
          // The favicon and phone icon (Google shows the favicon beside results).
          '/api/push/favicon.png',
          '/api/push/apple-icon.png',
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
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
