"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellRing,
  Building2,
  CalendarDays,
  LayoutDashboard,
  Plus,
  type LucideIcon,
} from "lucide-react";

import { bookingApi } from "@/lib/booking";
import { cn } from "@/lib/utils";

/**
 * The dashboard's own tab bar, on phones.
 *
 * The sidebar collapses into a sheet below md, so every move an agent makes —
 * list a property, check views, open the media library — cost a tap on the
 * hamburger, a wait for the sheet, then the real tap. These are the five
 * things an agent does, one tap each, always on screen.
 *
 * For a guest house owner the daily work is answering requests and keeping
 * the calendar right, so Bookings (with a count of waiting requests) and
 * Calendar sit here; Insights and Media stay in the sidebar.
 */

interface Tab {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  /** Extra prefixes that should light this tab up. */
  also?: string[];
}

const TABS: Tab[] = [
  { key: "home", label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { key: "bookings", label: "Bookings", href: "/dashboard/bookings", icon: BellRing },
  {
    key: "add",
    label: "Add",
    href: "/dashboard/property/add-property",
    icon: Plus,
  },
  { key: "calendar", label: "Calendar", href: "/dashboard/calendar", icon: CalendarDays },
  {
    key: "listings",
    label: "Listings",
    href: "/dashboard/property",
    icon: Building2,
  },
];

export default function DashboardMobileTabs() {
  const pathname = usePathname() || "";
  const [requests, setRequests] = useState(0);

  // Waiting requests, refreshed on every move so the badge clears once answered.
  useEffect(() => {
    bookingApi.stats().then((s) => setRequests(s.requests || 0)).catch(() => undefined);
  }, [pathname]);

  const active = (() => {
    if (pathname.startsWith("/dashboard/property/add-property")) return "add";
    if (pathname.startsWith("/dashboard/property")) return "listings";
    if (pathname.startsWith("/dashboard/bookings")) return "bookings";
    if (pathname.startsWith("/dashboard/calendar")) return "calendar";
    if (pathname === "/dashboard") return "home";
    return "";
  })();

  return (
    <nav
      aria-label="Dashboard"
      className={cn(
        "sticky bottom-0 z-20 flex items-stretch justify-around border-t md:hidden",
        "border-slate-200/80 bg-white/90 backdrop-blur-lg",
        // Clears the home-area gesture bar on iPhones.
        "pb-[max(0.25rem,env(safe-area-inset-bottom))]",
      )}
    >
      {TABS.map((tab) => {
        const on = active === tab.key;
        const Icon = tab.icon;

        if (tab.key === "add") {
          return (
            <Link
              key={tab.key}
              href={tab.href}
              aria-label="Add a property"
              className="relative -mt-4 flex shrink-0 flex-col items-center justify-center px-1 transition-transform active:scale-90"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-background bg-primary text-primary-foreground shadow-lg shadow-primary/30">
                <Plus className="h-5 w-5" strokeWidth={2.8} />
              </span>
              <span className="-mt-1 pb-1 text-[10px] font-semibold leading-none text-primary">
                {tab.label}
              </span>
            </Link>
          );
        }

        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 pb-1 pt-2",
              "transition-colors active:scale-90",
              on ? "text-primary" : "text-muted-foreground",
            )}
          >
            {on && (
              <span
                aria-hidden
                className="absolute left-1/2 top-0 h-[3px] w-6 -translate-x-1/2 rounded-b-[3px] bg-primary"
              />
            )}
            <span className="relative">
              <Icon className="h-[19px] w-[19px]" strokeWidth={on ? 2.2 : 1.9} />
              {tab.key === "bookings" && requests > 0 && (
                <span className="absolute -right-2.5 -top-1.5 min-w-[17px] rounded-full bg-rose-500 px-1 text-center text-[10px] font-bold leading-[17px] text-white">
                  {requests > 9 ? "9+" : requests}
                </span>
              )}
            </span>
            <span
              className={cn(
                "max-w-full truncate text-[10px] leading-tight",
                on ? "font-extrabold" : "font-medium",
              )}
            >
              {tab.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
