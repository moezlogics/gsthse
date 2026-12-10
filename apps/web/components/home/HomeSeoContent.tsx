import Link from 'next/link';
import { archivePath } from '@/lib/search';
import { toTitleCase } from '@/lib/utils';
import type { CityStory } from '@/components/CityStories';

/*
 * The homepage's reading text, above the FAQs: what the site is, why a guest
 * house, where people go, and what owners get — with links into every city
 * page. Written for people first; it is also what the homepage ranks on.
 */

const TRIP_TYPES = [
  { title: 'Family visits and weddings', text: 'Family rooms, kitchens and parking — and guest houses that welcome families are marked "Family friendly".' },
  { title: 'Hospital stays', text: 'Patients and their attendants often need a room near a hospital for days or weeks. Search the area around the hospital and ask about weekly rates.' },
  { title: 'Business trips', text: 'Quiet rooms with WiFi, breakfast and a work desk in the business districts of Lahore, Islamabad and Karachi.' },
  { title: 'Holidays in the north', text: 'Family-run guest houses in Murree, Swat, Naran, Hunza and Skardu — often with home-cooked meals and help with jeeps and guides.' },
];

export default function HomeSeoContent({ cities }: { cities: CityStory[] }) {
  const shown = cities.filter((c) => c.slug).slice(0, 24);
  return (
    <section className="py-6 sm:py-10" aria-labelledby="about-heading">
      <div className="container mx-auto px-3 sm:px-4">
        <div className="rounded-[28px] bg-white px-5 py-7 ring-1 ring-ink/[0.07] sm:px-10 sm:py-10">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
            <div className="max-w-2xl">
              <h2 id="about-heading" className="font-display text-[22px] leading-tight text-ink sm:text-[28px]">
                Guest houses across Pakistan, with prices up front
              </h2>
              <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-slate-600">
                <p>
                  GuestHouse.com.pk lists guest houses only — in big cities like Lahore, Islamabad and Karachi, and in the hill stations and
                  valleys travellers head to every summer. Each guest house shows its nightly price, real photos, rooms, check-in times,
                  amenities and its place on the map, so you can compare before you call.
                </p>
                <p>
                  When you find one you like, pick your dates on its calendar — it shows the free nights and the total — and send the
                  booking. The owner confirms it, and you pay the guest house directly. There is no booking fee.
                </p>
              </div>

              <h3 className="mt-7 text-[17px] font-bold text-ink">A guest house for every kind of trip</h3>
              <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                {TRIP_TYPES.map((t) => (
                  <div key={t.title}>
                    <dt className="text-[14.5px] font-semibold text-ink">{t.title}</dt>
                    <dd className="mt-1 text-[14px] leading-relaxed text-slate-600">{t.text}</dd>
                  </div>
                ))}
              </dl>

              <h3 className="mt-7 text-[17px] font-bold text-ink">Own a guest house?</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                List it free and take bookings online: guests send a request, you confirm in one tap, and commission is charged only on completed stays. Owners with more than one
                guest house can choose a <Link href="/packages" className="font-semibold text-primary hover:underline">plan</Link> for more
                listings and featured placement.{' '}
                <Link href="/dashboard/property/add-property" className="font-semibold text-primary hover:underline">
                  List your guest house
                </Link>
                .
              </p>
            </div>

            {shown.length > 0 && (
              <nav aria-label="Guest houses by city">
                <h3 className="text-[17px] font-bold text-ink">Guest houses by city</h3>
                <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1">
                  {shown.map((c) => (
                    <li key={c.slug}>
                      <Link
                        href={archivePath(c.slug)}
                        className="flex items-baseline justify-between gap-2 border-b border-ink/[0.06] py-2 text-[14px] text-ink hover:text-primary"
                      >
                        <span className="truncate">Guest houses in {toTitleCase(c.name)}</span>
                        {Number(c.count) > 0 && <span className="shrink-0 text-[12px] text-slate-400">{c.count}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-[13.5px] text-slate-500">
                  New to booking a guest house? Read our{' '}
                  <Link href="/safety-tips" className="font-semibold text-primary hover:underline">
                    tips for booking safely
                  </Link>
                  .
                </p>
              </nav>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
