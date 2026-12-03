import PropertiesListing, { type AreaLink } from '@/components/PropertiesListing';
import Breadcrumbs from '@/components/Breadcrumbs';
import { ArchiveFaq, CityLinks, archiveFaq } from '@/components/archive/ArchiveBoxes';
import { Suspense } from 'react';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Metadata } from 'next';
import { serverApi, fetchInitialListings, isNotFoundError } from '@/lib/server-api';
import { toTitleCase } from '@/lib/utils';
import { archivePath, listingPath } from '@/lib/search';
import { getSiteSettings } from '@/lib/site-settings.server';
import { INDEX, NOINDEX, ogImage } from '@/lib/seo/robots';

const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL || 'https://guesthouse.com.pk').replace(/\/$/, '');
const BRAND = 'GuestHouse.com.pk';

/*
 * /guest-houses, /guest-houses/<city>, /guest-houses/<city>/<area>.
 *
 * Rendered on first visit, then served from cache; refreshed every 5 minutes
 * and as soon as a listing changes (tag "properties"). Nothing is pre-built.
 */
export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

interface PageProps {
  params: Promise<{ segments?: string[] }>;
}

type Resolved = {
  cityData: any;
  citySlug: string;
  areaData: any;
  /** The area slug in the address (a merged duplicate keeps its own). */
  areaSlug: string;
  /** The slug the page's canonical uses (a merged duplicate points at the area it went into). */
  canonicalAreaSlug: string;
};

