import Link from 'next/link';
import StaticPageView from '@/components/StaticPageView';
import { getSiteName } from '@/lib/site-settings.server';

/*
 * About. The text is edited in Dashboard → Static Pages (slug "about"); the
 * copy below is shown only until that page exists, so /about is never empty.
 */

export default async function AboutPage() {
  const site = await getSiteName();
  return (
    <StaticPageView
      slug="about"
      title={`About ${site}`}
      fallback={
        <>
          <p className="mt-3 text-[17px] leading-relaxed text-slate-600">
            {site} is Pakistan&apos;s guest house directory — guest houses and nothing else. Owners list
            their guest houses with photos, rooms, nightly prices and amenities, and travellers contact
            them directly by phone or WhatsApp, without signing up and without a booking fee.
          </p>

          <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-slate-700">
            <section>
              <h2 className="text-lg font-bold text-slate-900">What you will find here</h2>
              <p className="mt-2">
                Guest houses in Lahore, Islamabad, Karachi, Rawalpindi, Murree, Peshawar, Multan and
                other cities, searchable by city, area, nightly budget and amenities — family friendly,
                parking, WiFi, breakfast, power backup and more.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">How listings work</h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-slate-400">
                <li>Every guest house is checked before it goes live.</li>
                <li>Each listing shows its nightly price, rooms, check-in times, amenities and map pin.</li>
                <li>A guest house that is temporarily closed is marked so, and its contact details are hidden.</li>
                <li>Anything that looks wrong can be reported from the listing page, and we look at every report.</li>
              </ul>
              <p className="mt-3 text-slate-600">
                We are a directory, not a party to your booking. Confirm the room, dates and price with the
                guest house before you travel, and avoid large advances to accounts you cannot verify.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">For guest house owners</h2>
              <p className="mt-2">
                Create an account and list your guest house; the first listing is free and we take no
                commission on your bookings. Owners with more than one guest house can choose a{' '}
                <Link href="/packages" className="font-medium text-primary hover:underline">
                  package
                </Link>{' '}
                for more listings and featured placement.
              </p>
            </section>
          </div>
        </>
      }
    />
  );
}
