import PropertiesListing, { type AreaLink } from '@/components/PropertiesListing';
import Breadcrumbs from '@/components/Breadcrumbs';
import { ArchiveFaq, CityLinks, archiveFaq, parseFaq } from '@/components/archive/ArchiveBoxes';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Metadata } from 'next';
import { serverApi, fetchInitialListings, isNotFoundError } from '@/lib/server-api';
import { toTitleCase } from '@/lib/utils';
import { OTHER_AREAS, archivePath, listingPath } from '@/lib/search';
import { getSiteSettings } from '@/lib/site-settings.server';
import { INDEX, NOINDEX, ogImage } from '@/lib/seo/robots';
import { isThinArea } from '@/lib/seo/thin';

const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL || 'https://guesthouse.com.pk').replace(/\/$/, '');
const BRAND = 'GuestHouse.com.pk';

/*
 * /guest-houses, /guest-houses/<city>, /guest-houses/<city>/<area>.
 *
 * Page two and on is the same address with ?page=N. next.config.ts rewrites it
 * to <path>/page/N, read by splitPage() below, so every page is cached like the
 * first one (reading searchParams here would make them all render per request).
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

/** ['lahore', 'page', '2'] → the place's own segments and the page number. */
function splitPage(segments: string[]): { place: string[]; page: number } {
  const n = segments.length;
  if (n >= 2 && segments[n - 2] === 'page' && /^[1-9]\d{0,3}$/.test(segments[n - 1]!)) {
    return { place: segments.slice(0, n - 2), page: Number(segments[n - 1]) };
  }
  return { place: segments, page: 1 };
}

const pagePath = (path: string, page: number) => (page > 1 ? `${path}?page=${page}` : path);

type Resolved = {
  cityData: any;
  citySlug: string;
  areaData: any;
  areaSlug: string;
};

/** City and area of the address; 404 for anything that is not one. */
async function resolve(segments: string[]): Promise<Resolved> {
  if (segments.length > 2) notFound();
  const [citySlug = '', areaSlug = ''] = segments.map((s) => s.toLowerCase());
  if (!citySlug) return { cityData: null, citySlug: '', areaData: null, areaSlug: '' };

  // Null for a city that does not exist; an API that is down throws (the cached page stays).
  const cityData = await serverApi.getCityByName(citySlug);
  if (!cityData) notFound();
  if (!areaSlug) return { cityData, citySlug, areaData: null, areaSlug: '' };
  // Holds listings whose address names no known area: they belong to the city's page only.
  if (areaSlug === OTHER_AREAS) notFound();

  let areaData: any = null;
  try {
    areaData = await serverApi.getAreaBySlug(areaSlug, cityData._id);
  } catch (e) {
    if (!isNotFoundError(e)) throw e;
  }
  if (!areaData) notFound();
  // A duplicate merged into another area: its address moves there for good.
  if (areaData.mergedIntoSlug && areaData.mergedIntoSlug !== areaSlug) permanentRedirect(archivePath(citySlug, areaData.mergedIntoSlug));
  return { cityData, citySlug, areaData, areaSlug };
}

