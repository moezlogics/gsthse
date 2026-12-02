// lib/schema/listing-schema.ts
// Schema.org JSON-LD for guest house pages.

import { listingPath } from '@/lib/search';

const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL || 'https://guesthouse.com.pk').replace(/\/$/, '');

const plain = (html?: string) => String(html ?? '').replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();

const absolute = (url: string) => (url.startsWith('http') ? url : `${BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`);

/** "12:00 PM" / "2 pm" / "14:00" → "14:00" (schema.org Time), or undefined. */
function toTime(value?: string): string | undefined {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*$/i.exec(String(value ?? ''));
  if (!m) return undefined;
  let h = Number(m[1]);
  const min = m[2] ?? '00';
  const ap = m[3]?.toLowerCase();
  if (ap === 'pm' && h < 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  if (h > 23) return undefined;
  return `${String(h).padStart(2, '0')}:${min}`;
}

/**
 * One guest house: a LodgingBusiness with its address, map pin, photos,
 * nightly price range, rooms, amenities and check-in / check-out times, plus
 * the page's breadcrumbs.
 */
export function buildGuestHouseSchema(data: {
  property: {
    id: string;
    slug?: string;
    title: string;
    description?: string;
    price: number;
    location?: string;
    city?: string;
    areaName?: string;
    bedrooms?: number;
    maxGuests?: number;
    checkInTime?: string;
    checkOutTime?: string;
    features?: string[];
    mainPhotoUrl?: string;
    additionalPhotosUrls?: string[];
    latitude?: number;
    longitude?: number;
    closed?: boolean;
  };
  crumbs: Array<{ name: string; url: string }>;
}) {
  const { property, crumbs } = data;
  const url = `${BASE_URL}${listingPath(property.slug || property.id)}`;
  const description = plain(property.description) || `${property.title} — guest house in ${[property.areaName, property.city].filter(Boolean).join(', ') || 'Pakistan'}.`;
  const images = [...(property.mainPhotoUrl ? [property.mainPhotoUrl] : []), ...(property.additionalPhotosUrls || [])]
    .filter(Boolean)
    .slice(0, 8)
    .map(absolute);
  const price = Number(property.price) || 0;
  const checkin = toTime(property.checkInTime);
  const checkout = toTime(property.checkOutTime);

  const lodging: Record<string, unknown> = {
    '@type': 'LodgingBusiness',
    '@id': `${url}#lodging`,
    url,
    name: property.title,
    description: description.slice(0, 500),
    image: images.length ? images : [`${BASE_URL}/og?title=${encodeURIComponent(property.title)}`],
    address: {
      '@type': 'PostalAddress',
      streetAddress: property.location || property.areaName || undefined,
      addressLocality: property.city || undefined,
      addressCountry: 'PK',
    },
    ...(property.latitude && property.longitude
      ? {
          geo: { '@type': 'GeoCoordinates', latitude: property.latitude, longitude: property.longitude },
          hasMap: `https://www.google.com/maps?q=${property.latitude},${property.longitude}`,
        }
      : {}),
    ...(property.city ? { containedInPlace: { '@type': 'City', name: property.city, address: { '@type': 'PostalAddress', addressLocality: property.city, addressCountry: 'PK' } } } : {}),
    ...(property.maxGuests ? { maximumAttendeeCapacity: property.maxGuests } : {}),
    mainEntityOfPage: url,
    ...(price > 0 ? { priceRange: `From PKR ${price.toLocaleString('en-PK')} per night` } : {}),
    ...(property.bedrooms ? { numberOfRooms: property.bedrooms } : {}),
    ...(checkin ? { checkinTime: checkin } : {}),
    ...(checkout ? { checkoutTime: checkout } : {}),
    ...(property.features?.length
      ? { amenityFeature: property.features.slice(0, 30).map((f) => ({ '@type': 'LocationFeatureSpecification', name: f, value: true })) }
      : {}),
    ...(property.features?.some((f) => /pet friendly/i.test(f)) ? { petsAllowed: true } : {}),
    ...(price > 0
      ? {
          makesOffer: {
            '@type': 'Offer',
            url,
            priceCurrency: 'PKR',
            price,
            availability: property.closed ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
            priceSpecification: { '@type': 'UnitPriceSpecification', price, priceCurrency: 'PKR', unitText: 'night', referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'DAY' } },
          },
        }
      : {}),
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [
      lodging,
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, name: crumb.name, item: crumb.url })),
      },
    ],
  };
}

/** BreadcrumbList on its own. */
export function buildBreadcrumbSchema(crumbs: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, name: crumb.name, item: crumb.url })),
  };
}
