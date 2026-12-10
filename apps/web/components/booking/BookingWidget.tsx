'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, Minus, Plus, ShieldCheck, X, Zap } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import RangeCalendar from './RangeCalendar';
import { bookingApi, diffDays, fmtDay, rs, type PublicCalendar } from '@/lib/booking';
import { cn } from '@/lib/utils';

/** Calendar data for a guest house, loaded once per page. */
function useCalendar(propertyId?: string) {
  const [cal, setCal] = useState<PublicCalendar | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!propertyId) return;
    let off = false;
    bookingApi.calendar(propertyId).then((c) => !off && setCal(c)).catch(() => !off && setFailed(true));
    return () => {
      off = true;
    };
  }, [propertyId]);
  const free = useMemo(() => new Map((cal?.days ?? []).map(([d, , f]) => [d, f === 1])), [cal]);
  const prices = useMemo(() => new Map((cal?.days ?? []).map(([d, p]) => [d, p])), [cal]);
  return { cal, free, prices, failed };
}

interface Props {
  propertyId: string;
  slug: string;
  price: number;
  /** "Card" in the desktop sidebar, or the phone's bottom bar + sheet. */
  variant: 'card' | 'bar';
  closed?: boolean;
}

/**
 * Choose dates and guests, see the price, continue to book. The same state
 * drives the desktop card and the phone's bottom bar (which opens a sheet).
 */
