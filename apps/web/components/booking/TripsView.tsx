'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarDays, Loader2, Luggage } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { loginUrl } from '@/lib/auth-intent';
import { bookingApi, fmtDay, rs, STATUS_LABEL, STATUS_TONE, todayPk, type Booking } from '@/lib/booking';
import { photo } from '@/lib/img';
import { cn } from '@/lib/utils';

/** A guest's bookings: coming up first, then past and cancelled. */
export default function TripsView() {
  const router = useRouter();
  const { isLoading, isAuthenticated } = useAuth();
  const [items, setItems] = useState<Booking[] | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace(loginUrl('/trips'));
      return;
    }
    bookingApi.mine().then(setItems).catch(() => setItems([]));
  }, [isLoading, isAuthenticated, router]);

  if (!items) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const today = todayPk();
  const upcoming = items.filter((b) => ['pending', 'confirmed', 'checked_in'].includes(b.status) && b.checkOut >= today).sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const rest = items.filter((b) => !upcoming.includes(b));

  const card = (b: Booking) => (
    <Link key={b.ref} href={b.link || `/booking/${b.ref}`} className="flex gap-3 rounded-[20px] bg-white p-3 ring-1 ring-ink/[0.07] transition hover:ring-primary/40 sm:p-4">
      {b.coverImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo(b.coverImage, 256)} alt="" className="h-20 w-24 shrink-0 rounded-xl object-cover sm:h-24 sm:w-32" />
      ) : (
        <span className="h-20 w-24 shrink-0 rounded-xl bg-mist" />
      )}
      <span className="min-w-0 flex-1">
        <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ring-1', STATUS_TONE[b.status])}>{STATUS_LABEL[b.status]}</span>
        <span className="mt-1 block truncate text-[15.5px] font-bold text-ink">{b.propertyTitle}</span>
        <span className="flex items-center gap-1.5 text-[13px] text-slate-500">
          <CalendarDays className="h-3.5 w-3.5" /> {fmtDay(b.checkIn)} – {fmtDay(b.checkOut)} · {b.nights} night{b.nights === 1 ? '' : 's'}
        </span>
        <span className="mt-0.5 block text-[13px] font-semibold text-ink">{rs(b.total)}</span>
      </span>
    </Link>
  );

  return (
    <main className="container mx-auto max-w-3xl px-[var(--gutter)] py-6 sm:px-4 sm:py-10">
      <h1 className="text-[28px] font-bold tracking-tight text-ink">My trips</h1>
      {items.length === 0 ? (
        <div className="mt-6 rounded-[24px] bg-white p-8 text-center ring-1 ring-ink/[0.07]">
          <Luggage className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-[16px] font-semibold text-ink">No bookings yet</p>
          <p className="mt-1 text-[14px] text-slate-500">Find a guest house, pick your dates and book in a minute.</p>
          <Link href="/guest-houses" className="mt-4 inline-flex rounded-xl bg-primary px-5 py-2.5 text-[14px] font-semibold text-white">Browse guest houses</Link>
        </div>
      ) : (
        <>
          {upcoming.length > 0 && (
            <section className="mt-6">
              <h2 className="text-[15px] font-bold text-ink">Coming up</h2>
              <div className="mt-2 space-y-2.5">{upcoming.map(card)}</div>
            </section>
          )}
          {rest.length > 0 && (
            <section className="mt-8">
              <h2 className="text-[15px] font-bold text-ink">Past and cancelled</h2>
              <div className="mt-2 space-y-2.5">{rest.map(card)}</div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
