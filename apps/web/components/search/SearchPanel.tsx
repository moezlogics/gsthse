'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import { areaApi, cityApi, propertyApi } from '@/lib/api';
import { CityPicker } from '@/components/ui/city-picker';
import { sortCitiesByPopularity } from '@/lib/pk';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { cn, toTitleCase } from '@/lib/utils';
import {
  BUDGET_CHIPS,
  EMPTY_SEARCH,
  NIGHT_PRICES,
  extraCount,
  priceLabel,
  rangeLabel,
  searchUrl,
  toSlug,
  type SearchState,
} from '@/lib/search';
import { QUICK_AMENITIES } from '@/lib/property-features';

/*
 * The guest house search — one panel for the homepage and the top of every
 * results page: city, area, nightly budget, amenities and a keyword.
 *
 * hero: the homepage card. bar: the strip above the results — one row on a
 * desktop; on a phone a short row (where, Filters) that opens
 * the whole form in a sheet. Both lead to the same addresses (lib/search).
 */

type City = { _id: string; name: string };
type Place = { id: string; name: string; slug: string; count: number };

const field =
  'h-12 w-full appearance-none rounded-2xl border border-transparent bg-mist pl-3.5 pr-9 text-[14px] font-medium text-ink outline-none transition-colors hover:border-ink/15 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60';

function Select({ label, value, onChange, children, className, disabled }: { label: string; value: string; onChange: (v: string) => void; children: React.ReactNode; className?: string; disabled?: boolean }) {
  return (
    <label className={cn('relative block', className)}>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={field} disabled={disabled} aria-label={label}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    </label>
  );
}

/** Min and max from the same list — a min above the max swaps them. */
function Range({
  label,
  options,
  fmt,
  min,
  max,
  onChange,
}: {
  label: string;
  options: number[];
  fmt: (n: number) => string;
  min?: number;
  max?: number;
  onChange: (min?: number, max?: number) => void;
}) {
  const set = (a?: number, b?: number) => (a && b && a > b ? onChange(b, a) : onChange(a, b));
  return (
    <div>
      <p className="mb-1.5 text-[12.5px] font-semibold text-slate-700">{label}</p>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <Select label={`${label} from`} value={min ? String(min) : ''} onChange={(v) => set(v ? Number(v) : undefined, max)}>
          <option value="">Min</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {fmt(o)}
            </option>
          ))}
        </Select>
        <span className="text-[13px] text-slate-400">to</span>
        <Select label={`${label} to`} value={max ? String(max) : ''} onChange={(v) => set(min, v ? Number(v) : undefined)}>
          <option value="">Max</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {fmt(o)}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}

