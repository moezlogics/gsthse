'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CalendarDays, Loader2, ShieldCheck, Users, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/auth-context';
import { loginUrl } from '@/lib/auth-intent';
import { apiError, bookingApi, fmtLong, isDate, rs, type Quote } from '@/lib/booking';
import { photo } from '@/lib/img';
import { cn } from '@/lib/utils';
import api from '@/lib/api';

const ARRIVALS = ['Before 12 PM', '12 PM – 3 PM', '3 PM – 6 PM', '6 PM – 9 PM', 'After 9 PM', 'Not sure yet'];
const PURPOSES = [
  ['family', 'Family visit'],
  ['tourism', 'Holiday / tourism'],
  ['business', 'Business'],
  ['medical', 'Hospital / medical'],
  ['event', 'Wedding / event'],
  ['study', 'Exam / study'],
  ['other', 'Other'],
] as const;

const field = 'mt-1 h-12 w-full rounded-xl border border-ink/15 bg-white px-3.5 text-[15px] text-ink outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15';

/**
 * Step two of a booking, on its own page so a phone has room: who is
 * staying and how they will pay. An account is required — a guest who is
 * not signed in goes to sign in and comes straight back here.
 */
export default function BookCheckout({ property }: { property: { _id: string; slug: string; title: string; photo: string; place: string; checkInTime: string; checkOutTime: string } }) {
  const router = useRouter();
  const sp = useSearchParams();
  const { user, isLoading, isAuthenticated } = useAuth();
  const checkIn = sp.get('checkIn') || '';
  const checkOut = sp.get('checkOut') || '';
  const guestsParam = Math.max(1, Number(sp.get('guests')) || 1);

  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [guests, setGuests] = useState(guestsParam);
  const [arrival, setArrival] = useState('');
  const [purpose, setPurpose] = useState('');
  const [requests, setRequests] = useState('');
  const [payAdvance, setPayAdvance] = useState(false);
  const [sending, setSending] = useState(false);

  const back = `/guest-house/${property.slug}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guestsParam}`;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace(loginUrl(`/guest-house/${property.slug}/book?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guestsParam}`));
  }, [isLoading, isAuthenticated, router, property.slug, checkIn, checkOut, guestsParam]);

  useEffect(() => {
    if (user) {
      setName((v) => v || user.name || '');
      setEmail((v) => v || user.email || '');
      setPhone((v) => v || (user as any).phone || '');
    }
  }, [user]);

  // The token only carries the email; the saved name and mobile come from the profile.
  const [savedPhone, setSavedPhone] = useState<string | null>(null);
  useEffect(() => {
    if (!isAuthenticated) return;
    api.get('/users/me').then(({ data }) => {
      if (data?.name) setName((v) => v || data.name);
      if (data?.phone) setPhone((v) => v || data.phone);
      setSavedPhone(data?.phone || '');
    }).catch(() => {});
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isDate(checkIn) || !isDate(checkOut)) {
      setQuoteError('Please choose your dates first.');
      return;
    }
    bookingApi
      .quote(property._id, checkIn, checkOut)
      .then((q) => {
        setQuote(q);
        if (!q.available) setQuoteError('Some of these nights were just taken. Please choose other dates.');
        else if (!q.minNightsOk) setQuoteError(`This guest house takes stays of at least ${q.minNights} nights.`);
        if (q.advanceMode === 'required') setPayAdvance(true);
      })
      .catch((e) => setQuoteError(apiError(e, 'Could not check these dates.')));
  }, [property._id, checkIn, checkOut]);

  const advanceDue = quote && (quote.advanceMode === 'required' || (quote.advanceMode === 'optional' && payAdvance)) ? quote.advanceAmount : 0;
  const ready = !!quote && quote.available && quote.minNightsOk && name.trim().length >= 3 && phone.replace(/\D/g, '').length >= 10;
  const sameRate = useMemo(() => !!quote && quote.nightly.every((n) => n === quote.nightly[0]), [quote]);

  const submit = async () => {
    if (!ready || !quote) return;
    setSending(true);
    try {
      const r = await bookingApi.create({
        propertyId: property._id,
        checkIn,
        checkOut,
        guests,
        guestName: name.trim(),
        guestPhone: phone.trim(),
        guestEmail: email.trim(),
        arrivalTime: arrival,
        purpose,
        specialRequests: requests.trim(),
        paymentMode: advanceDue ? 'advance' : 'pay_on_arrival',
      });
      // First booking: keep the mobile on the profile so the next one is pre-filled.
      if (savedPhone === '') api.patch('/users/me', { phone: phone.trim() }).catch(() => {});
      toast.success(r.status === 'confirmed' ? 'Booked! Your stay is confirmed.' : 'Request sent — the owner will reply soon.');
      router.push(`/booking/${r.ref}?t=${r.token}`);
    } catch (e) {
      toast.error(apiError(e));
      setSending(false);
    }
  };

  if (isLoading || !isAuthenticated) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <main className="container mx-auto max-w-5xl px-[var(--gutter)] py-5 sm:px-4 sm:py-8">
      <Link href={back} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-slate-600 hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Back to the guest house
      </Link>
      <h1 className="mt-3 text-[26px] font-bold tracking-tight text-ink sm:text-[32px]">{quote?.instantBook ? 'Book your stay' : 'Request to book'}</h1>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
        {/* Who is staying */}
        <section className="order-2 space-y-5 rounded-[24px] bg-white p-5 ring-1 ring-ink/[0.07] sm:p-6 lg:order-1">
          <div>
            <h2 className="text-[18px] font-bold text-ink">Your details</h2>
            <p className="mt-0.5 text-[13.5px] text-slate-500">The owner sees these to confirm and receive you.</p>
          </div>
          <label className="block">
            <span className="text-[13.5px] font-semibold text-ink">Full name (as on CNIC)</span>
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13.5px] font-semibold text-ink">Mobile number</span>
              <input className={field} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="0300 1234567" />
            </label>
            <label className="block">
              <span className="text-[13.5px] font-semibold text-ink">Email <span className="font-normal text-slate-400">(optional)</span></span>
              <input className={field} value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" autoComplete="email" />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-[13.5px] font-semibold text-ink">Guests</span>
              <select className={field} value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
                {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n} {n === 1 ? 'guest' : 'guests'}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[13.5px] font-semibold text-ink">Arriving</span>
              <select className={field} value={arrival} onChange={(e) => setArrival(e.target.value)}>
                <option value="">Choose a time</option>
                {ARRIVALS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </label>
          </div>
          <div>
            <span className="text-[13.5px] font-semibold text-ink">Reason for your trip <span className="font-normal text-slate-400">(optional)</span></span>
            <div className="mt-2 flex flex-wrap gap-2">
              {PURPOSES.map(([k, label]) => (
                <button key={k} type="button" onClick={() => setPurpose(purpose === k ? '' : k)} className={cn('rounded-full px-3.5 py-1.5 text-[13.5px] font-medium ring-1 transition', purpose === k ? 'bg-primary text-white ring-primary' : 'bg-white text-ink ring-ink/15 hover:ring-ink/30')}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <label className="block">
            <span className="text-[13.5px] font-semibold text-ink">Anything the owner should know? <span className="font-normal text-slate-400">(optional)</span></span>
            <textarea className={cn(field, 'h-24 py-3')} value={requests} onChange={(e) => setRequests(e.target.value)} maxLength={1000} placeholder="Late arrival, ground floor, extra mattress…" />
          </label>

          {quote && quote.advanceMode !== 'none' && (
            <div className="rounded-2xl bg-mist p-4">
              <h3 className="text-[15px] font-bold text-ink">How you pay</h3>
              {quote.advanceMode === 'required' ? (
                <p className="mt-1 text-[14px] text-slate-600">This owner asks for an advance of <strong className="text-ink">{rs(quote.advanceAmount)}</strong> to their own account; the rest at the guest house. The account details appear on your booking page.</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {[
                    [false, 'Pay at the guest house', 'Nothing to pay now.'],
                    [true, `Pay ${rs(quote.advanceAmount)} advance`, 'To the owner’s own account — your booking is held more firmly.'],
                  ].map(([v, title, sub]) => (
                    <label key={String(v)} className={cn('flex cursor-pointer items-start gap-3 rounded-xl bg-white p-3 ring-1', payAdvance === v ? 'ring-primary' : 'ring-ink/10')}>
                      <input type="radio" className="mt-1 accent-[var(--primary)]" checked={payAdvance === v} onChange={() => setPayAdvance(v as boolean)} />
                      <span>
                        <span className="block text-[14.5px] font-semibold text-ink">{title as string}</span>
                        <span className="block text-[13px] text-slate-500">{sub as string}</span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          <button type="button" onClick={submit} disabled={!ready || sending} className="btn-shape inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-primary text-[16px] font-semibold text-white transition hover:bg-primary/90 disabled:opacity-50">
            {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : quote?.instantBook && !advanceDue ? <Zap className="h-5 w-5" /> : null}
            {quote?.instantBook && !advanceDue ? 'Confirm booking' : 'Send booking request'}
          </button>
          {!ready && !sending && quote?.available && quote.minNightsOk && (
            <p className="-mt-2 text-center text-[13px] font-medium text-amber-700">
              {name.trim().length < 3 ? 'Add your full name to continue.' : 'Add a mobile number (e.g. 0300 1234567) to continue.'}
            </p>
          )}
          <p className="text-center text-[12.5px] leading-relaxed text-slate-500">
            By booking you agree to the <Link href="/terms" className="underline">terms</Link> and the house rules. Bring an original CNIC for every adult.
          </p>
        </section>

        {/* The stay */}
        <aside className="order-1 rounded-[24px] bg-white p-5 ring-1 ring-ink/[0.07] lg:sticky lg:top-24 lg:order-2">
          <div className="flex gap-3">
            {property.photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo(property.photo, 256)} alt="" className="h-20 w-24 shrink-0 rounded-xl object-cover" />
            )}
            <div className="min-w-0">
              <p className="line-clamp-2 text-[15.5px] font-bold leading-snug text-ink">{property.title}</p>
              {property.place && <p className="mt-0.5 truncate text-[13px] text-slate-500">{property.place}</p>}
            </div>
          </div>
          <div className="mt-4 space-y-2 border-t border-ink/[0.06] pt-4 text-[14px]">
            <p className="flex items-center gap-2 text-ink">
              <CalendarDays className="h-4 w-4 text-primary" />
              {isDate(checkIn) && isDate(checkOut) ? `${fmtLong(checkIn)} → ${fmtLong(checkOut)}` : 'No dates'}
            </p>
            <p className="flex items-center gap-2 text-ink">
              <Users className="h-4 w-4 text-primary" /> {guests} {guests === 1 ? 'guest' : 'guests'}
            </p>
            {(property.checkInTime || property.checkOutTime) && (
              <p className="text-[13px] text-slate-500">{[property.checkInTime && `Check-in from ${property.checkInTime}`, property.checkOutTime && `check-out by ${property.checkOutTime}`].filter(Boolean).join(' · ')}</p>
            )}
          </div>
          {quoteError ? (
            <div className="mt-4 rounded-xl bg-rose-50 p-3 text-[14px] text-rose-700">
              {quoteError}{' '}
              <Link href={back} className="font-semibold underline">Change dates</Link>
            </div>
          ) : quote ? (
            <div className="mt-4 space-y-1.5 border-t border-ink/[0.06] pt-4 text-[14px] text-slate-600">
              <p className="flex justify-between">
                <span>{sameRate ? `${rs(quote.nightly[0] ?? 0)} × ${quote.nights.length} night${quote.nights.length === 1 ? '' : 's'}` : `${quote.nights.length} nights`}</span>
                <span>{rs(quote.nightsTotal)}</span>
              </p>
              {quote.cleaningFee > 0 && (
                <p className="flex justify-between">
                  <span>Cleaning fee</span>
                  <span>{rs(quote.cleaningFee)}</span>
                </p>
              )}
              <p className="flex justify-between border-t border-ink/[0.07] pt-2 text-[16px] font-bold text-ink">
                <span>Total</span>
                <span>{rs(quote.total)}</span>
              </p>
              {advanceDue > 0 && (
                <p className="flex justify-between text-[13.5px]">
                  <span>Advance to the owner</span>
                  <span className="font-semibold text-ink">{rs(advanceDue)}</span>
                </p>
              )}
            </div>
          ) : (
            <div className="mt-4 h-24 animate-pulse rounded-xl bg-mist" />
          )}
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-[13px] text-emerald-800">
            <ShieldCheck className="mt-px h-4 w-4 shrink-0" />
            {quote?.instantBook ? 'Confirmed straight away. No booking fee.' : 'No booking fee and nothing to pay now. The owner confirms, usually within a few hours.'}
          </p>
        </aside>
      </div>
    </main>
  );
}
