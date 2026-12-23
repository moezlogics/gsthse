import PropertyDetail from '@/components/PropertyDetail';
import Breadcrumbs from '@/components/Breadcrumbs';
import { serverApi, isNotFoundError } from '@/lib/server-api';
import { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { toTitleCase } from '@/lib/utils';
import { buildGuestHouseSchema } from '@/lib/schema/listing-schema';
import { OTHER_AREAS, archivePath, listingPath } from '@/lib/search';
import { INDEX, NOINDEX } from '@/lib/seo/robots';

const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL || 'https://guesthouse.com.pk').replace(/\/$/, '');
const BRAND = 'GuestHouse.com.pk';

type PageProps = {
  params: Promise<{ slug: string }>;
};

/*
 * Rendered once, then served from cache and refreshed every 5 minutes — or at
 * once when the listing changes (the API revalidates its tags).
 */
export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

const slugify = (s: string) => String(s ?? '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** The listing, or a 404 for a slug that does not exist. An API that is down throws (the cached page stays). */
async function getProperty(slug: string) {
  try {
    const property = await serverApi.getPropertyBySlug(slug);
    if (!property) notFound();
    return property;
  } catch (error) {
    if (isNotFoundError(error)) notFound();
    throw error;
  }
}

/** Where the guest house is: area, city and their archive slugs. */
function placeOf(property: any) {
  const areaObj = typeof property.area === 'object' ? property.area : null;
  const known = areaObj && areaObj.areaSlug !== OTHER_AREAS;
  const areaName: string = known && areaObj.name ? toTitleCase(areaObj.name) : '';
  const areaSlug: string = known ? areaObj.areaSlug || '' : '';
  const cityName: string = toTitleCase(areaObj?.city?.name || property.city || '');
  const citySlug = cityName ? slugify(cityName) : '';
  return { areaName, areaSlug, cityName, citySlug };
}

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const property = await getProperty(slug);
  const { areaName, cityName } = placeOf(property);
  const price = Number(property.price) || 0;
  const name = String(property.title || '').trim();
  // Only the parts of the place the name does not already say ("Blue Pine F-7" + "Islamabad").
  const inName = (part: string) => name.toLowerCase().includes(part.toLowerCase());
  const missing = [areaName, cityName].filter((part) => part && !inName(part));
  const place = missing.join(', ');

  /*
   * "Blue Moon Guest House, F-7, Islamabad – Rs 4,500/Night"
   * The place is added when the name does not already carry it, then the
   * price. The site's name is never added.
   */
  const withPlace = place ? `${name}, ${place}` : name;
  const withGh = /guest\s*house|guesthouse/i.test(withPlace) ? withPlace : `${withPlace} Guest House`;
  const priced = price > 0 ? `${withGh} – ${rs(price)}/Night` : withGh;
  const title = price > 0 ? priced : `${withGh} – Rooms, Rates & Contact`;

  /*
   * "Blue Pine Guest House F-7 in Islamabad from Rs 4,500 per night: 8 rooms,
   * up to 4 guests, free WiFi, air conditioning. See photos and call or
   * WhatsApp the owner directly." — the stay's own facts first (what makes
   * the snippet worth clicking), the owner's text only if there is room.
   */
  const text = String(property.description ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const lead = `${name}${place ? ` in ${place}` : ''}${price > 0 ? ` from ${rs(price)} per night` : ''}`;
  const amenities = (Array.isArray(property.features) ? property.features : [])
    .map((f: string) => String(f).replace(/\s*\(.*?\)\s*/g, '').trim())
    // "Free WiFi" → "free WiFi"; "UPS / generator backup" keeps its capitals.
    .map((f: string) => (/^[A-Z][a-z]/.test(f) ? f.charAt(0).toLowerCase() + f.slice(1) : f))
    .filter(Boolean)
    .slice(0, 3);
  const factsList = [
    property.bedrooms ? `${property.bedrooms} ${property.bedrooms === 1 ? 'room' : 'rooms'}` : '',
    Number(property.maxGuests) ? `up to ${property.maxGuests} guests` : '',
    ...amenities,
  ].filter(Boolean);
  const tail = ' See free dates and book online — no booking fee.';
  const withFacts = (list: string[]) => `${lead}${list.length ? `: ${list.join(', ')}.` : '.'}`;
  // Longest version that fits in 160: all facts + the closing line, then fewer amenities, then no closing line.
  let full = `${withFacts(factsList)}${tail}`;
  for (let n = factsList.length; full.length > 160 && n > 0; n--) {
    full = n > 2 ? `${withFacts(factsList.slice(0, n - 1))}${tail}` : withFacts(factsList.slice(0, n));
  }
  if (full.length < 120 && text) full = `${withFacts(factsList)} ${text}`;
  const description = full.length > 160 ? `${full.slice(0, 157).replace(/\s+\S*$/, '')}…` : full;

  const imageUrl = property.mainPhotoUrl || `/og?title=${encodeURIComponent(name)}&sub=${encodeURIComponent(place ? `Guest house in ${place}` : 'Guest house')}`;
  const canonical = listingPath(property.slug || slug);
  // An expired listing keeps answering (its URL may be ranked) but leaves the index.
  const expired = property.status === 'expired';

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: expired ? NOINDEX : INDEX,
    openGraph: {
      title,
      description,
      url: `${BASE_URL}${canonical}`,
      siteName: BRAND,
      locale: 'en_PK',
      images: [{ url: imageUrl }],
      type: 'website',
    },
    twitter: { card: 'summary_large_image', title, description, images: [imageUrl] },
  };
}

export default async function GuestHousePage({ params }: PageProps) {
  const { slug } = await params;
  const property: any = await getProperty(slug);
  // Found through the id at the end of an older title + id address (the title changed): go to the current one.
  if (property?.slug && property.slug !== slug && /[0-9a-f]{24}$/.test(slug)) permanentRedirect(listingPath(property.slug));

  const { areaName, areaSlug, cityName, citySlug } = placeOf(property);
  const crumbs: Array<{ name: string; url: string }> = [
    { name: 'Home', url: `${BASE_URL}/` },
    { name: 'Guest Houses', url: `${BASE_URL}${archivePath()}` },
  ];
  if (citySlug) crumbs.push({ name: cityName, url: `${BASE_URL}${archivePath(citySlug)}` });
  if (citySlug && areaSlug && areaName) crumbs.push({ name: areaName, url: `${BASE_URL}${archivePath(citySlug, areaSlug)}` });
  crumbs.push({ name: property.title, url: `${BASE_URL}${listingPath(property.slug || slug)}` });

  const schema = buildGuestHouseSchema({
    property: {
      id: property._id,
      slug: property.slug,
      title: property.title,
      description: property.description,
      price: property.price,
      location: property.location,
      city: cityName,
      areaName,
      bedrooms: property.bedrooms,
      maxGuests: property.maxGuests,
      checkInTime: property.checkInTime,
      checkOutTime: property.checkOutTime,
      features: property.features,
      mainPhotoUrl: property.mainPhotoUrl,
      additionalPhotosUrls: property.additionalPhotosUrls,
      latitude: property.latitude,
      longitude: property.longitude,
      closed: property.availability === 'rented' || property.status === 'expired',
    },
    crumbs,
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      {/* Breadcrumbs on desktop; phones get them inside the page header. */}
      <div className="container mx-auto hidden px-4 pb-0 pt-3 md:block">
        <Breadcrumbs items={crumbs} />
      </div>
      <PropertyDetail slug={slug} initialProperty={property} />
    </>
  );
}
