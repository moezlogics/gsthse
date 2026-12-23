'use client'

import { useState, useEffect, useRef, Suspense, Fragment } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SearchParamsBridge from '@/components/SearchParamsBridge';
import { SlidersHorizontal, Loader2, MapPin, ChevronDown, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import PropertyCard from '@/components/PropertyCard';
import { propertyApi } from '@/lib/api';
import { mapBackendToFrontendProperty, BackendProperty } from '@/lib/types/property-utils';
import { Property } from '@/lib/data';
import { toast } from 'sonner';
import { cn, toTitleCase } from '@/lib/utils';
import { isReturn, readSnapshot, saveSnapshot } from '@/lib/nav-memory';
import { chipClass } from '@/lib/chip';
import { AdUnitView, AdZone, useAdsAt } from '@/components/ads/AdSlot';
import { useSiteSettings } from '@/components/SiteSettingsProvider';
import { archivePath } from '@/lib/search';
import { QUICK_AMENITIES } from '@/lib/property-features';

/** One area of the city, with how many guest houses it has. */
export interface AreaLink {
  id: string;
  name: string;
  slug: string;
  count: number;
}

interface PropertiesListingProps {
  /** City slug of the page ('' on /guest-houses). */
  city?: string;
  cityName?: string;
  cityId?: string;
  areaId?: string;
  areaSlug?: string;
  /** The city's areas, busiest first — rendered as real links (crawlable). */
  areas?: AreaLink[];
  /** Page one, fetched on the server with the same filters (fetchInitialListings). */
  initialProperties?: Property[];
  initialTotalPages?: number;
  /** How many guest houses the page has in all (server count). */
  total?: number;
  /** The page's H1 as the server worked it out. */
  heading?: string;
  /** Which page of the results this address is (?page=N). */
  page?: number;
  /** Two or three lines under the heading, before the list. */
  intro?: string;
  /** One line under the H1 ("24 guest houses · from Rs 2,500 / night"). */
  subheading?: string;
  /** The city's / area's SEO text, under the results. */
  richDescription?: string;
  /** Beside the results on a desktop. */
  sidebar?: React.ReactNode;
  /** Under the results, before the page's text: internal links, FAQs. */
  extras?: React.ReactNode;
}

const AREA_CHIPS = 12;

export default function PropertiesListing({
  city = '',
  cityName = '',
  cityId,
  areaId,
  areaSlug,
  areas = [],
  initialProperties,
  initialTotalPages,
  total = 0,
  page: startPage = 1,
  heading,
  subheading,
  intro,
  richDescription,
  sidebar,
  extras,
}: PropertiesListingProps) {
  const router = useRouter();
  // The query string arrives through <SearchParamsBridge>: useSearchParams()
  // here would make Next render the whole list in the browser only.
  const [searchParams, setSearchParams] = useState<URLSearchParams>(() => new URLSearchParams());
  const siteSettings = useSiteSettings();
  const { listingsPerPage } = siteSettings;
  const feedUnits = useAdsAt('archive', 'feed');
  const feedAds = feedUnits.length > 0;
  const feedEvery = Math.max(3, siteSettings.adsArchiveEvery || 6);
  const sidebarAd = useAdsAt('archive', 'sidebar').length > 0;

  // Back from a listing: put back everything that was loaded ("show more" pages too).
  const [restored] = useState<{ properties: Property[]; page: number; totalPages: number } | null>(() =>
    typeof window !== 'undefined' && isReturn() ? readSnapshot('list') : null,
  );
  const restoringUntil = useRef(restored ? Date.now() + 1500 : 0);
  const restoring = () => Date.now() < restoringUntil.current;

  const [properties, setProperties] = useState<Property[]>(restored?.properties ?? initialProperties ?? []);
  const [loading, setLoading] = useState(!restored && !initialProperties?.length);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(restored?.page ?? startPage);
  const [totalPages, setTotalPages] = useState(restored?.totalPages ?? initialTotalPages ?? 1);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [showAllAreas, setShowAllAreas] = useState(false);

  const n = (k: string) => {
    const v = Number(searchParams.get(k));
    return v > 0 ? v : undefined;
  };
  const priceMin = n('priceMin');
  const priceMax = n('priceMax');
  const searchTerm = searchParams.get('search') || '';
  const amenities = (searchParams.get('amenities') || '').split(',').map((a) => a.trim()).filter(Boolean);
  const hasFilters = Boolean(priceMin || priceMax || searchTerm || amenities.length);

  const fetchKey = JSON.stringify({ cityId: cityId || '', city, areaId: areaId || '', searchTerm, priceMin, priceMax, amenities, page: currentPage });
  const filterKey = JSON.stringify({ searchTerm, priceMin, priceMax, amenities });

  // New filters: back to page one.
  const lastFilterKey = useRef(filterKey);
  useEffect(() => {
    if (lastFilterKey.current === filterKey) return;
    lastFilterKey.current = filterKey;
    if (!restoring()) setCurrentPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  // The server already rendered page one for the plain address: skip that request.
  const serverKey = useRef<string | null>(restored ? fetchKey : initialProperties?.length ? fetchKey : null);

  useEffect(() => {
    if (serverKey.current === fetchKey) return;
    if (restoring()) {
      serverKey.current = fetchKey;
      return;
    }
    serverKey.current = null;
    let cancelled = false;
    (async () => {
      try {
        if (currentPage === 1) setLoading(true);
        else setIsFetchingMore(true);
        setError(null);
        const response = await propertyApi.getAll({
          cityId: cityId || undefined,
          cityName: city || undefined,
          areaId: areaId || undefined,
          search: searchTerm || undefined,
          priceMin,
          priceMax,
          amenities: amenities.length ? amenities : undefined,
          purpose: 'rent',
          page: currentPage,
          limit: listingsPerPage || 12,
        });
        if (cancelled) return;
        let props: BackendProperty[] = [];
        let pages = 1;
        if (Array.isArray(response)) props = response;
        else if (response?.properties) {
          props = response.properties;
          pages = response.totalPages || 1;
        }
        const transformed = props.map(mapBackendToFrontendProperty);
        if (currentPage === 1) setProperties(transformed);
        else setProperties((prev) => [...prev, ...transformed]);
        setTotalPages(pages);
      } catch (err: any) {
        if (cancelled) return;
        const msg = err.response?.data?.message || err.message || 'Failed to load guest houses';
        setError(msg);
        toast.error('Error', { description: msg });
      } finally {
        if (!cancelled) {
          setLoading(false);
          setIsFetchingMore(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchKey]);

  // Remember what is loaded for this URL, for a return by "back".
  useEffect(() => {
    if (loading || isFetchingMore || !properties.length) return;
    saveSnapshot('list', { properties: properties.slice(0, 240), page: currentPage, totalPages });
  }, [properties, currentPage, totalPages, loading, isFetchingMore]);

  const toggleAmenity = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const now = new Set(amenities);
    if (now.has(value)) now.delete(value);
    else now.add(value);
    params.delete('page');
    if (now.size) params.set('amenities', [...now].join(','));
    else params.delete('amenities');
    const qs = params.toString();
    router.push(`${window.location.pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
  };
  const clearFilters = () => router.push(window.location.pathname);

  const sortedAreas = [...areas].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, undefined, { numeric: true }));
  const otherCount = city ? Math.max(0, total - areas.reduce((n, a) => n + a.count, 0)) : 0;
  const pagePath = archivePath(city, areaSlug);
  const pageHref = (p: number) => (p > 1 ? `${pagePath}?page=${p}` : pagePath);
  const pageCount = initialTotalPages ?? 1;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Suspense fallback={null}>
        <SearchParamsBridge onChange={setSearchParams} />
      </Suspense>

      <section className="flex-1 bg-[var(--app-bg)] pb-5 pt-3 md:py-5">
        <div className="container mx-auto px-3 sm:px-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
            <div className="min-w-0 flex-1 space-y-2.5 sm:space-y-3">
              <div>
                <h1 className="font-display text-[23px] font-semibold leading-[1.15] text-ink sm:text-[32px]">
                  {heading || `Guest Houses in ${cityName || 'Pakistan'}`}
                </h1>
                {subheading && <p className="mt-1.5 text-[14px] text-slate-500">{subheading}{startPage > 1 ? ` · page ${startPage}` : ''}</p>}
                {intro && <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-slate-600">{intro}</p>}
              </div>

              {/* The city's areas — real links, so search engines follow them. */}
              {city && sortedAreas.length > 0 && (
                <nav aria-label={`Areas of ${cityName}`} className="hide-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0">
                  <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[12px] font-semibold text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-primary" /> Areas
                  </span>
                  {areaSlug && (
                    <Link href={archivePath(city)} className={chipClass(false, 'font-semibold text-primary')}>
                      All of {cityName}
                    </Link>
                  )}
                  {/* All of them are in the page; the ones past the first few are only hidden until asked for. */}
                  {sortedAreas.map((a, i) => (
                    <Link key={a.id || a.slug} href={archivePath(city, a.slug)} className={chipClass(a.slug === areaSlug, !showAllAreas && i >= AREA_CHIPS && a.slug !== areaSlug ? 'hidden' : undefined)} aria-current={a.slug === areaSlug ? 'page' : undefined}>
                      {toTitleCase(a.name)}
                      {a.count > 0 && <span className={cn('text-[12px] tabular-nums', a.slug === areaSlug ? 'opacity-70' : 'text-slate-400')}>{a.count}</span>}
                    </Link>
                  ))}
                  {/* Guest houses whose address names no area we list: with these the numbers add up to the city's total. */}
                  {!areaSlug && otherCount > 0 && (
                    <span className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap px-1.5 text-[12.5px] text-slate-500">
                      Other areas <span className="tabular-nums text-slate-400">{otherCount}</span>
                    </span>
                  )}
                  {sortedAreas.length > AREA_CHIPS && (
                    <button
                      type="button"
                      onClick={() => setShowAllAreas((v) => !v)}
                      className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap px-1.5 text-[12.5px] font-semibold text-primary"
                    >
                      {showAllAreas ? 'Less' : `+${sortedAreas.length - AREA_CHIPS}`}
                      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAllAreas ? 'rotate-180' : ''}`} />
                    </button>
                  )}
                </nav>
              )}

              {/* The amenities most guests filter by, one tap each. */}
              <div className="hide-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0">
                {QUICK_AMENITIES.map((a) => {
                  const on = amenities.includes(a.value);
                  return (
                    <button key={a.value} type="button" aria-pressed={on} onClick={() => toggleAmenity(a.value)} className={chipClass(on)}>
                      {on && <Check className="h-3.5 w-3.5" />}
                      {a.label}
                    </button>
                  );
                })}
              </div>

              <AdZone page="archive" at="top" />

              <div>
                {loading && properties.length === 0 ? (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3" aria-busy="true" aria-label="Loading guest houses">
                    {Array.from({ length: 6 }).map((_, i) => (
                      // The card's own shape: a row on a phone, a stacked card from 640px.
                      <div key={i} className="grid grid-cols-[118px_minmax(0,1fr)] gap-3 rounded-[20px] bg-white p-2 ring-1 ring-ink/[0.07] sm:flex sm:flex-col">
                        <div className="min-h-[118px] w-full animate-pulse rounded-[14px] bg-mist sm:aspect-[4/3] sm:min-h-0" />
                        <div className="space-y-2 py-1 sm:px-1.5 sm:pt-3">
                          <div className="h-4 w-4/5 animate-pulse rounded bg-mist" />
                          <div className="h-3 w-1/2 animate-pulse rounded bg-mist" />
                          <div className="h-4 w-1/3 animate-pulse rounded bg-mist" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : properties.length > 0 ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3">
                      {properties.map((property, index) => (
                        <Fragment key={`${property.id}-${index}`}>
                          <PropertyCard property={property} layout="responsive" priority={index < 2} />
                          {feedAds && (index + 1) % feedEvery === 0 && index < properties.length - 1 && (
                            <AdUnitView unit={feedUnits[Math.floor(index / feedEvery) % feedUnits.length]!} className="col-span-full rounded-2xl border border-slate-200 bg-white p-2" />
                          )}
                        </Fragment>
                      ))}
                    </div>

                    {currentPage < totalPages && (
                      <div className="flex justify-center pt-4">
                        <Button
                          variant="outline"
                          onClick={() => setCurrentPage((p) => p + 1)}
                          disabled={isFetchingMore}
                          className="h-12 min-w-[220px] rounded-full border-ink/15 bg-white font-bold text-ink hover:bg-ink hover:text-white"
                        >
                          {isFetchingMore ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Loading…
                            </>
                          ) : (
                            'Show more guest houses'
                          )}
                        </Button>
                      </div>
                    )}
                    {/* Real links to every page, so search engines (and readers) reach all the guest houses. */}
                    {!hasFilters && pageCount > 1 && (
                      <nav aria-label="Pages of results" className="flex flex-wrap items-center justify-center gap-1.5">
                        {startPage > 1 && (
                          <Link href={pageHref(startPage - 1)} rel="prev" prefetch={false} className={chipClass(false)}>
                            Previous
                          </Link>
                        )}
                        {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
                          <Link key={p} href={pageHref(p)} prefetch={false} aria-label={`Page ${p}`} aria-current={p === startPage ? 'page' : undefined} className={chipClass(p === startPage, 'min-w-9 justify-center')}>
                            {p}
                          </Link>
                        ))}
                        {startPage < pageCount && (
                          <Link href={pageHref(startPage + 1)} rel="next" prefetch={false} className={chipClass(false)}>
                            Next
                          </Link>
                        )}
                      </nav>
                    )}
                    <AdZone page="archive" at="bottom" />
                  </div>
                ) : (
                  <div className="rounded-[22px] bg-white px-4 py-12 text-center ring-1 ring-ink/[0.07]">
                    <SlidersHorizontal className="mx-auto mb-3 h-6 w-6 text-slate-400" />
                    <h2 className="text-[16px] font-semibold text-slate-900">
                      {hasFilters ? 'No guest houses match these filters' : error ? 'Guest houses could not be loaded' : 'No guest houses listed here yet'}
                    </h2>
                    <p className="mb-5 mt-1 text-sm text-slate-500">
                      {hasFilters ? 'Try a wider budget or fewer amenities.' : 'Try a nearby area, or see every guest house in the city.'}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {hasFilters && (
                        <Button variant="outline" onClick={clearFilters}>
                          Clear filters
                        </Button>
                      )}
                      {areaSlug && city && (
                        <Button asChild variant="outline">
                          <Link href={archivePath(city)}>All guest houses in {cityName}</Link>
                        </Button>
                      )}
                      {!city && (
                        <Button asChild>
                          <Link href="/dashboard/property/add-property">List your guest house</Link>
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {(sidebar || sidebarAd) && (
              <aside className={cn('w-full shrink-0 space-y-4 lg:w-80 xl:w-[340px]', !sidebar && 'hidden lg:block')}>
                <div className="space-y-3 lg:sticky lg:top-[132px]">
                  {sidebar}
                  <AdZone page="archive" at="sidebar" className="hidden lg:block" />
                </div>
              </aside>
            )}
          </div>
        </div>
      </section>

      {extras}
      <AdZone page="archive" at="after:extras" className="my-6" wrap="container mx-auto px-[var(--gutter)] sm:px-4" />

      {richDescription && (
        <section className="border-t border-slate-200 bg-white py-6">
          <div className="container mx-auto px-3 sm:px-4">
            <div
              className="prose max-w-3xl text-[15.5px] leading-relaxed text-muted-foreground prose-headings:text-foreground prose-a:text-primary"
              dangerouslySetInnerHTML={{ __html: richDescription }}
            />
          </div>
        </section>
      )}
      <AdZone page="archive" at="end" className="my-6" wrap="container mx-auto px-[var(--gutter)] sm:px-4" />
    </div>
  );
}
