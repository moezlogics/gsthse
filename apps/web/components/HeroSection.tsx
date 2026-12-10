'use client'
import { sortCitiesByPopularity } from '@/lib/pk';
import SearchPanel from '@/components/search/SearchPanel';
import { useSiteSettings } from '@/components/SiteSettingsProvider';
import { resolved } from '@/lib/site-settings';
import Image from 'next/image';
import { Check } from 'lucide-react';

/*
 * The top of the homepage: one ink panel with the headline and — on a
 * desktop — the hero photo (Settings → Appearance). The search runs across
 * the foot of the panel, the same panel the results pages use.
 */

interface HeroSectionProps {
  initialCities?: { _id: string; name: string }[];
  /** No longer used: the search suggests places, not listings. */
  initialProperties?: unknown[];
  initialTypes?: string[];
}

const PROMISES = ['See free dates and the total price', 'Book online in a minute', 'No booking fee'];

const HeroSection: React.FC<HeroSectionProps> = ({ initialCities, initialTypes }) => {
  const settings = useSiteSettings();
  const { heroTitle, heroSubtitle, heroImage } = resolved(settings);
  const cityList = sortCitiesByPopularity((initialCities ?? []).map((c) => ({ _id: c._id, name: c.name })));
  const optimise = heroImage && (heroImage.startsWith('/') || heroImage.includes('images.unsplash.com') || heroImage.includes('guesthouse.com.pk'));

  return (
    <section className="relative z-10 px-[var(--gutter)] pt-3 sm:px-4 sm:pt-5">
      <div className="container relative isolate mx-auto overflow-hidden rounded-[28px] bg-ink px-4 pb-4 pt-7 text-white sm:px-8 sm:pb-7 sm:pt-12 lg:px-12 lg:pt-14">

        <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="max-w-2xl pb-1">
            <h1 className="font-display text-[30px] leading-[1.1] text-white sm:text-[44px] lg:text-[52px]">
              {heroTitle}
            </h1>
            <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-white/75 sm:text-[17px]">{heroSubtitle}</p>
            <ul className="mt-4 hidden flex-wrap gap-x-5 gap-y-1.5 text-[13px] font-medium text-white/80 sm:flex">
              {PROMISES.map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-saffron" strokeWidth={3} /> {t}
                </li>
              ))}
            </ul>
          </div>

          {settings.heroImageEnabled !== false && heroImage && (
            <div className="relative hidden lg:block">
              <div className="relative h-[340px] w-full overflow-hidden rounded-[22px] bg-white/10">
                <Image
                  src={heroImage}
                  alt=""
                  fill
                  priority
                  sizes="340px"
                  unoptimized={!optimise}
                  className="object-cover"
                />
              </div>
            </div>
          )}
        </div>

        <SearchPanel variant="hero" initialCities={cityList} initialTypes={initialTypes} defaultCity={settings.defaultCity || 'lahore'} />
      </div>
    </section>
  );
};

export default HeroSection;
