'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useSiteSettings } from '@/components/SiteSettingsProvider';
import { resolved } from '@/lib/site-settings';

/**
 * Component for injecting JSON-LD Structured Data for SEO
 */
export default function StructuredData() {
  const pathname = usePathname();
  // Contact details, socials and the Analytics id come from Settings → General.
  const r = resolved(useSiteSettings());
  const GA_MEASUREMENT_ID = r.gaId;
  const phone = r.phone.replace(/[^\d+]/g, '');
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://guesthouse.com.pk';
  const siteUrlWithSlash = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;

  // Home Page Specific Schema Graph
  const homePageSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrlWithSlash}#organization`,
        'name': 'GuestHouse.com.pk',
        'url': siteUrlWithSlash,
        'logo': {
          '@type': 'ImageObject',
          'url': `${siteUrlWithSlash}icon`,
          'width': 512,
          'height': 512
        },
        'email': r.email,
        'telephone': phone,
        'sameAs': r.socials.map(([, url]) => url),
        'description': "GuestHouse.com.pk is Pakistan's guest house directory: guest houses in every city with nightly rates, photos, amenities and direct contact to the owner."
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrlWithSlash}#website`,
        'url': siteUrlWithSlash,
        'name': 'GuestHouse.com.pk',
        'publisher': {
          '@id': `${siteUrlWithSlash}#organization`
        },
        'potentialAction': {
          '@type': 'SearchAction',
          'target': `${siteUrlWithSlash}guest-houses?search={search_term_string}`,
          'query-input': 'required name=search_term_string'
        }
      }
    ]
  };

  // General organization data for other pages
  const organizationData = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteUrlWithSlash}#organization`,
    name: 'GuestHouse.com.pk',
    url: siteUrlWithSlash,
    logo: `${siteUrlWithSlash}icon`,
    description: "GuestHouse.com.pk is Pakistan's guest house directory: guest houses in every city with nightly rates, photos, amenities and direct contact to the owner.",
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'PK',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: phone,
      contactType: 'customer service',
    },
  };

  return (
    <>
      {pathname === '/' ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(homePageSchema) }}
        />
      ) : (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationData) }}
        />
      )}

      {/* Google tag (gtag.js) — only once an Analytics id is set in Settings. */}
      {GA_MEASUREMENT_ID && <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="lazyOnload"
      />
      <Script id="google-analytics" strategy="lazyOnload">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_MEASUREMENT_ID}');
        `}
      </Script>
      </>}
    </>
  );
}