/** City and area of the address; 404 for anything that is not one. */
async function resolve(segments: string[]): Promise<Resolved> {
  if (segments.length > 2) notFound();
  const [citySlug = '', areaSlug = ''] = segments.map((s) => s.toLowerCase());
  if (!citySlug) return { cityData: null, citySlug: '', areaData: null, areaSlug: '', canonicalAreaSlug: '' };

  // Null for a city that does not exist; an API that is down throws (the cached page stays).
  const cityData = await serverApi.getCityByName(citySlug);
  if (!cityData) notFound();
  if (!areaSlug) return { cityData, citySlug, areaData: null, areaSlug: '', canonicalAreaSlug: '' };

  let areaData: any = null;
  try {
    areaData = await serverApi.getAreaBySlug(areaSlug, cityData._id);
  } catch (e) {
    if (!isNotFoundError(e)) throw e;
  }
  if (!areaData) notFound();
  let canonicalAreaSlug = areaSlug;
  // A duplicate merged into another area keeps its URL, and shows that area's guest houses and text.
  if (areaData.mergedIntoSlug) {
    try {
      const primary = await serverApi.getAreaBySlug(areaData.mergedIntoSlug, cityData._id);
      if (primary) {
        areaData = primary;
        canonicalAreaSlug = primary.areaSlug || areaData.mergedIntoSlug;
      }
    } catch (e) {
      if (!isNotFoundError(e)) throw e;
    }
  }
  return { cityData, citySlug, areaData, areaSlug, canonicalAreaSlug };
}

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`;

/** Clip to a length at a word boundary. */
function clip(text: string, max: number) {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : t;
}

/**
 * The SEO words for a page, keyword first ("guest house in lahore" is how
 * people search), built from what it is and what it holds:
 *   Guest House in Lahore – 24 Guest Houses from Rs 3,500/Night
 *   Guest House in DHA Phase 5 Lahore – 6 from Rs 3,500/Night
 * The site's name is never added: the title is the page's own words.
 * Text saved in the dashboard (the city's / area's meta title and
 * description) wins; it may use {count}, {price}, {city} and {area}.
 */
function archiveWords(r: Resolved, total: number, minPrice: number, areaNames: string[] = []) {
  const cityName = r.cityData ? toTitleCase(r.cityData.name) : '';
  const areaName = r.areaData ? toTitleCase(r.areaData.name) : '';
  const place = areaName ? `${areaName}, ${cityName}` : cityName || 'Pakistan';
  const h1 = `Guest Houses in ${place}`;

  // "DHA Phase 5 Lahore": the comma people leave out when they search.
  const titlePlace = areaName ? (cityName && !areaName.toLowerCase().includes(cityName.toLowerCase()) ? `${areaName} ${cityName}` : areaName) : cityName || 'Pakistan';
  const kw = `Guest House in ${titlePlace}`;
  const n = total > 1 ? `${total} Guest Houses` : '';
  const from = minPrice > 0 ? `from ${rs(minPrice)}` : '';
  const title = [
    n && from && `${kw} – ${n} ${from}/Night`,
    total > 1 && from && `${kw} – ${total} Listings ${from}/Night`,
    total > 1 && from && `${kw} – ${total} Listings ${from}`,
    from && `${kw} ${from}/Night – Book Direct`,
    from && `${kw} ${from}/Night`,
    n && `${kw} – ${n} with Rates & Photos`,
    `${kw} – Nightly Rates & Contacts`,
    kw,
  ].find((t): t is string => !!t && t.length <= 62) ?? kw;

  // The longest wording that fits in 158 characters — never cut mid-sentence.
  const count = `${total} guest house${total === 1 ? '' : 's'}`;
  const fromRs = minPrice > 0 ? ` from ${rs(minPrice)} a night` : '';
  const top = areaName ? [] : areaNames.slice(0, 3);
  const inAreas = top.length >= 2 ? ` in ${top.slice(0, -1).join(', ')} and ${top[top.length - 1]}` : '';
  const options = total > 0
    ? [
        `Book a guest house in ${place}${fromRs}. Compare ${count}${inAreas} for families, couples and business trips — call the owner directly, no booking fee.`,
        `Book a guest house in ${place}${fromRs}. Compare ${count}${inAreas} with photos and amenities — call the owner directly, no fee.`,
        `Book a guest house in ${place}${fromRs}. Compare ${count} with photos and amenities, then call or WhatsApp the owner — no booking fee.`,
        `${count} in ${place}${fromRs}. See photos and call or WhatsApp the owner — no booking fee.`,
      ]
    : [
        `Looking for a guest house in ${place}? Compare nightly rates, photos and amenities, and call or WhatsApp the owner directly to book. No booking fee.`,
        `Guest houses in ${place}: nightly rates, photos and direct contact with the owner. No booking fee.`,
      ];
  const description = options.find((o) => o.length <= 158) ?? clip(options[options.length - 1]!, 158);

  const fill = (t: string) =>
    t
      .replace(/\{count\}/gi, String(total))
      .replace(/\{price\}/gi, minPrice > 0 ? rs(minPrice) : '')
      .replace(/\{city\}/gi, cityName)
      .replace(/\{area\}/gi, areaName)
      .replace(/\s+/g, ' ')
      .trim();
  const own = r.areaData ?? r.cityData;
  const ownTitle = own?.rentMetaTitle?.trim() ? fill(own.rentMetaTitle) : '';
  const ownDescription = own?.rentMetaDescription?.trim() ? fill(own.rentMetaDescription) : '';

  const subheading = total > 0 ? `${total} guest house${total === 1 ? '' : 's'}${minPrice > 0 ? ` · from ${rs(minPrice)} / night` : ''}` : '';
  return { h1, title: ownTitle || title, description: ownDescription || description, cityName, areaName, place, subheading };
}

/** The archive's data, shared by the metadata and the page (Next dedupes the fetches). */
async function load(segments: string[]) {
  const r = await resolve(segments);
  const initial = await fetchInitialListings({
    purpose: 'rent',
    cityId: r.cityData?._id,
    cityName: r.citySlug || undefined,
    areaId: r.areaData?._id,
  });
  // The areas with the most guest houses on the first page, for a city's description.
  const tally = new Map<string, number>();
  for (const p of initial.properties) if (p.areaName) tally.set(toTitleCase(p.areaName), (tally.get(toTitleCase(p.areaName)) ?? 0) + 1);
  const areaNames = [...tally.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  return { r, initial, w: archiveWords(r, initial.total, initial.minPrice, areaNames) };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { segments = [] } = await params;
  const { r, initial, w } = await load(segments);
  const canonical = archivePath(r.citySlug, r.canonicalAreaSlug);
  const settings = await getSiteSettings();
  // A share card with the page's own words; the admin's share image (Settings) wins.
  const image = settings.ogImageUrl || ogImage(w.h1, w.subheading || 'Nightly rates, photos and direct contact with the owner');
  // An empty city or area page is thin content: keep it out of the index until it has guest houses.
  const indexable = initial.total > 0 || !r.cityData;
  return {
    title: { absolute: w.title },
    description: w.description,
    alternates: { canonical },
    robots: indexable ? INDEX : NOINDEX,
    openGraph: {
      title: w.title,
      description: w.description,
      url: canonical,
      type: 'website',
      siteName: BRAND,
      locale: 'en_PK',
      images: [{ url: image }],
    },
    twitter: { card: 'summary_large_image', title: w.title, description: w.description, images: [image] },
  };
}

export default async function GuestHousesArchive({ params }: PageProps) {
  const { segments = [] } = await params;
  // Upper-case or trailing variants land on the one address.
  if (segments.some((s) => s !== s.toLowerCase())) permanentRedirect(`/guest-houses/${segments.map((s) => s.toLowerCase()).join('/')}`);
  const { r, initial, w } = await load(segments);
  const { cityData, citySlug, areaData, areaSlug } = r;

  // The city's areas with how many guest houses each has — links under the heading and in the FAQ.
  let areas: AreaLink[] = [];
  if (cityData) {
    try {
      const stats: any = await serverApi.getLocationStats(cityData.name);
      areas = (stats?.locations ?? [])
        .filter((l: any) => l?.slug && l?.name)
        .map((l: any) => ({ id: String(l.id), name: String(l.name), slug: String(l.slug), count: Number(l.count) || 0 }));
    } catch {
      areas = [];
    }
  }

  const richDescription = areaData
    ? areaData.rentContent?.trim() || areaData.description?.trim() || undefined
    : cityData?.rentContent?.trim() || undefined;

  const pageUrl = `${BASE_URL}${archivePath(citySlug, r.canonicalAreaSlug)}`;
  const crumbs = [
    { name: 'Home', url: `${BASE_URL}/` },
    { name: 'Guest Houses', url: `${BASE_URL}/guest-houses` },
    ...(w.cityName ? [{ name: w.cityName, url: `${BASE_URL}${archivePath(citySlug)}` }] : []),
    ...(w.areaName ? [{ name: w.areaName, url: `${BASE_URL}${archivePath(citySlug, areaSlug)}` }] : []),
  ];

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#page`,
        url: pageUrl,
        name: w.h1,
        description: w.description,
        isPartOf: { '@id': `${BASE_URL}/#website` },
        ...(w.cityName
          ? { about: { '@type': 'Place', name: w.place, address: { '@type': 'PostalAddress', addressLocality: w.cityName, addressCountry: 'PK' } } }
          : {}),
        mainEntity: { '@id': `${pageUrl}#list` },
      },
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#list`,
        name: w.h1,
        numberOfItems: initial.total,
        // Each guest house on page one, described (photo, price, place) — not just a link.
        itemListElement: initial.properties.map((p: any, i: number) => {
          const url = `${BASE_URL}${listingPath(p.slug || p.id)}`;
          const img = p.image ? (String(p.image).startsWith('http') ? p.image : `${BASE_URL}${p.image}`) : undefined;
          return {
            '@type': 'ListItem',
            position: i + 1,
            item: {
              '@type': 'LodgingBusiness',
              '@id': `${url}#lodging`,
              url,
              name: p.name,
              ...(img ? { image: img } : {}),
              ...(Number(p.price) > 0 ? { priceRange: `From PKR ${Number(p.price).toLocaleString('en-PK')} per night` } : {}),
              ...(Number(p.bedrooms) > 0 ? { numberOfRooms: Number(p.bedrooms) } : {}),
              address: {
                '@type': 'PostalAddress',
                ...(p.location ? { streetAddress: p.location } : {}),
                addressLocality: p.city || w.cityName || undefined,
                addressCountry: 'PK',
              },
            },
          };
        }),
      },
    ],
  };

  const faq = archiveFaq({ place: w.place, cityName: w.cityName, total: initial.total, minPrice: initial.minPrice, topAreas: areaData ? [] : areas });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="hidden bg-[var(--app-bg)] md:block">
        <div className="container mx-auto px-4 pt-3">
          <Breadcrumbs items={crumbs} className="mb-0" />
        </div>
      </div>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-background">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
          </div>
        }
      >
        <PropertiesListing
          city={citySlug}
          cityName={w.cityName}
          cityId={cityData?._id}
          areaId={areaData?._id}
          areaSlug={areaSlug || undefined}
          areas={areas}
          initialProperties={initial.properties}
          initialTotalPages={initial.totalPages}
          total={initial.total}
          heading={w.h1}
          subheading={w.subheading}
          richDescription={richDescription}
          sidebar={
            <div className="rounded-[20px] bg-white p-5 ring-1 ring-ink/[0.07]">
              <p className="text-[16px] font-bold text-ink">Own a guest house{w.cityName ? ` in ${w.cityName}` : ''}?</p>
              <p className="mt-1 text-[13.5px] leading-relaxed text-slate-600">
                List it on {BRAND} and get calls and WhatsApp messages from guests directly — no commission on bookings.
              </p>
              <Link href="/dashboard/property/add-property" className="mt-3 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-[14px] font-semibold text-white hover:bg-primary/90">
                List your guest house
              </Link>
            </div>
          }
          extras={
            <>
              {/* Keys: this fragment crosses the server → client boundary as an array. */}
              <ArchiveFaq key="faq" items={faq} title={`Guest houses in ${w.place}: common questions`} />
              {!areaData && <CityLinks key="cities" currentSlug={citySlug || undefined} />}
            </>
          }
        />
      </Suspense>
    </>
  );
}
