/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'
import BookingWidget from '@/components/booking/BookingWidget';
import { useCallback, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft, Banknote, BedDouble, Check, ChevronRight, Clock, Compass, Home, IdCard, ImageOff, Loader2, MapPin, Phone, Share2, ShieldCheck, Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import api, { propertyApi } from '@/lib/api';
import { mapBackendToFrontendProperty, BackendProperty } from '@/lib/types/property-utils';
import { Property } from '@/lib/data';
import { toast } from 'sonner';
import { cn, toTitleCase } from '@/lib/utils';
import { amountWithSeparators } from '@/lib/pk';
import { cameFrom } from '@/lib/nav-memory';
import { agentDisplayName } from '@/lib/agent';
import { archivePath } from '@/lib/search';
import { trackContact, trackView } from '@/lib/analytics';
import { askForPush, rememberListing } from '@/lib/push-client';
import { maskPhone } from '@/lib/auth-intent';
import { FEATURE_GROUPS } from '@/lib/property-features';
import { resolved, waDigits } from '@/lib/site-settings';
import { useSiteSettings } from '@/components/SiteSettingsProvider';
import dynamic from 'next/dynamic';
import PropertyGallery from '@/components/property/PropertyGallery';
import { AdZone } from '@/components/ads/AdSlot';
import RelatedCarousel from '@/components/property/RelatedCarousel';
import VerifiedBadge from '@/components/VerifiedBadge';
import { ReportButton } from '@/components/property/ReportButton';

const PropertyMap = dynamic(() => import('@/components/PropertyMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[300px] w-full animate-pulse items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-400">
      Loading map…
    </div>
  ),
});

/*
 * The guest house page.
 *
 * Built like a travel app: the photos open the page edge to edge with the
 * price on a strip across their bottom corner (no separate price block to
 * scroll past), then the title, where it is and four fact tiles. Details,
 * description, features grouped the way the add-listing form groups them,
 * and the map follow; the dealer card and the call / WhatsApp buttons stay in
 * view — a sticky card on desktop, a bar along the bottom on a phone.
 *
 * A visitor who lands here straight from Google has no history to go back
 * to, so the page carries its own ways on: a back button that falls back to
 * the home page, a slim bar with back / title / share once the photos scroll
 * away, breadcrumbs, "more in this area / city / type" links, and the
 * similar listings at the end.
 *
 * Temporarily closed guest houses keep their page (it is ranked) but are stamped
 * across the photo, lose their phone number and WhatsApp button, and point
 * the visitor at what is still available.
 */

const SECTIONS = [
  { id: 'overview-section', label: 'Overview' },
  { id: 'features-section', label: 'Amenities' },
  { id: 'location-section', label: 'Location' },
  { id: 'rules-section', label: 'Good to know' },
];


/** A YouTube id from any of the link shapes people paste, or null. */
function youTubeId(url?: string | null): string | null {
  if (!url || !/youtu\.?be/.test(url)) return null;
  const match = /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{6,})/.exec(url);
  return match?.[1] ?? null;
}

const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** The listing's features, sorted into the add-listing form's groups. */
function groupFeatures(features: string[]): { title: string; items: string[] }[] {
  const left = new Set(features);
  const groups: { title: string; items: string[] }[] = [];
  for (const group of FEATURE_GROUPS) {
    const items = group.features.filter((f) => left.has(f));
    if (items.length) {
      items.forEach((f) => left.delete(f));
      const existing = groups.find((g) => g.title === group.title);
      if (existing) existing.items.push(...items);
      else groups.push({ title: group.title, items });
    }
  }
  if (left.size) groups.push({ title: 'Other amenities', items: [...left] });
  return groups;
}

