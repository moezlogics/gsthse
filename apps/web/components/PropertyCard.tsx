'use client'
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { photoLoader } from '@/lib/img';
import { BedDouble, Camera, MapPin, Phone, Play, Users } from 'lucide-react';
import { Property } from '@/lib/data';
import { cn, toTitleCase } from '@/lib/utils';
import { useImpression } from '@/components/analytics/impression';
import VerifiedBadge from '@/components/VerifiedBadge';
import { trackContact } from '@/lib/analytics';
import { useSiteSettings } from '@/components/SiteSettingsProvider';
import { resolved, waDigits } from '@/lib/site-settings';
import { listingPath } from '@/lib/search';

/*
 * The one guest house card — results, homepage and "more like this".
 *
 * Two shapes from the same markup:
 *   layout="responsive" (results pages): on a phone a compact row — photo on
 *     the left, name, place, price and rooms on the right, Call / WhatsApp
 *     across the foot — so a screen shows three or four guest houses, not
 *     one; from 640px up it stacks into a grid card.
 *   layout="stack" (swipe rows, carousels): always the grid card.
 *
 * The whole card is one real <Link>; the two contact buttons sit above it
 * and count the enquiry.
 */

interface PropertyCardProps {
  property: Property;
  layout?: 'responsive' | 'stack';
  className?: string;
  /** Load the photo eagerly (first cards above the fold). */
  priority?: boolean;
  /** @deprecated */
  hideActions?: boolean;
  /** @deprecated */
  variant?: 'list' | 'grid';
}

function postedAgo(iso?: string): string {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const hours = Math.floor((Date.now() - then) / 3_600_000);
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={cn('fill-current', className)} aria-hidden>
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.79a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88zm8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.42z" />
  </svg>
);

