'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { photoLoader } from '@/lib/img';
import { isPropertyDetail } from '@/lib/routes';
import { cn, toTitleCase } from '@/lib/utils';

/*
 * Cities as round "story" shortcuts — a photo in a ring of the theme colour,
 * the name underneath — the way apps show categories you can tap through.
 * Five fit across a phone and the rest scroll; a desktop shows more. Sorted by popularity (major cities first), then live listings count.
 *
 * Homepage: the ten most popular and a "View all" circle. Results pages: all
 * of them, with the current city highlighted, linking within the same
 * guest house search you are already browsing.
 */

export interface CityStory {
  _id: string;
  name: string;
  slug: string;
  thumbnail?: string;
  image?: string;
  count?: number;
}

const DEFAULT_CITY_IMAGES: Record<string, string> = {
  lahore: '/uploads/cities/lahore.jpg',
  karachi: '/uploads/cities/karachi.jpg',
  islamabad: '/uploads/cities/islamabad.jpg',
  rawalpindi: '/uploads/cities/rawalpindi.jpg',
  faisalabad: '/uploads/cities/faisalabad.jpg',
  faislabad: '/uploads/cities/faisalabad.jpg',
  multan: '/uploads/cities/multan.jpg',
  peshawar: '/uploads/cities/peshawar.jpg',
  quetta: '/uploads/cities/quetta.jpg',
  gujranwala: '/uploads/cities/gujranwala.jpg',
  sialkot: '/uploads/cities/sialkot.jpg',
  hyderabad: '/uploads/cities/hyderabad.jpg',
  bahawalpur: '/uploads/cities/bahawalpur.jpg',
  sargodha: '/uploads/cities/sargodha.jpg',
  sahiwal: '/uploads/cities/sahiwal.jpg',
  abbottabad: '/uploads/cities/abbottabad.jpg',
  sukkur: '/uploads/cities/sukkur.jpg',
};

const imageFor = (c: CityStory) => c.thumbnail || c.image || DEFAULT_CITY_IMAGES[c.name.trim().toLowerCase()] || '';

export default function CityStories({
  cities,
  limit,
  viewAllHref,
  className,
  linkMode = 'all',
}: {
  cities: CityStory[];
  limit?: number;
  viewAllHref?: string;
  className?: string;
  /** Links to /guest-houses/<city>. */
  linkMode?: 'all' | 'follow';
}) {
  const pathname = usePathname() || '';
  const scroller = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  // Arrows appear only when there is more to scroll that way.
  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, cities.length]);

  const page = (dir: 1 | -1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  if (isPropertyDetail(pathname) || cities.length === 0) return null;

  const parts = pathname.split('/').filter(Boolean); // guest-houses / city / …
  const currentCity = parts[0] === 'guest-houses' ? parts[1] : undefined;
  const shown = typeof limit === 'number' ? cities.slice(0, limit) : cities;
  const hrefFor = (slug: string) => `/guest-houses/${slug}`;

  const arrow = 'absolute top-[40px] z-10 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-[0_4px_14px_-4px_rgba(22,32,74,0.3)] ring-1 ring-ink/10 hover:bg-mist sm:grid sm:top-[46px]';

  /* Round city photos with the name (and how many guest houses) under them. */
  return (
    <div className="relative">
      {canPrev && (
        <button type="button" aria-label="Previous cities" onClick={() => page(-1)} className={cn(arrow, '-left-3')}>
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      {canNext && (
        <button type="button" aria-label="More cities" onClick={() => page(1)} className={cn(arrow, '-right-3')}>
          <ChevronRight className="h-5 w-5" />
        </button>
      )}
      <div ref={scroller} onScroll={measure} className={cn('hide-scrollbar -mx-[var(--gutter)] flex snap-x gap-3 overflow-x-auto scroll-smooth px-[var(--gutter)] sm:mx-0 sm:gap-5 sm:px-0', className)}>
        {shown.map((city, i) => {
          const active = currentCity === city.slug;
          const src = imageFor(city);
          return (
            <Link
              key={city._id}
              href={hrefFor(city.slug)}
              aria-current={active ? 'page' : undefined}
              className="group flex w-[76px] shrink-0 snap-start flex-col items-center gap-2 py-1 sm:w-[92px]"
            >
              <span
                className={cn(
                  'relative block h-[72px] w-[72px] overflow-hidden rounded-full bg-mist ring-2 ring-offset-2 ring-offset-[var(--app-bg)] transition-shadow sm:h-[84px] sm:w-[84px]',
                  active ? 'ring-primary' : 'ring-transparent group-hover:ring-ink/15',
                )}
              >
                {src ? (
                  <Image src={src} loader={photoLoader} alt="" fill sizes="88px" className="object-cover" priority={i < 6} />
                ) : (
                  <span className="absolute inset-0 grid place-items-center bg-ink text-[22px] font-bold text-white">
                    {city.name.trim().charAt(0).toUpperCase()}
                  </span>
                )}
              </span>
              <span className="flex max-w-full flex-col items-center leading-tight">
                <span className={cn('max-w-full truncate text-[13px] font-semibold', active ? 'text-primary' : 'text-ink')}>{toTitleCase(city.name)}</span>
                {Number(city.count) > 0 && <span className="text-[11.5px] text-slate-500">{city.count} listed</span>}
              </span>
            </Link>
          );
        })}

        {viewAllHref && (
          <Link href={viewAllHref} className="group flex w-[76px] shrink-0 snap-start flex-col items-center gap-2 py-1 sm:w-[92px]">
            <span className="grid h-[72px] w-[72px] place-items-center rounded-full border border-dashed border-ink/25 bg-white text-ink group-hover:border-primary group-hover:text-primary sm:h-[84px] sm:w-[84px]">
              <ArrowRight className="h-5 w-5" />
            </span>
            <span className="text-[13px] font-semibold text-ink">All cities</span>
          </Link>
        )}
      </div>
    </div>
  );
}

/** The results pages' strip: every city, under the header, hidden on a listing's own page. */
export function CityStoriesBar({ cities }: { cities: CityStory[] }) {
  const pathname = usePathname() || '';
  if (isPropertyDetail(pathname) || cities.length === 0) return null;
  return (
    <div className="border-b border-slate-200/70 bg-white">
      <div className="container mx-auto px-4 py-2">
        <CityStories cities={cities} linkMode="follow" />
      </div>
    </div>
  );
}
