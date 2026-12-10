'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CalendarDays, Check, Clock, Loader2, MessageCircle, Phone, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { ACTION_LABEL, apiError, bookingApi, fmtLong, rs, STATUS_LABEL, STATUS_TONE, timeLeft, waLink, type Booking, type BookingStatus } from '@/lib/booking';
import { cn } from '@/lib/utils';

const PURPOSE: Record<string, string> = { family: 'Family visit', tourism: 'Holiday', business: 'Business', medical: 'Hospital / medical', event: 'Wedding / event', study: 'Exam / study', other: 'Other' };

/**
 * What an owner sees when they tap the notification (or the link in a
 * WhatsApp message): the request, and Confirm / Decline — no sign-in.
 */
export default function OwnerLinkView({ refCode }: { refCode: string }) {
  const sp = useSearchParams();
  const t = sp.get('t') || '';
  const [b, setB] = useState<Booking | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<BookingStatus | ''>('');

  const load = useCallback(() => {
    bookingApi.ownerLink(refCode, t).then(setB).catch((e) => setError(apiError(e, 'Booking not found.')));
  }, [refCode, t]);
  useEffect(load, [load]);

  const act = async (status: BookingStatus) => {
    let note = '';
    if (status === 'declined') {
      note = prompt('Why can’t you take it? (optional — the guest sees this)', 'Not available on these dates') ?? '';
    }
    setBusy(status);
    try {
      setB(await bookingApi.ownerLinkAction(refCode, t, status, note));
      toast.success(status === 'confirmed' ? 'Confirmed — the guest has been told.' : 'Done.');
    } catch (e) {
      toast.error(apiError(e));
      load();
    } finally {
      setBusy('');
    }
  };

  if (error) {
    return (
      <main className="container mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-[24px] font-bold text-ink">Link not valid</h1>
        <p className="mt-2 text-slate-600">Open your bookings from <Link href="/dashboard/bookings" className="font-semibold text-primary">the dashboard</Link>.</p>
      </main>
    );
  }
  if (!b) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const decide = b.status === 'pending';
  return (
    <main className="container mx-auto max-w-xl px-[var(--gutter)] py-5 sm:px-4 sm:py-8">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-slate-500">Booking <span className="font-mono text-ink">{b.ref}</span></p>
        <span className={cn('rounded-full px-3 py-1 text-[13px] font-semibold ring-1', STATUS_TONE[b.status])}>{STATUS_LABEL[b.status]}</span>
      </div>
      <section className="mt-3 rounded-[24px] bg-white p-5 ring-1 ring-ink/[0.07]">
        <p className="text-[13px] font-semibold text-slate-500">{b.propertyTitle}</p>
        <h1 className="mt-1 text-[24px] font-bold text-ink">{b.guestName}</h1>
        <div className="mt-3 space-y-2 text-[15px] text-ink">
          <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary" /> {fmtLong(b.checkIn)} → {fmtLong(b.checkOut)}</p>
          <p className="flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> {b.guests} {b.guests === 1 ? 'guest' : 'guests'} · {b.nights} night{b.nights === 1 ? '' : 's'}</p>
          {b.arrivalTime && <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> Arriving {b.arrivalTime}</p>}
          {b.purpose && <p className="text-[14px] text-slate-600">Trip: {PURPOSE[b.purpose] ?? b.purpose}</p>}
          {b.specialRequests && <p className="rounded-xl bg-mist p-3 text-[14px] text-slate-700">“{b.specialRequests}”</p>}
        </div>
        <p className="mt-4 flex justify-between border-t border-ink/[0.06] pt-3 text-[16px] font-bold text-ink">
          <span>Total you receive</span>
          <span>{rs(b.total)}</span>
        </p>
        {b.paymentMode === 'advance' && <p className="mt-1 text-[13.5px] text-slate-600">Advance {rs(b.advanceAmount)} to your account{b.advanceStatus === 'submitted' ? ' — the guest sent a screenshot' : ''}.</p>}

        {decide && (
          <>
            <p className="mt-4 text-[13.5px] text-amber-800">Please answer within {timeLeft(b.expiresAt)}, or the request lapses.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => act('confirmed')} disabled={!!busy} className="btn-shape inline-flex h-[52px] items-center justify-center gap-2 rounded-xl bg-emerald-600 text-[16px] font-semibold text-white disabled:opacity-60">
                {busy === 'confirmed' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />} Confirm
              </button>
              <button type="button" onClick={() => act('declined')} disabled={!!busy} className="btn-shape inline-flex h-[52px] items-center justify-center gap-2 rounded-xl bg-white text-[16px] font-semibold text-rose-600 ring-1 ring-rose-200 disabled:opacity-60">
                {busy === 'declined' ? <Loader2 className="h-5 w-5 animate-spin" /> : <X className="h-5 w-5" />} Decline
              </button>
            </div>
          </>
        )}
        {!decide && (b.next ?? []).length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {(b.next ?? []).map((s) => (
              <button key={s} type="button" onClick={() => act(s)} disabled={!!busy} className="rounded-xl px-3.5 py-2 text-[14px] font-semibold text-ink ring-1 ring-ink/15">
                {ACTION_LABEL[s] ?? s}
              </button>
            ))}
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-ink/[0.06] pt-4">
          <a href={`tel:${b.guestPhone.replace(/[^\d+]/g, '')}`} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-mist text-[14px] font-semibold text-ink">
            <Phone className="h-4 w-4" /> Call guest
          </a>
          <a href={waLink(b.guestPhone, `Assalam o Alaikum ${b.guestName.split(' ')[0]}, about your booking ${b.ref} at ${b.propertyTitle} (${fmtLong(b.checkIn)}).`)} target="_blank" rel="noopener" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[14px] font-semibold text-white">
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </a>
        </div>
      </section>
      <p className="mt-4 text-center text-[13px] text-slate-500">
        All your bookings and the calendar are in <Link href="/dashboard/bookings" className="font-semibold text-primary">Dashboard → Bookings</Link>.
      </p>
    </main>
  );
}