/** One tap per choice — the phone sheet's way of picking type, budget and size. */
function Chips<T extends string>({
  label,
  options,
  isOn,
  onPick,
}: {
  label: string;
  options: { key: T; label: string }[];
  isOn: (key: T) => boolean;
  onPick: (key: T) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[12.5px] font-semibold text-slate-700">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            aria-pressed={isOn(o.key)}
            onClick={() => onPick(o.key)}
            className={cn(
              'h-9 rounded-full border px-3.5 text-[13px] font-semibold transition-colors',
              isOn(o.key) ? 'border-ink bg-ink text-white' : 'border-ink/10 bg-white text-slate-700 hover:border-ink/25',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Where: an area of the chosen city — typed or picked. */
function LocationPicker({
  places,
  value,
  onChange,
  disabled,
  loading,
}: {
  places: Place[];
  value: string;
  onChange: (slug: string) => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const chosen = places.find((p) => p.slug === value);

  useEffect(() => {
    const close = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return places
      .filter((p) => !term || p.name.toLowerCase().includes(term))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, undefined, { numeric: true }));
  }, [places, q]);

  const pick = (slug: string) => {
    onChange(slug);
    setQ('');
    setOpen(false);
  };

  return (
    <div ref={box} className="relative">
      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        value={open ? q : chosen ? toTitleCase(chosen.name) : ''}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        disabled={disabled}
        placeholder={disabled ? 'Choose a city first' : loading ? 'Loading locations…' : 'Area or neighbourhood'}
        aria-label="Location"
        className="h-12 w-full rounded-2xl border border-transparent bg-mist pl-9 pr-9 text-[14px] font-medium text-ink outline-none transition-colors placeholder:font-normal placeholder:text-slate-400 hover:border-ink/15 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60"
      />
      {value && !open && (
        <button type="button" aria-label="Clear location" onClick={() => pick('')} className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700">
          <X className="h-4 w-4" />
        </button>
      )}
      {open && !disabled && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-[80] max-h-[320px] overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl sm:min-w-[320px]">
          {value && (
            <button type="button" onClick={() => pick('')} className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13.5px] text-primary hover:bg-slate-50">
              All of the city
            </button>
          )}
          {rows.length === 0 && <p className="px-3 py-4 text-center text-[13px] text-slate-400">{loading ? 'Loading…' : 'No area found'}</p>}
          {rows.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => pick(p.slug)}
              className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-slate-50"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-300" />
              <span className="min-w-0 flex-1 truncate text-[13.5px] text-slate-700">{toTitleCase(p.name)}</span>
              {p.count > 0 && <span className="shrink-0 text-[11.5px] tabular-nums text-slate-400">{p.count}</span>}
              {p.slug === value && <Check className="h-4 w-4 shrink-0 text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SearchPanel({
  variant,
  initialCities,
  defaultCity,
  current,
}: {
  variant: 'hero' | 'bar';
  /** Bar: what the results page shows (read from its address by ArchiveSearchBar). */
  current?: SearchState;
  initialCities?: City[];
  /** Kept for callers that still pass it; there is one type. */
  initialTypes?: string[];
  /** Hero: the city to start on (Settings → General → Default city). */
  defaultCity?: string;
}) {
  const router = useRouter();
  const fromUrl = variant === 'bar' ? current ?? null : null;

  const [cities, setCities] = useState<City[]>(initialCities ?? []);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [s, setS] = useState<SearchState>(() => fromUrl ?? { ...EMPTY_SEARCH, citySlug: defaultCity ? toSlug(defaultCity) : '' });
  const [sheet, setSheet] = useState(false);

  // A new results page: the panel shows what it shows.
  const urlKey = fromUrl ? searchUrl(fromUrl) : '';
  useEffect(() => {
    if (fromUrl) setS(fromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey]);

  useEffect(() => {
    if (initialCities?.length) return;
    cityApi
      .getNames()
      .then((c) => setCities(sortCitiesByPopularity((c as City[]).map((x) => ({ _id: x._id, name: x.name })))))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const city = cities.find((c) => toSlug(c.name) === s.citySlug);

  // The city's areas, with how many guest houses each has.
  useEffect(() => {
    if (!city) {
      setPlaces([]);
      return;
    }
    let off = false;
    setLoadingPlaces(true);
    Promise.all([areaApi.getNames(city._id), propertyApi.getLocationStats(city.name).catch(() => null)])
      .then(([names, stats]) => {
        if (off) return;
        const rows = (stats as { locations?: { id: string; count: number }[] } | null)?.locations ?? [];
        const counts = new Map<string, number>(rows.map((l) => [String(l.id), Number(l.count) || 0]));
        setPlaces(
          names.map((a) => ({
            id: a._id,
            name: a.name,
            slug: a.areaSlug || toSlug(a.name),
            count: counts.get(a._id) ?? 0,
          })),
        );
      })
      .catch(() => !off && setPlaces([]))
      .finally(() => !off && setLoadingPlaces(false));
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city?._id, city?.name]);

  const set = (patch: Partial<SearchState>) => setS((prev) => ({ ...prev, ...patch }));
  const go = (next: SearchState = s) => {
    setSheet(false);
    router.push(searchUrl(next));
  };
  const toggleAmenity = (value: string) => {
    const now = new Set(s.amenities ?? []);
    if (now.has(value)) now.delete(value);
    else now.add(value);
    set({ amenities: now.size ? [...now] : undefined });
  };
  const extras = extraCount(s);

  // Typed or picked: "mur" finds Murree.
  const citySelect = (
    <CityPicker
      options={cities.map((c) => ({ value: toSlug(c.name), label: toTitleCase(c.name) }))}
      value={s.citySlug}
      onChange={(v) => set({ citySlug: v, areaSlug: '' })}
      allLabel="All cities"
      placeholder="Search city"
    />
  );
  const location = (
    <LocationPicker places={places} value={s.areaSlug} onChange={(v) => set({ areaSlug: v })} disabled={!s.citySlug} loading={loadingPlaces} />
  );
  const priceRange = (
    <Range label="Price per night (PKR)" options={NIGHT_PRICES} fmt={priceLabel} min={s.priceMin} max={s.priceMax} onChange={(a, b) => set({ priceMin: a, priceMax: b })} />
  );
  const budgetKey =
    BUDGET_CHIPS.find((c) => (c.min ?? undefined) === s.priceMin && (c.max ?? undefined) === s.priceMax)?.key ?? (s.priceMin || s.priceMax ? '' : 'any');
  const budgetChips = (
    <Chips
      label="Budget per night"
      options={BUDGET_CHIPS.map(({ key, label }) => ({ key, label }))}
      isOn={(k) => budgetKey === k}
      onPick={(k) => {
        const c = BUDGET_CHIPS.find((x) => x.key === k)!;
        set({ priceMin: c.min, priceMax: c.max });
      }}
    />
  );
  const amenityChips = (
    <Chips
      label="Amenities"
      options={QUICK_AMENITIES.map((a) => ({ key: a.value, label: a.label }))}
      isOn={(k) => Boolean(s.amenities?.includes(k))}
      onPick={(k) => toggleAmenity(k)}
    />
  );
  const keyword = (
    <div>
      <p className="mb-1.5 text-[12.5px] font-semibold text-slate-700">Keyword</p>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={s.search ?? ''}
          onChange={(e) => set({ search: e.target.value })}
          placeholder="Guest house name, landmark, road…"
          className="h-12 w-full rounded-2xl border border-transparent bg-mist pl-9 pr-3 text-[14px] text-ink outline-none placeholder:text-slate-400 hover:border-ink/15 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
        />
      </div>
    </div>
  );
  const findButton = (label = 'Search', className = '') => (
    <button type="submit" className={cn('btn-shape inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-7 text-[15px] font-bold text-white transition-colors hover:bg-primary/90', className)}>
      <Search className="h-4 w-4" />
      {label}
    </button>
  );
  const clearExtras = () => set({ priceMin: undefined, priceMax: undefined, amenities: undefined, search: undefined });

  /** Every field, stacked — the phone sheet. */
  const fullForm = (
    <div className="space-y-5">
      <div className="grid gap-3">
        <div>
          <p className="mb-1.5 text-[12.5px] font-semibold text-slate-700">City</p>
          {citySelect}
        </div>
        <div>
          <p className="mb-1.5 text-[12.5px] font-semibold text-slate-700">Area</p>
          {location}
        </div>
      </div>
      {budgetChips}
      {amenityChips}
      <details className="group rounded-xl border border-slate-200 px-3 py-2">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-semibold text-slate-700">
          Exact price or a keyword
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-3 space-y-4 pb-1">
          {priceRange}
          {keyword}
        </div>
      </details>
    </div>
  );

  const where = [s.areaSlug ? toTitleCase(places.find((p) => p.slug === s.areaSlug)?.name ?? s.areaSlug.replace(/-/g, ' ')) : '', city ? toTitleCase(city.name) : ''].filter(Boolean).join(', ');

  /** The phone sheet, shared by the homepage and the results pages. */
  const sheetEl = (
    <Sheet open={sheet} onOpenChange={setSheet}>
      <SheetContent side="bottom" className="z-[80] flex h-[90dvh] flex-col gap-0 rounded-t-3xl p-0 lg:hidden [&>button.absolute]:hidden">
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-slate-200" aria-hidden />
        <div className="flex items-center justify-between px-4 pb-2 pt-2">
          <SheetTitle className="font-display text-[18px] font-semibold text-ink">Find a guest house</SheetTitle>
          <button type="button" onClick={() => setSheet(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form
          id="search-sheet"
          onSubmit={(e) => {
            e.preventDefault();
            go();
          }}
          className="flex-1 overflow-y-auto px-4 pb-4 pt-1"
        >
          {fullForm}
        </form>
        <div className="flex gap-2 border-t bg-white px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => setS({ ...EMPTY_SEARCH, citySlug: s.citySlug })} className="h-12 flex-1 rounded-2xl border border-slate-200 text-[14px] font-semibold text-slate-700">
            Clear
          </button>
          <button type="submit" form="search-sheet" className="inline-flex h-12 flex-[2] items-center justify-center gap-2 rounded-2xl bg-primary text-[15px] font-bold text-white">
            <Search className="h-4 w-4" /> Show guest houses
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );

  // ── Homepage card ──
  if (variant === 'hero') {
    return (
      <>
        {/* Phones: one search bar that opens the sheet. */}
        <div className="mt-5 rounded-[22px] bg-white p-2 text-ink shadow-[0_24px_60px_-24px_rgba(0,0,0,0.5)] lg:hidden">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setSheet(true)} className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl bg-mist px-3.5 text-left">
              <MapPin className="h-[18px] w-[18px] shrink-0 text-primary" />
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-semibold text-slate-900">{where || 'Where are you going?'}</span>
                <span className="block truncate text-[11.5px] text-slate-500">
                  {extras ? `${extras} filter${extras > 1 ? 's' : ''}` : 'Area, budget, amenities'}
                </span>
              </span>
              <SlidersHorizontal className="ml-auto h-4 w-4 shrink-0 text-slate-500" />
            </button>
            <button type="button" onClick={() => go()} aria-label="Search" className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary text-white">
              <Search className="h-5 w-5" />
            </button>
          </div>
        </div>
        {sheetEl}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go();
          }}
          className="relative mt-8 hidden rounded-[22px] bg-white p-1.5 text-left text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)] lg:block"
        >
          <div className="grid grid-cols-[1fr_1.4fr_1fr_auto] gap-2 p-2">
            <div>{citySelect}</div>
            <div>{location}</div>
            <Popover>
              <PopoverTrigger asChild>
                <button type="button" className={cn(field, 'truncate text-left', (s.priceMin || s.priceMax) && 'border-primary text-primary')}>
                  {rangeLabel(s.priceMin, s.priceMax, priceLabel, 'Any budget')}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-[360px] space-y-4">
                {budgetChips}
                {priceRange}
              </PopoverContent>
            </Popover>
            {findButton('Search')}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 px-3 pb-2 pt-2.5">
            <span className="pr-1 text-[12.5px] font-semibold text-slate-500">Must have:</span>
            {QUICK_AMENITIES.map((a) => {
              const on = Boolean(s.amenities?.includes(a.value));
              return (
                <button
                  key={a.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleAmenity(a.value)}
                  className={cn('inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12.5px] font-semibold transition-colors', on ? 'bg-ink text-white' : 'bg-mist text-slate-600 hover:bg-ink/10')}
                >
                  {on && <Check className="h-3.5 w-3.5" />}
                  {a.label}
                </button>
              );
            })}
          </div>
        </form>
      </>
    );
  }

  // ── Results pages ──
  return (
    <section className="sticky top-14 z-40 border-b border-ink/[0.06] bg-white/90 backdrop-blur-xl">
      {/* Phone & tablet: where, Filters. */}
      <div className="container mx-auto flex items-center gap-2 px-[var(--gutter)] py-2 sm:px-4 lg:hidden">
        <button type="button" onClick={() => setSheet(true)} className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-mist px-4 text-left ring-1 ring-ink/[0.06]">
          <Search className="h-4 w-4 shrink-0 text-slate-500" />
          <span className="min-w-0">
            <span className={cn('block truncate text-[13.5px] leading-tight', where ? 'font-semibold text-slate-900' : 'text-slate-500')}>{where || 'City or area'}</span>
            <span className="block truncate text-[11px] leading-tight text-slate-500">
              {[
                s.priceMin || s.priceMax ? rangeLabel(s.priceMin, s.priceMax, priceLabel) : 'Any budget',
                s.amenities?.length ? `${s.amenities.length} amenit${s.amenities.length > 1 ? 'ies' : 'y'}` : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </span>
        </button>
        <button type="button" onClick={() => setSheet(true)} className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink text-white" aria-label="Filters">
          <SlidersHorizontal className="h-[18px] w-[18px]" />
          {extras > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-saffron px-1 text-[11px] font-bold text-ink ring-2 ring-white">{extras}</span>}
        </button>
      </div>

      {sheetEl}

      {/* Desktop: one row. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
        className="container mx-auto hidden items-center gap-2 px-4 py-2 lg:flex"
      >
        <div className="w-44 shrink-0">{citySelect}</div>
        <div className="min-w-0 flex-1">{location}</div>
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className={cn(field, 'w-auto max-w-[220px] truncate pr-8 text-left', (s.priceMin || s.priceMax) && 'border-primary text-primary')}>
              {rangeLabel(s.priceMin, s.priceMax, priceLabel, 'Price / night')}
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[360px] space-y-4">
            {budgetChips}
            {priceRange}
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className={cn(field, 'relative w-auto pr-8 text-left', (s.amenities?.length || s.search) && 'border-primary text-primary')}>
              Amenities
              {(s.amenities?.length || s.search) && (
                <span className="ml-1.5 rounded-full bg-primary px-1.5 text-[11px] text-white">{(s.amenities?.length ?? 0) + (s.search ? 1 : 0)}</span>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[380px] space-y-4">
            {amenityChips}
            {keyword}
            {extras > 0 && (
              <button type="button" onClick={clearExtras} className="text-[13px] font-semibold text-slate-500 hover:text-slate-900">
                Clear price, amenities & keyword
              </button>
            )}
          </PopoverContent>
        </Popover>
        {findButton('Search', 'shrink-0 px-5')}
      </form>
    </section>
  );
}
