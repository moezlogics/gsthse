import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { getCityStories } from '@/lib/server-api';
import { archivePath } from '@/lib/search';
import { toTitleCase } from '@/lib/utils';
import type { AreaLink } from '@/components/PropertiesListing';

/*
 * Under the results of every guest house archive: answers to what guests ask
 * about the place (with FAQPage structured data), then links to the other
 * cities — internal links that let search engines reach every archive.
 */

export interface FaqItem {
  q: string;
  a: string;
}

/** A city's own questions (city.rentFaq): "Q: ..." / "A: ..." blocks. */
export function parseFaq(text?: string): FaqItem[] {
  return String(text || '')
    .replace(/\r/g, '')
    .split(/\n(?=\s*Q:)/i)
    .map((block) => /^\s*Q:\s*([\s\S]*?)\n\s*A:\s*([\s\S]*)$/i.exec(block))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => ({ q: m[1]!.replace(/\s+/g, ' ').trim(), a: m[2]!.replace(/\s+/g, ' ').trim() }))
    .filter((f) => f.q && f.a);
}

/** The questions for one archive, written from its own numbers. */
export function archiveFaq({
  place,
  cityName,
  total,
  minPrice,
  topAreas,
  own = [],
}: {
  place: string;
  cityName?: string;
  total: number;
  minPrice: number;
  topAreas: AreaLink[];
  /** The city's own questions; with these the page keeps only the live price question of the general ones. */
  own?: FaqItem[];
}): FaqItem[] {
  const rs = (n: number) => `Rs ${n.toLocaleString('en-PK')}`;
  const items: FaqItem[] = [];
  items.push({
    q: `How much does a guest house in ${place} cost per night?`,
    a: minPrice > 0
      ? `Guest houses in ${place} on GuestHouse.com.pk start from ${rs(minPrice)} per night. The price depends on the area, the room and the season — each listing shows its own nightly rate, and the full total is shown before you book.`
      : `Each guest house in ${place} shows its own nightly rate on its page. Prices depend on the area, the room and the season, and the full total is shown before you book.`,
  });
  if (own.length) return [...own, ...items];
  if (total > 0) {
    items.push({
      q: `How many guest houses are listed in ${place}?`,
      a: `${total} guest ${total === 1 ? 'house is' : 'houses are'} listed in ${place} right now, each with photos, amenities, its place on the map and a calendar of free dates.`,
    });
  }
  if (topAreas.length >= 2 && cityName) {
    const names = topAreas.slice(0, 4).map((a) => toTitleCase(a.name));
    items.push({
      q: `Which areas of ${cityName} have the most guest houses?`,
      a: `The areas of ${cityName} with the most guest houses are ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}. Open an area to see only the guest houses there.`,
    });
  }
  items.push({
    q: `How do I book a guest house in ${place}?`,
    a: `Open the guest house you like, choose your dates on its calendar to see the free nights and the total, and send the booking. The owner confirms it (some instantly), and you pay them directly — GuestHouse.com.pk charges guests no booking fee.`,
  });
  items.push({
    q: `Are there family guest houses in ${place}?`,
    a: `Yes. Use the "Family friendly" filter at the top of this page to see only the guest houses that welcome families.`,
  });
  return items;
}

export function ArchiveFaq({ items, title }: { items: FaqItem[]; title: string }) {
  if (!items.length) return null;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return (
    <section className="bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="container mx-auto px-[var(--gutter)] py-8 sm:px-4">
        <h2 className="font-display text-[20px] font-semibold text-ink sm:text-[24px]">{title}</h2>
        <div className="mt-3 max-w-4xl divide-y divide-slate-200">
          {items.map((f) => (
            <details key={f.q} className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-slate-900">
                {f.q}
                <span className="text-slate-400 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-[14px] leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Links to the other cities' guest houses (most popular first). */
export async function CityLinks({ currentSlug }: { currentSlug?: string }) {
  const cities = (await getCityStories()).filter((c: any) => c.slug && c.slug !== currentSlug).slice(0, 24);
  if (!cities.length) return null;
  return (
    <section className="bg-white">
      <div className="container mx-auto px-[var(--gutter)] py-8 sm:px-4">
        <h2 className="font-display text-[20px] font-semibold text-ink sm:text-[24px]">
          {currentSlug ? 'Guest houses in other cities' : 'Guest houses by city'}
        </h2>
        <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3 lg:grid-cols-4">
          {cities.map((c: any) => (
            <li key={c.slug}>
              <Link href={archivePath(c.slug)} className="inline-flex items-center gap-1.5 py-1 text-[14px] text-slate-700 hover:text-primary hover:underline">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                Guest houses in {toTitleCase(c.name)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
