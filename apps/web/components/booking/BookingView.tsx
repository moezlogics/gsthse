'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CalendarDays, Check, Clock, Copy, Loader2, MapPin, MessageCircle, Phone, Upload, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { apiError, bookingApi, fmtLong, rs, STATUS_LABEL, STATUS_TONE, timeLeft, waLink, type Booking } from '@/lib/booking';
import { photo } from '@/lib/img';
import { cn, toTitleCase } from '@/lib/utils';

const KIND: Record<string, string> = { bank: 'Bank account', jazzcash: 'JazzCash', easypaisa: 'Easypaisa', raast: 'Raast' };

/** The guest's booking page — opened from the confirmation, My trips, or the notification. */
export default function BookingView({ refCode }: { refCode: string }) {
  const sp = useSearchParams();
  const t = sp.get('t') || '';
  const [b, setB] = useState<Booking | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [method, setMethod] = useState('');

  const load = useCallback(() => {
    bookingApi.byRef(refCode, t).then(setB).catch((e) => setError(apiError(e, 'Booking not found.')));
  }, [refCode, t]);

  useEffect(() => {
    load();
    // A waiting request: look again every 30 seconds for the owner's answer.
    const id = setInterval(() => b?.status === 'pending' && load(), 30_000);
    return () => clearInterval(id);
  }, [load, b?.status]);

  const cancel = async () => {
    if (!confirm('Cancel this booking request?')) return;
    setBusy(true);
    try {
      await bookingApi.cancel(refCode, t);
      toast.success('Request cancelled.');
      load();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  const sendProof = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const { url } = await bookingApi.uploadProof(refCode, t, file);
      await bookingApi.advance(refCode, t, { proofUrl: url, method });
      toast.success('Payment screenshot sent to the owner.');
      setFile(null);
      load();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  const stayed = async () => {
    const note = prompt('Tell us briefly about your stay (dates, who you met). We will check with the owner.') ?? '';
    setBusy(true);
    try {
      await bookingApi.stayed(refCode, t, note);
      toast.success('Thanks — our team will look into it.');
      load();
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <main className="container mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-[24px] font-bold text-ink">Booking not found</h1>
        <p className="mt-2 text-slate-600">Open it from <Link href="/trips" className="font-semibold text-primary">My trips</Link>, or use the link you were sent.</p>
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

  const confirmed = ['confirmed', 'checked_in', 'completed'].includes(b.status);
  const advanceOpen = b.paymentMode === 'advance' && ['pending', 'confirmed'].includes(b.status) && b.advanceStatus !== 'verified';

  return (
    <main className="container mx-auto max-w-3xl px-[var(--gutter)] py-5 sm:px-4 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-slate-500">
          Booking <span className="font-mono text-ink">{b.ref}</span>
        </p>
        <span className={cn('rounded-full px-3 py-1 text-[13px] font-semibold ring-1', STATUS_TONE[b.status])}>{STATUS_LABEL[b.status]}</span>
      </div>

      {/* What happens now */}
      <section className="mt-3 rounded-[24px] bg-white p-5 ring-1 ring-ink/[0.07] sm:p-6">
        {b.status === 'pending' && (
          <>
            <h1 className="text-[22px] font-bold text-ink">Request sent</h1>
            <p className="mt-1 text-[15px] text-slate-600">
              The owner has <strong>{timeLeft(b.expiresAt)}</strong> to reply. You will get a notification, and this page updates by itself. If they do not reply in time, the request lapses and nothing is owed.
            </p>
          </>
        )}
        {confirmed && (
          <>
            <h1 className="text-[22px] font-bold text-ink">{b.status === 'completed' ? 'Thanks for staying' : 'Your stay is confirmed'}</h1>
            <p className="mt-1 text-[15px] text-slate-600">Show this page or your CNIC at the guest house. Call or WhatsApp the owner if your plans change.</p>
          </>
        )}
        {['declined', 'expired'].includes(b.status) && (
          <>
            <h1 className="text-[22px] font-bold text-ink">{b.status === 'expired' ? 'The owner did not reply in time' : 'The owner could not take this booking'}</h1>
            <p className="mt-1 text-[15px] text-slate-600">Nothing is owed. {b.cancelReason ? `Reason: ${b.cancelReason}. ` : ''}Other guest houses nearby may still be free.</p>
            <Link href={b.cityName ? `/guest-houses/${b.cityName.toLowerCase().replace(/\s+/g, '-')}` : '/guest-houses'} className="mt-3 inline-flex rounded-xl bg-primary px-4 py-2.5 text-[14px] font-semibold text-white">
              Find another guest house
            </Link>
          </>
        )}
        {['cancelled', 'no_show'].includes(b.status) && (
          <>
            <h1 className="text-[22px] font-bold text-ink">{b.status === 'no_show' ? 'Marked as not arrived' : 'Booking cancelled'}</h1>
            {b.cancelReason && <p className="mt-1 text-[15px] text-slate-600">{b.cancelReason}</p>}
            {b.canDispute && (
              <button type="button" onClick={stayed} disabled={busy} className="mt-3 rounded-xl px-4 py-2.5 text-[14px] font-semibold text-primary ring-1 ring-primary/30">
                I did stay — tell GuestHouse.com.pk
              </button>
            )}
            {b.dispute === 'open' && <p className="mt-2 text-[14px] text-slate-600">Our team is checking this with the owner.</p>}
          </>
        )}

        {b.contact && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {b.contact.phone && (
              <a href={`tel:${b.contact.phone.replace(/[^\d+]/g, '')}`} className="btn-shape inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-white">
                <Phone className="h-4 w-4" /> Call {b.contact.phone}
              </a>
            )}
            {b.contact.whatsapp && (
              <a href={waLink(b.contact.whatsapp, `Assalam o Alaikum, my booking ${b.ref} at ${b.propertyTitle} for ${fmtLong(b.checkIn)}.`)} target="_blank" rel="noopener" className="btn-shape inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[15px] font-semibold text-white">
                <MessageCircle className="h-4 w-4" /> WhatsApp the owner
              </a>
            )}
            {b.contact.address && (
              <a
                href={b.contact.lat && b.contact.lng ? `https://www.google.com/maps?q=${b.contact.lat},${b.contact.lng}` : `https://www.google.com/maps/search/${encodeURIComponent(b.contact.address)}`}
                target="_blank"
                rel="noopener"
                className="flex items-start gap-2 rounded-xl bg-mist p-3 text-[14px] text-ink sm:col-span-2"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {b.contact.address} <span className="ml-auto shrink-0 font-semibold text-primary">Map</span>
              </a>
            )}
          </div>
        )}

        {b.canCancel && (
          <button type="button" onClick={cancel} disabled={busy} className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-rose-600 hover:underline">
            <X className="h-4 w-4" /> Cancel request
          </button>
        )}
      </section>

      {/* Advance */}
      {advanceOpen && (
        <section className="mt-4 rounded-[24px] bg-white p-5 ring-1 ring-ink/[0.07] sm:p-6">
          <h2 className="text-[18px] font-bold text-ink">Advance: {rs(b.advanceAmount)}</h2>
          {b.advanceStatus === 'submitted' ? (
            <p className="mt-1 text-[14.5px] text-slate-600">Screenshot sent — the owner will mark it received.</p>
          ) : (
            <>
              <p className="mt-1 text-[14.5px] text-slate-600">Send it only to an account below — they belong to the owner. Then upload the screenshot.{b.advanceStatus === 'rejected' ? ' The owner could not find your last payment; please check and send again.' : ''}</p>
              <ul className="mt-3 space-y-2">
                {(b.payTo ?? []).map((a, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-mist p-3">
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-semibold text-slate-500">{KIND[a.kind] ?? a.kind}{a.bank ? ` · ${a.bank}` : ''}</span>
                      <span className="block truncate text-[15px] font-semibold text-ink">{a.number}</span>
                      <span className="block truncate text-[13px] text-slate-600">{a.title}</span>
                    </span>
                    <button type="button" onClick={() => { navigator.clipboard.writeText(a.number); setMethod(KIND[a.kind] ?? a.kind); toast.success('Copied'); }} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white ring-1 ring-ink/10" aria-label="Copy number">
                      <Copy className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-ink/20 p-3 text-[14px] text-slate-600">
                <Upload className="h-5 w-5 text-primary" />
                <span className="min-w-0 truncate">{file ? file.name : 'Choose the payment screenshot'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
              <button type="button" onClick={sendProof} disabled={!file || busy} className="btn-shape mt-3 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-[14.5px] font-semibold text-white disabled:opacity-50">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Send screenshot
              </button>
            </>
          )}
        </section>
      )}

      {/* The stay */}
      <section className="mt-4 rounded-[24px] bg-white p-5 ring-1 ring-ink/[0.07] sm:p-6">
        <Link href={`/guest-house/${b.propertySlug}`} className="flex gap-3">
          {b.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo(b.coverImage, 256)} alt="" className="h-20 w-24 shrink-0 rounded-xl object-cover" />
          )}
          <span className="min-w-0">
            <span className="line-clamp-2 text-[16px] font-bold text-ink">{b.propertyTitle}</span>
            <span className="block text-[13px] text-slate-500">{[b.areaName, b.cityName].filter(Boolean).map((n) => toTitleCase(String(n))).join(', ')}</span>
          </span>
        </Link>
        <div className="mt-4 grid gap-3 border-t border-ink/[0.06] pt-4 text-[14.5px] sm:grid-cols-2">
          <p className="flex items-center gap-2 text-ink"><CalendarDays className="h-4 w-4 text-primary" /> {fmtLong(b.checkIn)} → {fmtLong(b.checkOut)}</p>
          <p className="flex items-center gap-2 text-ink"><Users className="h-4 w-4 text-primary" /> {b.guests} {b.guests === 1 ? 'guest' : 'guests'} · {b.nights} night{b.nights === 1 ? '' : 's'}</p>
          {(b.checkInTime || b.checkOutTime) && (
            <p className="flex items-center gap-2 text-ink sm:col-span-2"><Clock className="h-4 w-4 text-primary" /> {[b.checkInTime && `Check-in from ${b.checkInTime}`, b.checkOutTime && `check-out by ${b.checkOutTime}`].filter(Boolean).join(' · ')}</p>
          )}
        </div>
        <div className="mt-4 space-y-1.5 border-t border-ink/[0.06] pt-4 text-[14px] text-slate-600">
          <p className="flex justify-between"><span>{b.nights} night{b.nights === 1 ? '' : 's'}</span><span>{rs(b.nightsTotal)}</span></p>
          {b.cleaningFee > 0 && <p className="flex justify-between"><span>Cleaning fee</span><span>{rs(b.cleaningFee)}</span></p>}
          <p className="flex justify-between border-t border-ink/[0.07] pt-2 text-[16px] font-bold text-ink"><span>Total, paid to the owner</span><span>{rs(b.total)}</span></p>
        </div>
      </section>

      {/* History */}
      <section className="mt-4 px-1">
        <h2 className="text-[14px] font-bold text-ink">Updates</h2>
        <ol className="mt-2 space-y-2">
          {[...b.history].reverse().map((h, i) => (
            <li key={i} className="flex items-start gap-2 text-[13.5px] text-slate-600">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong className="text-ink">{STATUS_LABEL[h.status as keyof typeof STATUS_LABEL] ?? h.status}</strong>
                {h.note ? ` — ${h.note}` : ''} · {new Date(h.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
