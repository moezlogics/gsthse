'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BellRing, CalendarDays, DoorOpen } from 'lucide-react';
import { bookingApi } from '@/lib/booking';

/** The first thing on the dashboard: requests to answer and who arrives today. */
export default function BookingsGlance() {
  const [s, setS] = useState<Awaited<ReturnType<typeof bookingApi.stats>> | null>(null);
  useEffect(() => {
    bookingApi.stats().then(setS).catch(() => undefined);
  }, []);
  if (!s) return null;
  const items = [
    { icon: BellRing, n: s.requests, label: s.requests === 1 ? 'request to answer' : 'requests to answer', href: '/dashboard/bookings?tab=requests', hot: s.requests > 0 },
    { icon: DoorOpen, n: s.arrivals, label: 'arriving today', href: '/dashboard/bookings?tab=upcoming', hot: false },
    { icon: CalendarDays, n: s.upcoming, label: 'upcoming stays', href: '/dashboard/bookings?tab=upcoming', hot: false },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map(({ icon: Icon, n, label, href, hot }) => (
        <Link key={label} href={href} className={`group flex items-center gap-3 rounded-2xl p-4 ring-1 transition ${hot ? 'bg-amber-50 ring-amber-200' : 'bg-card ring-border hover:ring-primary/40'}`}>
          <span className={`grid h-11 w-11 place-items-center rounded-full ${hot ? 'bg-amber-500 text-white' : 'bg-accent text-primary'}`}>
            <Icon className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[22px] font-bold leading-none">{n}</span>
            <span className="block text-[13px] text-muted-foreground">{label}</span>
          </span>
          <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5" />
        </Link>
      ))}
    </div>
  );
}