const PropertyDetail = ({ slug, initialProperty }: { slug?: string; initialProperty?: BackendProperty | null }) => {
  const router = useRouter();
  const params = useParams();
  const settings = useSiteSettings();
  const site = resolved(settings);
  const resolvedSlug = (slug || (params?.slug as string) || (params?.id as string))?.trim();

  // The visitor's area unit (header → area unit). Read before any early return.
  const [property, setProperty] = useState<Property | null>(
    initialProperty ? mapBackendToFrontendProperty(initialProperty) : null
  );
  const [backendProperty, setBackendProperty] = useState<BackendProperty | null>(initialProperty || null);
  const [loading, setLoading] = useState(!initialProperty);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState('overview-section');
  const [relatedByArea, setRelatedByArea] = useState<Property[]>([]);
  const [relatedByCity, setRelatedByCity] = useState<Property[]>([]);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [showAllAmenities, setShowAllAmenities] = useState(false);
  const [descriptionOverflows, setDescriptionOverflows] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [showTopBar, setShowTopBar] = useState(false);
  const galleryEndRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  /*
   * Contact hooks, declared above the early returns on purpose: a first render
   * that bailed out ran fewer hooks than the render after the fetch resolved,
   * which is the "Rendered more hooks than during the previous render" crash.
   */
  const [numberShown, setNumberShown] = useState(false);

  /*
   * Guests book online; an owner's number comes with the confirmed booking and
   * questions go to the site's own WhatsApp. Listings the admin owns are the
   * exception: the API sends `publicContact` for those only, and the page shows
   * Call and WhatsApp next to the booking widget so enquiries come straight in.
   */
  const adminContact = ((backendProperty as any)?.publicContact ?? null) as { phone?: string; whatsapp?: string } | null;
  const contactPhone = adminContact?.phone || site.phone;
  const contactWhatsapp = adminContact?.whatsapp || site.whatsapp;
  const showDirectContact = !!adminContact && !!(contactPhone || contactWhatsapp);

  const waLink = useCallback(() => {
    const ask = adminContact ? 'I would like to book this guest house' : 'I have a question about this guest house before booking';
    const message = encodeURIComponent(`Assalam o Alaikum, ${ask}: ${property?.name ?? ''}\nLink: ${window.location.href}`);
    return `https://wa.me/${waDigits(contactWhatsapp)}?text=${message}`;
  }, [property?.name, contactWhatsapp, adminContact]);

  /*
   * One tap for the number, no account. Keeping it out of the rendered markup
   * until somebody asks is what protects it from scrapers, and the tap is a
   * far better enquiry signal than a page view.
   */
  const revealOrDial = useCallback(() => {
    if (!numberShown) {
      setNumberShown(true);
      trackContact(backendProperty?._id, 'phone');
      askForPush('contact');
      return;
    }
    window.location.href = `tel:${contactPhone.replace(/[^\d+]/g, '')}`;
  }, [numberShown, backendProperty?._id, contactPhone]);

  // A Free-plan listing whose month ran out reads like a closed one: the page stays, the contact goes.
  const expired = backendProperty?.status === 'expired';
  const closed = expired || property?.availability === 'rented';
  const closedLabel = expired ? 'Listing expired' : 'Temporarily closed';

  const openWhatsApp = useCallback(() => {
    trackContact(backendProperty?._id, 'whatsapp');
    askForPush('contact');
    window.open(waLink(), '_blank');
  }, [backendProperty?._id, waLink]);

  const share = useCallback(async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: property?.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied');
      }
    } catch {
      // Share sheet dismissed.
    }
  }, [property?.name]);

  /**
   * Back to the page they came from on this site — the same page, scrolled
   * where they left it — else to the listings this one belongs to. Never off
   * the site.
   */
  const goBack = useCallback(
    (fallback = '/guest-houses') => {
      const fromHere = !!cameFrom();
      const sameSite = document.referrer.startsWith(window.location.origin);
      if ((fromHere || sameSite) && window.history.length > 1) router.back();
      else router.push(fallback);
    },
    [router],
  );

  const getTimeAgo = (dateString?: string) => {
    if (!dateString) return 'Recently';
    try {
      const diffInHours = Math.floor((Date.now() - new Date(dateString).getTime()) / 3_600_000);
      if (diffInHours < 1) return 'Just now';
      if (diffInHours < 24) return `${diffInHours} hours ago`;
      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays === 1) return 'Yesterday';
      if (diffInDays < 30) return `${diffInDays} days ago`;
      const diffInMonths = Math.floor(diffInDays / 30);
      if (diffInMonths === 1) return '1 month ago';
      if (diffInMonths < 12) return `${diffInMonths} months ago`;
      return 'Over a year ago';
    } catch {
      return 'Recently';
    }
  };

  const resolvedLat: number | undefined = backendProperty?.latitude ?? (property?.latitude as number | undefined);
  const resolvedLng: number | undefined = backendProperty?.longitude ?? (property?.longitude as number | undefined);
  const hasCoords = !!(resolvedLat && resolvedLng);

  useEffect(() => { setIsMounted(true); }, []);

  // Only offer "Read more" when there is more to read.
  useEffect(() => {
    const el = descriptionRef.current;
    if (el) setDescriptionOverflows(el.scrollHeight > 240);
  }, [property?.description]);

  useEffect(() => {
    if (!tabsRef.current) return;
    const activeTab = tabsRef.current.querySelector(`[data-section="${activeSection}"]`) as HTMLElement | null;
    activeTab?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeSection]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => { if (entry.isIntersecting) setActiveSection(entry.target.id); }),
      { rootMargin: '-140px 0px -50% 0px' }
    );
    const timeout = setTimeout(() => {
      SECTIONS.forEach(({ id }) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    }, 100);

    // The slim top bar (phones) appears once the photos have scrolled away.
    const topBarObserver = new IntersectionObserver(
      ([entry]) => setShowTopBar(!!entry && !entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    if (galleryEndRef.current) topBarObserver.observe(galleryEndRef.current);

    return () => {
      clearTimeout(timeout);
      observer.disconnect();
      topBarObserver.disconnect();
    };
  }, [property]);

  useEffect(() => {
    if (!property) return;
    let cancelled = false;
    const rows = (data: any): BackendProperty[] => (Array.isArray(data) ? data : data?.properties ?? []);
    const area = backendProperty?.area && typeof backendProperty.area === 'object' ? backendProperty.area : null;
    const areaId = property.areaSlug ? area?._id : undefined;
    // Independent lists — fetched together, not one after another.
    Promise.allSettled([
      // The same area (searching for the full address only ever found this listing).
      areaId
        ? propertyApi.getAll({ areaId, purpose: 'rent', limit: 8 })
        : Promise.resolve([]),
      propertyApi.getAll({
        cityName: property.city, purpose: 'rent', limit: 10,
      }),
    ]).then(([areaRes, cityRes]) => {
      if (cancelled) return;
      const areaRows = areaRes.status === 'fulfilled' ? rows(areaRes.value) : [];
      const cityRows = cityRes.status === 'fulfilled' ? rows(cityRes.value) : [];
      const notThis = (p: Property) => p.slug !== resolvedSlug;
      setRelatedByArea(areaRows.map(mapBackendToFrontendProperty).filter(notThis));
      setRelatedByCity(
        cityRows.map(mapBackendToFrontendProperty)
          .filter((p) => notThis(p) && !areaRows.some((a: any) => a.slug === p.slug)),
      );
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [property, resolvedSlug]);

  // One view per visitor per session, counted when the listing is known.
  useEffect(() => {
    trackView(backendProperty?._id);
    // For "new in your area" and price-drop alerts: what this device looks at (kept on the device).
    const a = backendProperty?.area && typeof backendProperty.area === 'object' ? backendProperty.area : null;
    rememberListing({ id: backendProperty?._id, areaId: a?._id, area: a?.name, cityId: a?.city?._id, purpose: backendProperty?.listingType, type: backendProperty?.propertyType });
  }, [backendProperty?._id]);

  // Guest houses have no public host profile page: the host is named, not linked.
  // One we listed ourselves (the site's own account) goes by the guest house's name, not "Admin".
  const ownerName = agentDisplayName(backendProperty?.owner);
  const agentName = /^(admin|dealer)$/i.test(ownerName.trim()) ? (backendProperty?.title ?? '') : ownerName;
  const agentAvatar: string | undefined = backendProperty?.owner?.avatarUrl;

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 120;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await propertyApi.getPropertyBySlug({ slug: resolvedSlug });
        const backendData = data as BackendProperty;
        setProperty(mapBackendToFrontendProperty(backendData));
        setBackendProperty(backendData);
      } catch (err: any) {
        const errorMessage = err.response?.data?.message || err.message || 'Failed to load property';
        setError(errorMessage);
        toast.error('Error', { description: errorMessage });
      } finally {
        setLoading(false);
      }
    };

    if (initialProperty && (initialProperty.slug === resolvedSlug || initialProperty._id === resolvedSlug)) {
      setLoading(false);
      return;
    }
    if (!resolvedSlug) { setError('Property slug is missing'); setLoading(false); return; }
    fetchProperty();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedSlug]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-20 text-center text-slate-500">
        <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-primary" />
        <p className="text-sm">Loading guest house…</p>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="mb-2 text-xl font-bold text-slate-900">Guest house not found</h1>
        <p className="mb-5 text-sm text-slate-500">{error || 'The guest house you are looking for does not exist.'}</p>
        <div className="flex justify-center gap-2">
          <Button variant="outline" onClick={() => router.push('/')}>Home</Button>
          <Button onClick={() => router.push('/guest-houses')}>Browse guest houses</Button>
        </div>
      </div>
    );
  }

  // Real photos only. A listing without any says so.
  const images: string[] = (() => {
    const usable = (url?: string) =>
      url && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/uploads/')) ? url : null;
    const list: string[] = [];
    if (backendProperty) {
      const main = usable(backendProperty.mainPhotoUrl);
      if (main) list.push(main);
      backendProperty.additionalPhotosUrls?.forEach((url) => { const u = usable(url); if (u) list.push(u); });
    }
    return list;
  })();
  const uploadedVideo = backendProperty?.videoUrl && !youTubeId(backendProperty.videoUrl) ? backendProperty.videoUrl : null;
  const youTube = youTubeId(property.videoUrl);

  const priceShort = amountWithSeparators(property.price) || '—';
  const hasPrice = Number(property.price) > 0;
  const cityLabel = toTitleCase(property.city || '');
  // Without a known area, the address — minus the city it ends with, which follows it anyway.
  const areaLabel = toTitleCase(property.areaName || (property.location || '').replace(new RegExp(`[,\\s]*${(property.city || '').replace(/[^a-z ]/gi, '')}\\s*$`, 'i'), ''));
  const place = [areaLabel, cityLabel]
    .filter(Boolean)
    .filter((part, i, all) => all.findIndex((p) => p.toLowerCase() === part.toLowerCase()) === i)
    .join(', ');
  const citySlug = property.citySlug || slugify(property.city || '');
  const featureGroups = groupFeatures(backendProperty?.features ?? []);
  const listingRef = backendProperty?._id ? String(backendProperty._id).slice(-6).toUpperCase() : '';

  const guests = Number(property.maxGuests) || 0;
  const facts = [
    ...(property.bedrooms > 0 ? [{ icon: BedDouble, value: String(property.bedrooms), label: property.bedrooms === 1 ? 'Room' : 'Rooms' }] : []),
    ...(guests > 0 ? [{ icon: Users, value: `${guests}`, label: 'Max guests' }] : []),
    ...(property.checkInTime ? [{ icon: Clock, value: property.checkInTime, label: 'Check-in' }] : []),
    ...(property.checkOutTime ? [{ icon: Clock, value: property.checkOutTime, label: 'Check-out' }] : []),
    { icon: Home, value: 'Guest house', label: 'Stay' },
  ].slice(0, 4);

  const details: { label: string; value: string }[] = [
    ...(hasPrice ? [{ label: 'Price per night', value: `From Rs ${priceShort}` }] : []),
    ...(property.bedrooms > 0 ? [{ label: 'Rooms', value: String(property.bedrooms) }] : []),
    ...(property.bathrooms > 0 ? [{ label: 'Attached baths', value: String(property.bathrooms) }] : []),
    ...(guests > 0 ? [{ label: 'Max guests', value: String(guests) }] : []),
    ...(property.checkInTime ? [{ label: 'Check-in', value: property.checkInTime }] : []),
    ...(property.checkOutTime ? [{ label: 'Check-out', value: property.checkOutTime }] : []),
    { label: 'Address', value: toTitleCase(property.location) },
    { label: 'City', value: cityLabel },
    { label: 'Added', value: getTimeAgo(backendProperty?.createdAt) },
    ...(listingRef ? [{ label: 'Listing ref', value: `#${listingRef}` }] : []),
  ];

  // Ways on for a visitor who arrived straight from search.
  const explore = [
    ...(property.areaSlug && citySlug ? [{ href: archivePath(citySlug, property.areaSlug), label: `Guest houses in ${areaLabel}` }] : []),
    ...(citySlug ? [{ href: archivePath(citySlug), label: `All guest houses in ${cityLabel}` }] : []),
    { href: archivePath(), label: 'Guest houses across Pakistan' },
  ];

  const crumbs = [
    { href: '/', label: 'Home' },
    { href: archivePath(), label: 'Guest Houses' },
    ...(citySlug ? [{ href: archivePath(citySlug), label: cityLabel }] : []),
    ...(property.areaSlug && citySlug ? [{ href: archivePath(citySlug, property.areaSlug), label: areaLabel }] : []),
  ];

  // The page writes its LodgingBusiness data on the server; this is the fallback when it fetched the listing in the browser.
  const jsonLd = !initialProperty ? {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: property.name,
    description: property.description
      ? property.description.replace(/<[^>]*>?/gm, '').substring(0, 300).trim()
      : `${property.name} — guest house in ${toTitleCase(property.location)}, ${cityLabel}`,
    image: images,
    address: { '@type': 'PostalAddress', streetAddress: toTitleCase(property.location), addressLocality: cityLabel, addressCountry: 'PK' },
    ...(hasPrice ? { priceRange: `From PKR ${priceShort} per night` } : {}),
    ...(property.bedrooms > 0 ? { numberOfRooms: property.bedrooms } : {}),
    url: typeof window !== 'undefined' ? window.location.href : '',
  } : null;

  const WaIcon = ({ className = 'h-4 w-4' }: { className?: string }) => (
    <svg className={cn('shrink-0 fill-current', className)} viewBox="0 0 24 24" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );

  const CallButton = ({ full = false, compact = false }: { full?: boolean; compact?: boolean }) => (
    <button
      type="button"
      onClick={revealOrDial}
      className={cn(
        'btn-shape inline-flex min-w-0 items-center justify-center gap-2 rounded-xl bg-primary px-3 font-semibold text-white transition-colors hover:bg-primary/90',
        compact ? 'h-11 text-[14px]' : 'h-12 text-[15px]',
        full && 'w-full',
      )}
    >
      <Phone className="h-4 w-4 shrink-0" />
      <span className="truncate">
        {numberShown
          ? contactPhone
          : compact
            ? 'Call'
            : contactPhone
              ? `Show ${maskPhone(contactPhone)}`
              : 'Show number'}
      </span>
    </button>
  );

  const WhatsAppButton = ({ full = false, compact = false }: { full?: boolean; compact?: boolean }) => (
    <button
      type="button"
      onClick={openWhatsApp}
      className={cn(
        'btn-shape inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-3 font-semibold text-white transition-colors hover:bg-[#1ebe5b]',
        compact ? 'h-11 text-[14px]' : 'h-12 text-[15px]',
        full && 'w-full',
      )}
    >
      <WaIcon />
      WhatsApp
    </button>
  );

  /** Call + WhatsApp under the booking widget — admin-owned listings only. */
  const DirectContact = ({ compact = false }: { compact?: boolean }) => (
    <div className={cn('grid gap-2', contactPhone && contactWhatsapp ? 'grid-cols-2' : 'grid-cols-1')}>
      {contactPhone && (
        <a
          href={`tel:${contactPhone.replace(/[^\d+]/g, '')}`}
          onClick={() => { trackContact(backendProperty?._id, 'phone'); askForPush('contact'); }}
          className={cn('btn-shape inline-flex min-w-0 items-center justify-center gap-2 rounded-xl bg-mist px-3 font-semibold text-ink ring-1 ring-ink/10 transition-colors hover:bg-ink hover:text-white', compact ? 'h-10 text-[13.5px]' : 'h-11 text-[14px]')}
        >
          <Phone className="h-4 w-4 shrink-0" />
          <span className="truncate">{compact ? 'Call' : contactPhone}</span>
        </a>
      )}
      {contactWhatsapp && (
        <button
          type="button"
          onClick={openWhatsApp}
          className={cn('btn-shape inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-3 font-semibold text-white transition-colors hover:bg-[#1ebe5b]', compact ? 'h-10 text-[13.5px]' : 'h-11 text-[14px]')}
        >
          <WaIcon /> WhatsApp
        </button>
      )}
    </div>
  );

  const ClosedNotice = () => (
    <div className="rounded-2xl bg-mist p-4 text-[14px] text-ink">
      <p className="font-semibold">{closedLabel}</p>
      <p className="mt-0.5 text-slate-600">
        {expired
          ? 'This listing has expired and is no longer shown in search, so its contact details are hidden.'
          : 'This guest house is not taking guests right now, so its contact details are hidden.'}
      </p>
      {citySlug && (
        <Link
          href={archivePath(citySlug)}
          className="mt-2 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
        >
          See open guest houses in {cityLabel}
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );

  // Posted by an agency on a plan with the verified badge (or one of its agents).
  const ownerVerified = Boolean((backendProperty as { ownerVerified?: boolean } | null | undefined)?.ownerVerified);

  const AgentCard = () =>
    agentName ? (
      // Who runs the guest house.
      <div className="flex items-center gap-3">
        {agentAvatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={agentAvatar} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-[16px] font-semibold text-white">
            {agentName.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-medium text-slate-400">Hosted by</span>
          <span className="flex min-w-0 items-center gap-1">
            <span className="truncate text-[14.5px] font-semibold text-ink">{agentName}</span>
            {ownerVerified && <VerifiedBadge icon />}
          </span>
          {ownerVerified && <span className="block text-[11.5px] font-medium text-sky-700">Verified host</span>}
        </span>
      </div>
    ) : null;

  const related = [
    {
      list: relatedByArea,
      title: `More guest houses in ${areaLabel || toTitleCase(property.location)}`,
      href: property.areaSlug && citySlug ? archivePath(citySlug, property.areaSlug) : null,
    },
    {
      list: relatedByCity,
      title: `Other guest houses in ${cityLabel}`,
      href: citySlug ? archivePath(citySlug) : null,
    },
  ];

  const allAmenities = featureGroups.flatMap((g) => g.items);
  const AMENITY_PREVIEW = 10;

  // What a guest should know before they travel — written from the listing's own times.
  const goodToKnow: { icon: typeof Clock; title: string; text: string }[] = [
    {
      icon: Clock,
      title: 'Check-in and check-out',
      text:
        property.checkInTime || property.checkOutTime
          ? [property.checkInTime && `Check-in from ${property.checkInTime}`, property.checkOutTime && `check-out by ${property.checkOutTime}`].filter(Boolean).join(', ') + '. Ask the host if you need to arrive early or leave late.'
          : 'The owner shares check-in and check-out times with your confirmed booking.',
    },
    { icon: IdCard, title: 'Bring your ID', text: 'Carry your CNIC (or passport). Most guest houses ask for it at check-in; couples may be asked for a Nikahnama.' },
    { icon: Banknote, title: 'Paying', text: 'Book online and pay nothing now. Once the owner confirms, you pay them directly — at the guest house, or an advance to the account shown on your booking.' },
  ];

  const sectionTitle = 'text-[19px] font-bold tracking-tight text-ink sm:text-[21px]';

  return (
    <div className="max-w-full pb-28 lg:pb-12">
      {isMounted && jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}

      {/* Phones: slim bar once the photos have scrolled away (the site header is hidden here). */}
      <div
        className={cn(
          'fixed inset-x-0 top-0 z-40 border-b border-ink/[0.06] bg-white/95 backdrop-blur-xl transition-transform duration-200 md:hidden',
          showTopBar ? 'translate-y-0' : '-translate-y-full',
        )}
      >
        <div className="flex h-12 items-center gap-2 px-2">
          <button type="button" onClick={() => goBack(archivePath(citySlug))} aria-label="Back" className="grid h-9 w-9 place-items-center rounded-full text-ink hover:bg-mist">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold text-ink">{property.name}</p>
            <p className="truncate text-[11.5px] text-slate-500">{hasPrice ? `Rs ${priceShort} / night` : place}</p>
          </div>
          <button type="button" onClick={share} aria-label="Share" className="grid h-9 w-9 place-items-center rounded-full text-ink hover:bg-mist">
            <Share2 className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      <div className="container container-flush mx-auto md:px-4">
        {/* ── Photos ── */}
        <div className="md:pt-1">
          {images.length > 0 || uploadedVideo ? (
            <PropertyGallery
              images={images}
              title={property.name}
              place={[property.areaName ? areaLabel : '', cityLabel].filter((p) => p && !property.name.toLowerCase().includes(p.toLowerCase())).join(', ')}
              videoUrl={uploadedVideo}
              videoPoster={backendProperty?.videoPosterUrl ?? null}
              closedLabel={closed ? closedLabel : null}
              featured={!closed && Boolean(property.isFeatured)}
            />
          ) : (
            <div className="relative flex aspect-[5/3] flex-col items-center justify-center gap-2 bg-mist text-slate-400 md:aspect-auto md:h-[320px] md:rounded-[24px]">
              <button
                type="button"
                onClick={() => goBack(archivePath(citySlug))}
                className="absolute left-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-white text-ink shadow-md md:hidden"
                aria-label="Back"
              >
                <ArrowLeft className="h-5 w-5" strokeWidth={2.5} />
              </button>
              <ImageOff className="h-8 w-8" />
              <span className="text-sm">No photos uploaded for this guest house yet</span>
              {closed && <span className="mt-1 rounded-full bg-ink px-3 py-1 text-sm font-bold text-white">{closedLabel}</span>}
            </div>
          )}
        </div>
        <div ref={galleryEndRef} aria-hidden />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
          {/* ── Main column ── */}
          <div className="min-w-0">
            {/* Title, place, the stay in one line */}
            <header id="overview-section" className="relative z-10 -mt-5 scroll-mt-32 rounded-t-[26px] bg-white px-[var(--gutter)] pb-5 pt-5 md:mt-5 md:rounded-[24px] md:px-6 md:pt-6 md:ring-1 md:ring-ink/[0.07]">
              {/* Phones: where this sits, as links — the only navigation a visitor from Google has. */}
              <nav aria-label="Breadcrumb" className="hide-scrollbar -mx-1 mb-3 flex items-center gap-1 overflow-x-auto px-1 text-[12px] text-slate-500 md:hidden">
                {crumbs.map((c, i) => (
                  <span key={c.href} className="flex shrink-0 items-center gap-1">
                    {i > 0 && <ChevronRight className="h-3 w-3 text-slate-300" />}
                    <Link href={c.href} className="hover:text-primary">{c.label}</Link>
                  </span>
                ))}
              </nav>

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-[24px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">{property.name}</h1>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-slate-600">
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <MapPin className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate">{place}</span>
                    </span>
                    {hasCoords && (
                      <button type="button" onClick={() => scrollToSection('location-section')} className="font-semibold text-primary underline-offset-2 hover:underline">
                        Show on map
                      </button>
                    )}
                    {ownerVerified && <VerifiedBadge className="px-1.5 text-[11px]" />}
                  </p>
                </div>
                <button type="button" onClick={share} aria-label="Share" className="hidden h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold text-ink ring-1 ring-ink/10 hover:bg-mist md:inline-flex">
                  <Share2 className="h-4 w-4" /> Share
                </button>
              </div>

              {/* Rooms · guests · check-in · check-out — one quiet line, not four tiles. */}
              {facts.length > 0 && (
                <ul className="mt-4 grid grid-cols-2 gap-y-3 border-y border-ink/[0.06] py-3.5 sm:flex sm:flex-wrap sm:gap-x-0 sm:divide-x sm:divide-ink/[0.08]">
                  {facts.map(({ icon: Icon, value, label }) => (
                    <li key={label} className="flex min-w-0 items-center gap-2.5 sm:px-5 sm:first:pl-0">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mist text-primary">
                        <Icon className="h-[17px] w-[17px]" />
                      </span>
                      <span className="min-w-0 leading-tight">
                        <span className="block truncate text-[14px] font-semibold text-ink">{value}</span>
                        <span className="block text-[12px] text-slate-500">{label}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Phones: the price, right under the facts (the sidebar card is desktop-only). */}
              <div className="mt-4 flex items-end justify-between gap-3 lg:hidden">
                <p className="text-ink">
                  {hasPrice ? (
                    <>
                      <span className="text-[13px] text-slate-500">From </span>
                      <span className="text-[24px] font-bold tracking-tight">Rs {priceShort}</span>
                      <span className="text-[13px] text-slate-500"> / night</span>
                    </>
                  ) : (
                    <span className="text-[15px] font-semibold">Price on request</span>
                  )}
                </p>
                <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-emerald-700">
                  <ShieldCheck className="h-4 w-4" /> No booking fee
                </span>
              </div>
              {closed && (
                <div className="mt-4 lg:hidden">
                  <ClosedNotice />
                </div>
              )}
            </header>

            {/* Desktop: jump to a part of the page. */}
            <nav
              ref={tabsRef}
              aria-label="On this page"
              className="sticky top-14 z-20 mt-3 hidden gap-1 rounded-full bg-white/90 p-1 ring-1 ring-ink/[0.07] backdrop-blur-xl md:flex"
            >
              {SECTIONS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  data-section={id}
                  onClick={() => scrollToSection(id)}
                  className={cn(
                    'h-9 rounded-full px-4 text-[13.5px] font-semibold transition-colors',
                    activeSection === id ? 'bg-ink text-white' : 'text-slate-600 hover:text-ink',
                  )}
                >
                  {label}
                </button>
              ))}
            </nav>

            <AdZone page="listing" at="after:summary" className="px-2 md:mt-3 md:px-0" />

            {/* One white panel, sections divided by hairlines. */}
            <div className="mt-2 divide-y divide-ink/[0.06] bg-white px-[var(--gutter)] md:mt-3 md:rounded-[24px] md:px-6 md:ring-1 md:ring-ink/[0.07]">
              {/* About */}
              <section className="py-6">
                <h2 className={sectionTitle}>About this guest house</h2>
                <div className={cn('relative mt-3', !isDescriptionExpanded && descriptionOverflows && 'max-h-[220px] overflow-hidden')}>
                  <div
                    ref={descriptionRef}
                    className="prose prose-sm max-w-none text-[15px] leading-relaxed text-slate-700 prose-headings:text-ink prose-a:text-primary"
                    dangerouslySetInnerHTML={{ __html: property.description || `Guest house in ${toTitleCase(property.location)}, ${cityLabel}.` }}
                  />
                  {!isDescriptionExpanded && descriptionOverflows && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" />}
                </div>
                {descriptionOverflows && (
                  <button type="button" className="mt-3 text-[14px] font-semibold text-ink underline underline-offset-4 hover:text-primary" onClick={() => setIsDescriptionExpanded((v) => !v)}>
                    {isDescriptionExpanded ? 'Show less' : 'Read more'}
                  </button>
                )}
              </section>

              {/* Amenities */}
              <section id="features-section" className="scroll-mt-32 py-6">
                <h2 className={sectionTitle}>What this place offers</h2>
                {allAmenities.length > 0 ? (
                  <>
                    {!showAllAmenities ? (
                      <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                        {allAmenities.slice(0, AMENITY_PREVIEW).map((item) => (
                          <li key={item} className="flex items-start gap-3 text-[14.5px] text-ink">
                            <Check className="mt-0.5 h-[18px] w-[18px] shrink-0 text-primary" strokeWidth={2.5} />
                            {item}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="mt-4 space-y-5">
                        {featureGroups.map(({ title, items }) => (
                          <div key={title}>
                            <p className="mb-2.5 text-[13px] font-semibold text-slate-500">{title}</p>
                            <ul className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                              {items.map((item) => (
                                <li key={item} className="flex items-start gap-3 text-[14.5px] text-ink">
                                  <Check className="mt-0.5 h-[18px] w-[18px] shrink-0 text-primary" strokeWidth={2.5} />
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                    {allAmenities.length > AMENITY_PREVIEW && (
                      <button
                        type="button"
                        onClick={() => setShowAllAmenities((v) => !v)}
                        className="mt-5 h-11 rounded-xl px-5 text-[14px] font-semibold text-ink ring-1 ring-ink/15 hover:bg-mist"
                      >
                        {showAllAmenities ? 'Show fewer' : `Show all ${allAmenities.length} amenities`}
                      </button>
                    )}
                  </>
                ) : (
                  <p className="mt-3 text-[14px] text-slate-500">The owner has not listed the amenities yet — ask us on WhatsApp before you book.</p>
                )}
              </section>

              {/* Stay details */}
              <section className="py-6">
                <h2 className={sectionTitle}>Stay details</h2>
                <dl className="mt-3 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  {details.map(({ label, value }) => (
                    <div key={label} className="flex items-baseline justify-between gap-4 border-b border-ink/[0.06] py-2.5">
                      <dt className="text-[13.5px] text-slate-500">{label}</dt>
                      <dd className="truncate text-right text-[14px] font-semibold text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              {/* A YouTube link (uploaded videos play in the gallery above). */}
              {youTube && (
                <section id="video-section" className="scroll-mt-32 py-6">
                  <h2 className={sectionTitle}>Video tour</h2>
                  <div className="relative mt-3 aspect-video overflow-hidden rounded-2xl bg-mist">
                    <iframe
                      src={`https://www.youtube.com/embed/${youTube}`}
                      title={`${property.name} — video`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                      className="absolute inset-0 h-full w-full border-0"
                    />
                  </div>
                </section>
              )}

              {/* Location */}
              <section id="location-section" className="scroll-mt-32 py-6">
                <h2 className={sectionTitle}>Where you&apos;ll be</h2>
                <p className="mt-1.5 flex items-center gap-1.5 text-[14px] text-slate-600">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {[toTitleCase(property.location), place].filter((v, i, a) => v && a.indexOf(v) === i).join(' · ')}
                </p>
                {hasCoords ? (
                  <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-ink/[0.07]">
                    <PropertyMap latitude={resolvedLat!} longitude={resolvedLng!} title={property.name} />
                  </div>
                ) : (
                  <p className="mt-3 text-[14px] text-slate-500">The exact location has not been pinned on the map — ask the host for directions.</p>
                )}
              </section>

              {/* Good to know */}
              <section id="rules-section" className="scroll-mt-32 py-6">
                <h2 className={sectionTitle}>Good to know</h2>
                <ul className="mt-4 grid gap-4 sm:grid-cols-3">
                  {goodToKnow.map(({ icon: Icon, title, text }) => (
                    <li key={title}>
                      <Icon className="h-5 w-5 text-primary" />
                      <p className="mt-2 text-[14.5px] font-semibold text-ink">{title}</p>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-slate-600">{text}</p>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Phones: who runs it, and report. */}
              <section className="space-y-3 py-6 lg:hidden">
                <AgentCard />
                <ReportButton type="listing" propertyId={backendProperty?._id} label="Report this listing" />
              </section>
            </div>

            <AdZone page="listing" at="after:location" className="mt-3" />

            {/* Ways on */}
            {explore.length > 0 && (
              <nav aria-label="Explore" className="mt-4 flex flex-wrap gap-2 px-[var(--gutter)] md:px-0">
                <span className="inline-flex items-center gap-1.5 pr-1 text-[13px] font-semibold text-slate-500">
                  <Compass className="h-4 w-4 text-primary" /> Explore
                </span>
                {explore.map(({ href, label }) => (
                  <Link key={href} href={href} className="inline-flex h-9 items-center rounded-full bg-white px-3.5 text-[13px] font-medium text-ink ring-1 ring-ink/10 hover:bg-ink hover:text-white">
                    {label}
                  </Link>
                ))}
              </nav>
            )}
          </div>

          {/* ── Booking card (desktop) ── */}
          <aside className="hidden lg:block">
            <div className="sticky top-[76px] mt-5 space-y-3">
              <div className="rounded-[24px] bg-white p-5 shadow-[0_24px_50px_-30px_rgba(22,32,74,0.45)] ring-1 ring-ink/[0.07]">
                {closed ? (
                  <ClosedNotice />
                ) : backendProperty?._id ? (
                  <>
                    <BookingWidget variant="card" propertyId={String(backendProperty._id)} slug={String(backendProperty.slug || resolvedSlug)} price={Number(backendProperty.price) || 0} />
                    {showDirectContact ? (
                      <div className="mt-4 border-t border-ink/[0.06] pt-4">
                        <p className="mb-2 text-center text-[13px] font-medium text-slate-500">Or call or WhatsApp to book</p>
                        <DirectContact />
                      </div>
                    ) : (
                      <button type="button" onClick={openWhatsApp} className="mt-3 inline-flex w-full items-center justify-center gap-1.5 text-[13px] font-semibold text-slate-600 hover:text-primary">
                        <WaIcon className="h-4 w-4 text-[#25D366]" /> Questions before booking? WhatsApp us
                      </button>
                    )}
                  </>
                ) : null}
                {agentName && (
                  <div className="mt-4 border-t border-ink/[0.06] pt-4">
                    <AgentCard />
                  </div>
                )}
              </div>
              <div className="px-2">
                <ReportButton type="listing" propertyId={backendProperty?._id} label="Report this listing" />
              </div>
              <AdZone page="listing" at="sidebar" />
            </div>
          </aside>
        </div>

        <AdZone page="listing" at="before:similar" className="mt-6 px-[var(--gutter)] md:px-0" />

        {/* ── Similar guest houses ── */}
        {related.map(({ list, title, href }) =>
          list.length > 0 ? (
            <section key={title} className="mt-8 px-[var(--gutter)] md:px-0">
              <div className="mb-4 flex items-end justify-between gap-4">
                <h2 className={sectionTitle}>{title}</h2>
                {href && (
                  <Link href={href} className="shrink-0 text-[13.5px] font-semibold text-primary hover:underline">
                    View all
                  </Link>
                )}
              </div>
              <RelatedCarousel items={list.slice(0, 10)} />
            </section>
          ) : null,
        )}
      </div>

      {/* The phone bar is taller with Call / WhatsApp: keep the footer's last line clear of it. */}
      {showDirectContact && !closed && <style>{'@media (max-width: 1023px) { body { padding-bottom: 56px; } }'}</style>}

      {/* Phones: contact always in reach. Gone once the guest house is closed. */}
      <div className="fixed inset-x-3 bottom-[max(0.6rem,env(safe-area-inset-bottom))] z-50 rounded-[22px] bg-white/95 px-3 py-2.5 shadow-[0_18px_40px_-14px_rgba(22,32,74,0.55)] ring-1 ring-ink/10 backdrop-blur-xl lg:hidden">
        {closed ? (
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 text-[13px] text-slate-600">
              <span className="font-semibold text-ink">{closedLabel}.</span> Contact details hidden.
            </p>
            {citySlug && (
              <Link href={archivePath(citySlug)} className="shrink-0 rounded-xl bg-primary px-3.5 py-2.5 text-[13px] font-semibold text-white">
                See others
              </Link>
            )}
          </div>
        ) : (
          backendProperty?._id ? (
            <>
              {showDirectContact && (
                <div className="mb-2 border-b border-ink/[0.06] pb-2">
                  <DirectContact compact />
                </div>
              )}
              <BookingWidget variant="bar" propertyId={String(backendProperty._id)} slug={String(backendProperty.slug || resolvedSlug)} price={Number(backendProperty.price) || 0} />
            </>
          ) : null
        )}
      </div>
    </div>
  );
};

export default PropertyDetail;