const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`;

/** Clip to a length at a word boundary. */
function clip(text: string, max: number) {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : t;
}

/**
 * The SEO words for a page, built from what it is and what it holds:
 *   Guest Houses in Lahore from Rs 3,500 | Book Direct
 *   Guest Houses in DHA Phase 5, Lahore from Rs 3,500 | Book Direct
 * The site's name is never added: the title is the page's own words.
 * Text saved in the dashboard (the city's / area's meta title and
 * description) wins; it may use {count}, {price}, {city} and {area}.
 */
function archiveWords(r: Resolved, total: number, minPrice: number, areaNames: string[] = []) {
  const cityName = r.cityData ? toTitleCase(r.cityData.name) : '';
  const areaName = r.areaData ? toTitleCase(r.areaData.name) : '';
  const place = areaName ? `${areaName}, ${cityName}` : cityName || 'Pakistan';
  const h1 = `Guest Houses in ${place}`;

  // The main keyword (the page's heading) and the cheapest night; the last words only where Google has room for them.
  const base = minPrice > 0 ? `${h1} from ${rs(minPrice)}` : h1;
  const title = `${base} | Book Direct`.length <= 60 ? `${base} | Book Direct` : base;

  // The longest wording that fits in 158 characters — never cut mid-sentence.
  const count = `${total} guest house${total === 1 ? '' : 's'}`;
  const fromRs = minPrice > 0 ? ` from ${rs(minPrice)} a night` : '';
  const top = areaName ? [] : areaNames.slice(0, 3);
  const inAreas = top.length >= 2 ? ` in ${top.slice(0, -1).join(', ')} and ${top[top.length - 1]}` : '';
  const options = total > 0
    ? [
        `Book a guest house in ${place}${fromRs}. Compare ${count}${inAreas} for families, couples and business trips — see free dates and book online, no booking fee.`,
        `Book a guest house in ${place}${fromRs}. Compare ${count}${inAreas} with photos and amenities — book online, no fee.`,
        `Book a guest house in ${place}${fromRs}. Compare ${count} with photos, amenities and free dates, then book online — no booking fee.`,
        `${count} in ${place}${fromRs}. See photos and free dates, and book online — no booking fee.`,
      ]
    : [
        `Looking for a guest house in ${place}? Compare nightly rates, photos and amenities, see the free dates and book online. No booking fee.`,
        `Guest houses in ${place}: nightly rates, photos and free dates — book online. No booking fee.`,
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

  // Two or three lines above the list, from the page's own numbers.
  const names = areaNames.slice(0, 3);
  const intro =
    total > 0
      ? [
          `Compare ${count} in ${place} with real photos${minPrice > 0 ? `, nightly rates from ${rs(minPrice)}` : ''} and amenities.`,
          !areaName && names.length >= 2 ? `The areas with the most guest houses are ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}.` : '',
          'Pick your dates to see which nights are free, send the booking online and pay the guest house directly — there is no booking fee.',
        ]
          .filter(Boolean)
          .join(' ')
      : '';
  return { h1, title: ownTitle || title, description: ownDescription || description, cityName, areaName, place, subheading, intro };
}

/** The archive's data, shared by the metadata and the page (Next dedupes the fetches). */
async function load(segments: string[]) {
  const { place, page } = splitPage(segments);
  const r = await resolve(place);
  const initial = await fetchInitialListings({
    purpose: 'rent',
    cityId: r.cityData?._id,
    cityName: r.citySlug || undefined,
    areaId: r.areaData?._id,
    page,
  });
  // Past the last page there is nothing to show.
  if (page > 1 && !initial.properties.length) notFound();
  // The city's areas with how many guest houses each has — links under the heading, the description and the FAQ.
  let areas: AreaLink[] = [];
  if (r.cityData) {
    try {
      const stats: any = await serverApi.getLocationStats(r.cityData.name);
      areas = (stats?.locations ?? [])
        .filter((l: any) => l?.slug && l?.name)
        .map((l: any) => ({ id: String(l.id), name: String(l.name), slug: String(l.slug), count: Number(l.count) || 0 }))
        .sort((a: AreaLink, b: AreaLink) => b.count - a.count || a.name.localeCompare(b.name));
    } catch {
      areas = [];
    }
  }
  return { r, page, initial, areas, w: archiveWords(r, initial.total, initial.minPrice, areas.map((a) => toTitleCase(a.name))) };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { segments = [] } = await params;
  const { r, page, initial, w } = await load(segments);
  // Each page is its own canonical: page two holds other guest houses than page one.
  const canonical = pagePath(archivePath(r.citySlug, r.areaSlug), page);
  const title = page > 1 ? `${w.h1} – Page ${page}` : w.title;
  const description = page > 1 ? clip(`Page ${page} of ${initial.totalPages}: ${w.description}`, 158) : w.description;
  const settings = await getSiteSettings();
  // A share card with the page's own words; the admin's share image (Settings) wins.
  const image = settings.ogImageUrl || ogImage(w.h1, w.subheading || 'Nightly rates, photos and direct contact with the owner');
  // An empty page, or an area with one or two guest houses and no text of its own, is thin content: out of the index until it has more.
  const indexable = !r.cityData || (initial.total > 0 && !(r.areaData && isThinArea(initial.total, r.areaData.rentContent || r.areaData.description)));
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: indexable ? INDEX : NOINDEX,
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'website',
      siteName: BRAND,
      locale: 'en_PK',
      images: [{ url: image }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function GuestHousesArchive({ params }: PageProps) {
  const { segments = [] } = await params;
  // Upper-case or trailing variants land on the one address.
  if (segments.some((s) => s !== s.toLowerCase())) permanentRedirect(`/guest-houses/${segments.map((s) => s.toLowerCase()).join('/')}`);
  const { r, page, initial, areas, w } = await load(segments);
  const { cityData, citySlug, areaData, areaSlug } = r;
  const path = archivePath(citySlug, areaSlug);

  // The place's text and questions are on page one only, not repeated on every page.
  const richDescription = page > 1
    ? undefined
    : areaData
    ? areaData.rentContent?.trim() || areaData.description?.trim() || undefined
    : cityData?.rentContent?.trim() || undefined;

  const pageUrl = `${BASE_URL}${pagePath(path, page)}`;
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
            position: (page - 1) * initial.perPage + i + 1,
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

  const faq = page > 1 ? [] : archiveFaq({ place: w.place, cityName: w.cityName, total: initial.total, minPrice: initial.minPrice, topAreas: areaData ? [] : areas, own: areaData ? [] : parseFaq(cityData?.rentFaq) });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="hidden bg-[var(--app-bg)] md:block">
        <div className="container mx-auto px-4 pt-3">
          <Breadcrumbs items={crumbs} className="mb-0" />
        </div>
      </div>
      {/* No <Suspense> here: it sent the heading and the whole list after the footer, in a hidden block that a script moved into place. */}
        <PropertiesListing
          key={pagePath(path, page)}
          page={page}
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
          intro={page > 1 ? undefined : w.intro}
          richDescription={richDescription}
          sidebar={
            <div className="rounded-[20px] bg-white p-5 ring-1 ring-ink/[0.07]">
              <p className="text-[16px] font-bold text-ink">Own a guest house{w.cityName ? ` in ${w.cityName}` : ''}?</p>
              <p className="mt-1 text-[13.5px] leading-relaxed text-slate-600">
                List it on {BRAND} free and take bookings online — confirm requests in one tap and keep your calendar in step.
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
    </>
  );
}
