'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Camera, Home, KeyRound, MessageCircle, PhoneCall, Search, UserPlus } from 'lucide-react';
import { cn } from '@/lib/utils';

/*
 * How it works, for whichever side you're on. A switch picks the journey —
 * "I need a stay" or "I own a guest house" — and its three steps run along a
 * dashed path that ends at a key.
 * Horizontal on a desktop, vertical on a phone.
 */

const JOURNEYS = {
  tenant: {
    label: 'I need a stay',
    steps: [
      { icon: Search, title: 'Pick a city, area and budget', text: 'Every listing is a guest house, with its nightly price shown up front.' },
      { icon: MessageCircle, title: 'Pick your dates and book', text: 'The calendar shows the free nights and the total. Send the booking in a minute.' },
      { icon: Home, title: 'Owner confirms, you check in', text: 'Get the address and number with your confirmation, and pay the guest house directly — no booking fee.' },
    ],
    end: 'Enjoy your stay',
    cta: { href: '/guest-houses', label: 'Find a guest house' },
  },
  landlord: {
    label: 'I own a guest house',
    steps: [
      { icon: UserPlus, title: 'Make a free account', text: 'Guest house owners and managers — the first listing costs nothing.' },
      { icon: Camera, title: 'Add photos, rooms and price', text: 'Photos, rooms, nightly price, amenities and the map pin. A few minutes.' },
      { icon: PhoneCall, title: 'Guests book online', text: 'Requests reach your phone. Confirm in one tap; pay only on stays that happen.' },
    ],
    end: 'Rooms booked',
    cta: { href: '/dashboard/property/add-property', label: 'List my guest house free' },
  },
} as const;

type Side = keyof typeof JOURNEYS;

export default function HomeHowItWorks() {
  const [side, setSide] = useState<Side>('tenant');
  const j = JOURNEYS[side];

  return (
    <section className="py-6 sm:py-10" aria-labelledby="how-heading">
      <div className="container mx-auto px-3 sm:px-4">
        <div className="relative overflow-hidden rounded-[30px] bg-white px-4 py-7 text-ink ring-1 ring-ink/[0.07] sm:px-8 sm:py-10">

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 id="how-heading" className="max-w-md font-display text-[22px] font-semibold leading-tight sm:text-[30px]">
              Book a guest house in three easy steps
            </h2>
            <div role="tablist" aria-label="Choose your side" className="inline-flex w-full rounded-full bg-mist p-1 sm:w-auto">
              {(Object.keys(JOURNEYS) as Side[]).map((k) => (
                <button
                  key={k}
                  role="tab"
                  type="button"
                  aria-selected={side === k}
                  onClick={() => setSide(k)}
                  className={cn(
                    'h-10 flex-1 whitespace-nowrap rounded-full px-4 text-[13.5px] font-semibold transition-colors sm:flex-none',
                    side === k ? 'bg-ink text-white' : 'text-slate-600 hover:text-ink',
                  )}
                >
                  {JOURNEYS[k].label}
                </button>
              ))}
            </div>
          </div>

          <ol key={side} className="relative mt-6 grid gap-0 sm:mt-8 sm:grid-cols-4 sm:gap-4">
            {j.steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative flex gap-3.5 pb-5 sm:flex-col sm:gap-3 sm:pb-0">
                {/* the path: down the left on a phone, across on a desktop */}
                <span aria-hidden className="absolute left-[19px] top-11 h-[calc(100%-2.75rem)] border-l-2 border-dashed border-ink/15 sm:left-12 sm:right-[-1rem] sm:top-5 sm:h-0 sm:border-l-0 sm:border-t-2" />
                <span className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-mist text-primary">
                  <Icon className="h-5 w-5" />
                  <span className="absolute -bottom-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-saffron text-[10.5px] font-bold text-ink ring-2 ring-white">
                    {i + 1}
                  </span>
                </span>
                <span>
                  <span className="block text-[15px] font-bold leading-snug">{title}</span>
                  <span className="mt-0.5 block text-[13.5px] leading-snug text-slate-500">{text}</span>
                </span>
              </li>
            ))}
            {/* the end of the path: the key */}
            <li className="flex items-center gap-3.5 sm:flex-col sm:items-start sm:gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-saffron text-ink">
                <KeyRound className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-[15px] font-bold leading-snug">{j.end}</span>
                <Link
                  href={j.cta.href}
                  className="mt-2 inline-flex h-10 items-center rounded-full bg-primary px-4 text-[13.5px] font-bold text-white transition-colors hover:bg-primary/90"
                >
                  {j.cta.label}
                </Link>
              </span>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