export default function BookingWidget({ propertyId, slug, price, variant, closed }: Props) {
  const router = useRouter();
  const { cal, free, prices, failed } = useCalendar(closed ? undefined : propertyId);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests, setGuests] = useState(1);
  const [open, setOpen] = useState(false);
  const [calOpen, setCalOpen] = useState(false);

  // Dates in the address (a link from search, or back from signing in).
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const ci = sp.get('checkIn') || '';
    const co = sp.get('checkOut') || '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(ci)) setCheckIn(ci);
    if (/^\d{4}-\d{2}-\d{2}$/.test(co)) setCheckOut(co);
    const g = Number(sp.get('guests'));
    if (g > 0) setGuests(Math.min(50, g));
  }, []);

  const nights = checkIn && checkOut ? diffDays(checkIn, checkOut) : 0;
  const nightly = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < nights; i++) {
      const d = new Date(Date.parse(checkIn + 'T00:00:00Z') + i * 86_400_000).toISOString().slice(0, 10);
      out.push(prices.get(d) ?? price);
    }
    return out;
  }, [checkIn, nights, prices, price]);
  const nightsTotal = nightly.reduce((a, b) => a + b, 0);
  const cleaning = cal?.cleaningFee ?? 0;
  const total = nightsTotal + (nights ? cleaning : 0);
  const minNights = cal?.minNights ?? 1;
  const maxGuests = cal?.maxGuests || 20;
  const tooShort = nights > 0 && nights < minNights;
  const sameRate = nightly.every((n) => n === nightly[0]);

  const go = () => {
    if (!checkIn || !checkOut) {
      setCalOpen(true);
      setOpen(true);
      return;
    }
    if (tooShort) return;
    router.push(`/guest-house/${slug}/book?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`);
  };

  const onDates = (ci: string, co: string) => {
    setCheckIn(ci);
    setCheckOut(co);
    if (co) setCalOpen(false);
  };

  if (closed) return null;
  const unavailable = failed || (cal && price <= 0);

  const datesBox = (
    <button
      type="button"
      onClick={() => setCalOpen((v) => !v)}
      className="grid w-full grid-cols-2 overflow-hidden rounded-xl text-left ring-1 ring-ink/15 transition hover:ring-ink/30"
    >
      <span className="border-r border-ink/10 px-3 py-2.5">
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Check-in</span>
        <span className={cn('block text-[14.5px] font-semibold', checkIn ? 'text-ink' : 'text-slate-400')}>{checkIn ? fmtDay(checkIn, { weekday: 'short', day: 'numeric', month: 'short' }) : 'Add date'}</span>
      </span>
      <span className="px-3 py-2.5">
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Check-out</span>
        <span className={cn('block text-[14.5px] font-semibold', checkOut ? 'text-ink' : 'text-slate-400')}>{checkOut ? fmtDay(checkOut, { weekday: 'short', day: 'numeric', month: 'short' }) : 'Add date'}</span>
      </span>
    </button>
  );

  const guestsBox = (
    <div className="mt-2 flex items-center justify-between rounded-xl px-3 py-2 ring-1 ring-ink/15">
      <span>
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Guests</span>
        <span className="block text-[14.5px] font-semibold text-ink">{guests} {guests === 1 ? 'guest' : 'guests'}</span>
      </span>
      <span className="flex items-center gap-2">
        <button type="button" aria-label="Fewer guests" disabled={guests <= 1} onClick={() => setGuests((g) => Math.max(1, g - 1))} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-ink/15 disabled:opacity-30">
          <Minus className="h-4 w-4" />
        </button>
        <button type="button" aria-label="More guests" disabled={guests >= maxGuests} onClick={() => setGuests((g) => Math.min(maxGuests, g + 1))} className="grid h-9 w-9 place-items-center rounded-full ring-1 ring-ink/15 disabled:opacity-30">
          <Plus className="h-4 w-4" />
        </button>
      </span>
    </div>
  );

  const breakdown = nights > 0 && (
    <div className="mt-4 space-y-1.5 text-[14px] text-slate-600">
      <p className="flex justify-between">
        <span>{sameRate ? `${rs(nightly[0] ?? 0)} × ${nights} night${nights === 1 ? '' : 's'}` : `${nights} night${nights === 1 ? '' : 's'}`}</span>
        <span>{rs(nightsTotal)}</span>
      </p>
      {cleaning > 0 && (
        <p className="flex justify-between">
          <span>Cleaning fee</span>
          <span>{rs(cleaning)}</span>
        </p>
      )}
      <p className="flex justify-between border-t border-ink/[0.07] pt-2 text-[15px] font-bold text-ink">
        <span>Total</span>
        <span>{rs(total)}</span>
      </p>
    </div>
  );

  const button = (
    <button
      type="button"
      onClick={go}
      disabled={!!unavailable || tooShort}
      className="btn-shape mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15.5px] font-semibold text-white transition hover:bg-primary/90 disabled:opacity-50"
    >
      {cal?.instantBook && <Zap className="h-4 w-4" />}
      {!checkIn || !checkOut ? 'Check availability' : cal?.instantBook ? 'Book now' : 'Request to book'}
    </button>
  );

  const note = (
    <p className="mt-2.5 flex items-start justify-center gap-1.5 text-center text-[12.5px] text-slate-500">
      <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-emerald-600" />
      {unavailable
        ? 'This guest house is not taking online bookings right now.'
        : tooShort
          ? `Minimum stay is ${minNights} nights.`
          : cal?.instantBook
            ? 'Confirmed straight away. No booking fee — you pay the guest house.'
            : 'You won’t pay anything now. The owner confirms, then you pay them directly.'}
    </p>
  );

  if (variant === 'card') {
    return (
      <div>
        <p className="text-ink">
          <span className="text-[28px] font-bold tracking-tight">{rs(price)}</span>
          <span className="text-[14px] text-slate-500"> / night</span>
        </p>
        {cal && (cal.minNights > 1 || cal.instantBook) && (
          <p className="mt-0.5 text-[13px] text-slate-500">{[cal.instantBook ? 'Instant booking' : '', cal.minNights > 1 ? `Minimum ${cal.minNights} nights` : ''].filter(Boolean).join(' · ')}</p>
        )}
        <div className="mt-4">{datesBox}</div>
        {calOpen && (
          <div className="mt-3 rounded-2xl p-2 ring-1 ring-ink/10">
            <RangeCalendar free={free} prices={prices} checkIn={checkIn} checkOut={checkOut} onChange={onDates} />
            {(checkIn || checkOut) && (
              <button type="button" onClick={() => onDates('', '')} className="mt-1 text-[13px] font-semibold text-slate-500 underline-offset-2 hover:underline">
                Clear dates
              </button>
            )}
          </div>
        )}
        {guestsBox}
        {breakdown}
        {button}
        {note}
      </div>
    );
  }

  // Phone: a bar with the price; tapping opens a full-height sheet.
  return (
    <>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setOpen(true)} className="min-w-0 flex-1 text-left">
          <p className="text-[17px] font-bold leading-none tracking-tight text-ink">{nights ? rs(total) : `${rs(price)}`}<span className="text-[12px] font-normal text-slate-500">{nights ? ` · ${nights} night${nights === 1 ? '' : 's'}` : ' / night'}</span></p>
          <p className="mt-1 flex items-center gap-1 text-[12px] font-medium text-primary underline-offset-2">
            <CalendarDays className="h-3.5 w-3.5" />
            {checkIn && checkOut ? `${fmtDay(checkIn)} – ${fmtDay(checkOut)}` : 'Choose dates'}
          </p>
        </button>
        <button
          type="button"
          onClick={checkIn && checkOut ? go : () => { setCalOpen(true); setOpen(true); }}
          disabled={!!unavailable}
          className="btn-shape inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-5 text-[14.5px] font-semibold text-white disabled:opacity-50"
        >
          {cal?.instantBook && checkIn && checkOut && <Zap className="h-4 w-4" />}
          {checkIn && checkOut ? (cal?.instantBook ? 'Book now' : 'Reserve') : 'Check dates'}
        </button>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" hideClose className="flex h-[92dvh] flex-col rounded-t-[24px] p-0">
          <div className="flex items-center justify-between border-b border-ink/[0.06] px-4 py-3">
            <SheetTitle className="text-[16px] font-bold text-ink">{checkIn && checkOut ? `${nights} night${nights === 1 ? '' : 's'}` : checkIn ? 'Choose check-out' : 'Choose check-in'}</SheetTitle>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full hover:bg-mist">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            {datesBox}
            {(calOpen || !checkOut) && (
              <div className="mt-3">
                <RangeCalendar free={free} prices={prices} checkIn={checkIn} checkOut={checkOut} onChange={onDates} stacked />
              </div>
            )}
            {guestsBox}
            {breakdown}
          </div>
          <div className="border-t border-ink/[0.06] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1">
            {button}
            {note}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