const PropertyCard = ({ property, layout = 'stack', className, priority }: PropertyCardProps) => {
  const ref = useImpression<HTMLElement>(property.id);
  const href = listingPath(property.slug);
  // Responsive cards are rows below 640px; `row` prefixes the phone-only classes.
  const responsive = layout === 'responsive';

  const hasVideo = Boolean(property.videoUrl || property.videoPosterUrl);
  const realImage = property.image || '';
  // A photo whose file is missing on the server shows the "No photo" tile, not a broken image.
  const [broken, setBroken] = useState(false);
  const poster = broken ? '' : property.videoPosterUrl || realImage;
  const isVideoPrimary = Boolean(property.isVideoThumbnail || (hasVideo && !realImage));
  const rawVideoUrl = property.videoUrl || '';

  // Closed for now: stays in the lists for a while, but must not look open.
  const closed = property.availability === 'rented';
  const price = Number(property.price) || 0;
  const place = [property.areaName || property.location, property.city]
    .filter(Boolean)
    .map((part) => toTitleCase(String(part)))
    .filter((part, i, all) => all.findIndex((p) => p.toLowerCase() === part.toLowerCase()) === i)
    .join(', ');
  const photos = property.photoCount ?? 0;
  const ago = postedAgo(property.postedAt);
  const guests = Number(property.maxGuests) || 0;
  const amenities = (property.features ?? []).filter(Boolean);

  const site = resolved(useSiteSettings());
  const phone = property.contactNumber || site.phone;
  const rawWhatsApp = property.whatsappNumber || property.contactNumber || site.whatsapp;
  const whatsapp = rawWhatsApp ? waDigits(rawWhatsApp) : '';
  const phoneHref = phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '';
  const waText = encodeURIComponent(
    `Assalam o Alaikum, I found your guest house on GuestHouse.com.pk and would like to check availability: ${property.name} (${process.env.NEXT_PUBLIC_BASE_URL || 'https://guesthouse.com.pk'}${href})`,
  );
  const waUrl = whatsapp ? `https://wa.me/${whatsapp}?text=${waText}` : '';

  const priceLine =
    price > 0 ? (
      <p className="flex items-baseline gap-1 text-ink">
        <span className="text-[12px] font-semibold text-slate-500">Rs</span>
        <span className={cn('font-bold leading-none tracking-tight', responsive ? 'text-[16px] sm:text-[18px]' : 'text-[18px]')}>
          {price.toLocaleString('en-PK')}
        </span>
        <span className="text-[12px] text-slate-500">/ night</span>
      </p>
    ) : (
      <p className="text-[13px] font-semibold text-slate-500">Ask for rates</p>
    );

  const facts = (
    <span className="flex shrink-0 items-center gap-2.5 text-[12.5px] text-slate-600">
      {property.bedrooms > 0 && (
        <span className="inline-flex items-center gap-1" title={`${property.bedrooms} rooms`}>
          <BedDouble className="h-3.5 w-3.5 text-slate-400" />
          {property.bedrooms}
          <span className={cn(responsive && 'max-sm:hidden')}>{property.bedrooms === 1 ? 'room' : 'rooms'}</span>
        </span>
      )}
      {guests > 0 && (
        <span className="inline-flex items-center gap-1" title={`Up to ${guests} guests`}>
          <Users className="h-3.5 w-3.5 text-slate-400" />
          {guests}
        </span>
      )}
    </span>
  );

  return (
    <article
      ref={ref}
      className={cn(
        'group relative rounded-[20px] bg-white p-2 ring-1 ring-ink/[0.07] transition-[box-shadow,transform] duration-200 hover:shadow-[0_16px_36px_-20px_rgba(22,32,74,0.45)]',
        responsive ? 'grid grid-cols-[minmax(0,118px)_minmax(0,1fr)] gap-x-3 gap-y-2 sm:flex sm:flex-col sm:gap-0' : 'flex flex-col',
        closed && 'opacity-75',
        className,
      )}
    >
      <Link href={href} className="absolute inset-0 z-10 rounded-[20px]" aria-label={property.name} />

      {/* ── Photo ── */}
      <div
        className={cn(
          'relative w-full overflow-hidden rounded-[14px] bg-mist',
          responsive ? 'h-full min-h-[118px] sm:aspect-[4/3] sm:h-auto sm:min-h-0' : 'aspect-[4/3]',
        )}
      >
        {poster ? (
          <Image
            src={poster}
            loader={photoLoader}
            alt={property.name}
            fill
            priority={priority}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            sizes={responsive ? '(max-width: 639px) 120px, (max-width: 1279px) 50vw, 400px' : '(max-width: 639px) 85vw, (max-width: 1279px) 50vw, 360px'}
            onError={() => setBroken(true)}
          />
        ) : isVideoPrimary && rawVideoUrl ? (
          <video src={`${rawVideoUrl}#t=0.5`} preload="metadata" muted playsInline className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-[11px] text-slate-400">No photo</div>
        )}

        {(closed || property.isFeatured) && (
          <span
            className={cn(
              'pointer-events-none absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10.5px] font-bold shadow-sm',
              closed ? 'bg-ink text-white' : 'bg-saffron text-ink',
            )}
          >
            {closed ? 'Closed' : 'Featured'}
          </span>
        )}

        {isVideoPrimary ? (
          <span className="pointer-events-none absolute bottom-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white">
            <Play className="ml-0.5 h-3 w-3 fill-current" />
          </span>
        ) : (
          (photos > 1 || hasVideo) && (
            <span
              className={cn(
                'pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] font-medium text-white',
                responsive && 'max-sm:hidden',
              )}
            >
              {photos > 1 ? (
                <>
                  <Camera className="h-3 w-3" />
                  {photos}
                </>
              ) : (
                <>
                  <Play className="h-2.5 w-2.5 fill-current" />
                  Video
                </>
              )}
            </span>
          )
        )}
      </div>

      {/* ── Details ── */}
      <div className={cn('flex min-w-0 flex-col gap-1', responsive ? 'py-0.5 pr-1 sm:px-1.5 sm:pb-1 sm:pt-3' : 'px-1.5 pb-1 pt-3')}>
        <div className="flex items-start justify-between gap-2">
          <h3
            className={cn(
              'line-clamp-2 font-semibold leading-snug text-ink group-hover:text-primary',
              responsive ? 'text-[14.5px] sm:text-[15.5px]' : 'text-[15.5px]',
            )}
          >
            {property.name}
          </h3>
          {property.ownerVerified && <VerifiedBadge icon className="mt-0.5 shrink-0" />}
        </div>

        {place && (
          <p className="flex items-center gap-1 text-[12.5px] text-slate-500 sm:text-[13px]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{place}</span>
          </p>
        )}

        {/* Two amenities, the rest as a count — not on the phone row, where space is the point. */}
        {amenities.length > 0 && (
          <ul className={cn('mt-1 flex min-w-0 items-center gap-1 overflow-hidden', responsive && 'max-sm:hidden')}>
            {amenities.slice(0, 2).map((a) => (
              <li key={a} className="max-w-[48%] truncate rounded-full bg-mist px-2 py-0.5 text-[11.5px] font-medium text-slate-600">
                {a.replace(/\s*\(.*?\)\s*/g, '')}
              </li>
            ))}
            {amenities.length > 2 && <li className="shrink-0 text-[11.5px] font-medium text-slate-400">+{amenities.length - 2}</li>}
          </ul>
        )}

        <div
          className={cn(
            'mt-auto flex flex-wrap items-end justify-between gap-x-3 gap-y-1 pt-2',
            responsive ? 'sm:mt-2 sm:border-t sm:border-ink/[0.06] sm:pt-2.5' : 'mt-2 border-t border-ink/[0.06] pt-2.5',
          )}
        >
          {priceLine}
          {facts}
        </div>
        {ago && <p className={cn('text-[11px] text-slate-400', responsive ? 'max-sm:hidden' : 'hidden')}>Listed {ago}</p>}
      </div>

      {/* ── Contact ── */}
      {!closed && (phone || whatsapp) && (
        <div className={cn('relative z-20 grid grid-cols-2 gap-1.5', responsive ? 'col-span-2 sm:mt-2' : 'mt-2')}>
          {phone && (
            <a
              href={phoneHref}
              onClick={() => trackContact(property.id, 'phone')}
              className={cn(
                'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-mist text-[13px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white',
                !whatsapp && 'col-span-2',
              )}
              aria-label={`Call ${property.name}`}
            >
              <Phone className="h-4 w-4" /> Call
            </a>
          )}
          {whatsapp && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackContact(property.id, 'whatsapp')}
              className={cn(
                'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#25D366] text-[13px] font-semibold text-white transition-colors hover:bg-[#1ebe5b]',
                !phone && 'col-span-2',
              )}
              aria-label={`WhatsApp ${property.name}`}
            >
              <WhatsAppIcon className="h-4 w-4" /> WhatsApp
            </a>
          )}
        </div>
      )}
    </article>
  );
};

export default PropertyCard;
