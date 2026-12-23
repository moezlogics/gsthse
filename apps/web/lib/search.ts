/*
 * The guest house search, shared by the homepage and every results page: what
 * the address of a results page means, and the address for a search.
 *
 *   /guest-houses/<city>/<area>?priceMin=…&priceMax=…&amenities=…&search=…
 *
 * The path holds what has its own landing page (city, area); price per night,
 * amenities and a keyword go in the query string, and those pages always
 * point their canonical at the clean path.
 */

export const ARCHIVE_ROOT = '/guest-houses';
export const LISTING_ROOT = '/guest-house';
/** The slug of each city's hidden catch-all area: listings whose address names no known area. Never shown or linked. */
export const OTHER_AREAS = 'other-areas';

/** The listing page of a guest house. */
export const listingPath = (slugOrId: string) => `${LISTING_ROOT}/${slugOrId}`;

export interface SearchState {
  citySlug: string;
  areaSlug: string;
  priceMin?: number;
  priceMax?: number;
  amenities?: string[];
  search?: string;
}

export const EMPTY_SEARCH: SearchState = { citySlug: '', areaSlug: '' };

export const toSlug = (t: string) => String(t ?? '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const num = (v: string | null) => {
  const n = Number(v);
  return v && Number.isFinite(n) && n > 0 ? n : undefined;
};

/** What a results page's address asks for. */
export function parseSearch(pathname: string, params?: URLSearchParams | null): SearchState {
  // "/page/2" is how a results page's ?page=2 reaches the server (next.config.ts), not a place.
  const parts = (pathname || '').replace(/\/page\/\d+$/, '').split('/').filter(Boolean);
  const state: SearchState = { ...EMPTY_SEARCH };
  if (parts[0] === ARCHIVE_ROOT.slice(1)) {
    state.citySlug = parts[1] ?? '';
    state.areaSlug = parts[2] ?? '';
  }
  if (params) {
    if (!state.citySlug && params.get('city')) state.citySlug = toSlug(params.get('city')!);
    state.priceMin = num(params.get('priceMin'));
    state.priceMax = num(params.get('priceMax'));
    const a = (params.get('amenities') || '').split(',').map((x) => x.trim()).filter(Boolean);
    state.amenities = a.length ? a : undefined;
    state.search = params.get('search') || undefined;
  }
  return state;
}

/** The results page for a city / area, without filters. */
export function archivePath(citySlug?: string, areaSlug?: string): string {
  if (!citySlug) return ARCHIVE_ROOT;
  return areaSlug ? `${ARCHIVE_ROOT}/${citySlug}/${areaSlug}` : `${ARCHIVE_ROOT}/${citySlug}`;
}

/** The results page for a search. */
export function searchUrl(s: SearchState): string {
  const path = archivePath(s.citySlug, s.citySlug ? s.areaSlug : '');
  const q = new URLSearchParams();
  if (s.priceMin) q.set('priceMin', String(s.priceMin));
  if (s.priceMax) q.set('priceMax', String(s.priceMax));
  if (s.amenities?.length) q.set('amenities', s.amenities.join(','));
  if (s.search?.trim()) q.set('search', s.search.trim());
  const qs = q.toString();
  return qs ? `${path}?${qs}` : path;
}

/** How many of the "more" filters are set — for the Filters button's badge. */
export function extraCount(s: SearchState): number {
  return [s.priceMin || s.priceMax, s.search].filter(Boolean).length + (s.amenities?.length ?? 0);
}

// ── Choices ─────────────────────────────────────────────────────────────

/** Nightly price steps for the price filter. */
export const NIGHT_PRICES = [1_500, 2_000, 2_500, 3_000, 4_000, 5_000, 6_000, 8_000, 10_000, 12_000, 15_000, 20_000, 30_000];

/** Nightly budgets people actually search by. */
export const BUDGET_CHIPS: { key: string; label: string; min?: number; max?: number }[] = [
  { key: 'any', label: 'Any' },
  { key: 'u3', label: 'Under Rs 3,000', max: 3_000 },
  { key: '3-5', label: 'Rs 3,000 – 5,000', min: 3_000, max: 5_000 },
  { key: '5-8', label: 'Rs 5,000 – 8,000', min: 5_000, max: 8_000 },
  { key: '8-15', label: 'Rs 8,000 – 15,000', min: 8_000, max: 15_000 },
  { key: '15+', label: 'Rs 15,000+', min: 15_000 },
];

/** "2,500". */
export function priceLabel(n: number): string {
  return `Rs ${n.toLocaleString('en-PK')}`;
}

export function rangeLabel(min: number | undefined, max: number | undefined, fmt: (n: number) => string, any = 'Any'): string {
  if (min && max) return min === max ? fmt(min) : `${fmt(min)} – ${fmt(max)}`;
  if (min) return `${fmt(min)}+`;
  if (max) return `Up to ${fmt(max)}`;
  return any;
}

/** "Rs 3,500 / night" — or nothing for a listing without a price. */
export function nightly(price?: number | null): string {
  const n = Number(price) || 0;
  return n > 0 ? `Rs ${n.toLocaleString('en-PK')} / night` : '';
}
