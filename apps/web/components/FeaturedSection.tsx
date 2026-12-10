'use client'
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { propertyApi } from '@/lib/api';
import { mapBackendToFrontendProperty, BackendProperty } from '@/lib/types/property-utils';
import { Property } from '@/lib/data';
import PropertyCard from '@/components/PropertyCard';
import { SectionHeading } from '@/components/SectionHeading';

/*
 * The homepage strip of listings.
 *
 * It had its own private card — a heavier copy of the real one, with a
 * shadow that grew on hover, a black "EXPLORE" pill and the full price
 * spelled out as "Rs. 11,000,000" — and a headline, "Premium Properties
 * Handpicked for You", over what is in fact the eight newest listings. Now it
 * uses the same card as everywhere else and says what it is — the same row
 * as the search results, two columns on a wide screen, one on a phone.
 */

interface FeaturedSectionProps {
  initialProperties?: Property[];
  /** How many to show (Settings → General → Homepage). */
  count?: number;
  title?: string;
  description?: string;
  /** Show only what was passed in (the boosted row): no fetch of the latest when empty. */
  onlyGiven?: boolean;
}

export default function FeaturedSection({ initialProperties, count = 8, title = 'Newly listed', description = 'The latest guest houses on the site', onlyGiven = false }: FeaturedSectionProps) {
  const [properties, setProperties] = useState<Property[]>(initialProperties ?? []);
  const [loading, setLoading] = useState(!initialProperties || initialProperties.length === 0);

  useEffect(() => {
    if (onlyGiven || (initialProperties && initialProperties.length > 0)) return;

    let cancelled = false;
    (async () => {
      try {
        const response = await propertyApi.getAll({ limit: 8 });
        const rows: BackendProperty[] = Array.isArray(response)
          ? response
          : (response as { properties?: BackendProperty[] })?.properties ?? [];
        if (!cancelled) setProperties(rows.map(mapBackendToFrontendProperty).slice(0, 8));
      } catch (error) {
        console.error('Error fetching latest properties:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialProperties, onlyGiven]);

  if (!loading && properties.length === 0) return null;

  return (
    <section className="py-5 sm:py-8">
      <div className="container mx-auto px-3 sm:px-4">
        <SectionHeading
          title={title}
          description={description}
          action={
            <Link
              href="/guest-houses"
              className="inline-flex h-9 items-center gap-1 rounded-full text-[13.5px] font-bold text-primary sm:bg-white sm:px-3.5 sm:text-ink sm:ring-1 sm:ring-ink/10 sm:hover:bg-ink sm:hover:text-white"
            >
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />

        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-[22px] bg-white ring-1 ring-ink/[0.07]" />
            ))}
          </div>
        ) : (
          // A swipeable row on a phone (like a travel app), a grid from tablets up.
          <div className="hide-scrollbar -mx-[var(--gutter)] flex snap-x gap-3 overflow-x-auto px-[var(--gutter)] pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3 xl:grid-cols-4">
            {properties.slice(0, count).map((property, index) => (
              <PropertyCard
                key={property.slug || property.id || `property-${index}`}
                property={property}
                className="w-[82%] shrink-0 snap-start sm:w-auto"
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
