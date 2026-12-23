"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Plus, BookOpen, Luggage, User, type LucideIcon } from "lucide-react";

import { useAuth } from "@/context/auth-context";
import { cn } from "@/lib/utils";
import { isPropertyDetail } from "@/lib/routes";

/**
 * The tab bar on phones — the pattern every Pakistani property app
 * uses (Zameen, OLX, Graana): Home, Search, a raised "+" to post, a section
 * tab, and Account.
 *
 * Most of this site's traffic arrives on a phone from search, and the only way
 * to get anywhere was the hamburger in the top bar — two taps and a sheet for
 * every move. This is one tap, always on screen.
 */

interface Tab {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

/** The dealers directory, and every city's dealers page. */
const GUIDES_HREF = "/blog";

const GUIDES_PATH = /^\/blog/;

export default function MobileNav() {
  const pathname = usePathname() || "/";
  const { isAuthenticated } = useAuth();

  /*
   * A listing page has its own sticky "Call / WhatsApp" bar pinned to the
   * bottom on mobile (PropertyDetail), and two stacked bars is one too many —
   * the contact buttons are what matter on that screen.
   */
  if (isPropertyDetail(pathname) || /^\/guest-house\/[^/]+\/book/.test(pathname)) return null;

  const tabs: Tab[] = [
    { key: "home", label: "Home", href: "/", icon: Home },
    { key: "search", label: "Stays", href: "/guest-houses", icon: Search },
    {
      key: "post",
      label: "Add",
      // Signed out, the dashboard would bounce to login and lose the intent.
      href: isAuthenticated
        ? "/dashboard/property/add-property"
        // Sign-up makes an agent account either way now, so there is
        // nothing to pass but the destination.
        : "/register?next=/dashboard/property/add-property",
      icon: Plus,
    },
    // Guests come back for their bookings; guides stay in the menu and footer.
    { key: "trips", label: "Trips", href: "/trips", icon: Luggage },
    {
      key: "account",
      label: "Account",
      href: isAuthenticated ? "/dashboard" : "/login",
      icon: User,
    },
  ];

  // One tab is always lit, so the bar never looks switched off mid-journey.
  const active = (() => {
    if (pathname === "/") return "home";
    if (pathname.startsWith("/dashboard/property/add-property")) return "post";
    if (pathname.startsWith("/trips") || pathname.startsWith("/booking/")) return "trips";
    if (
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/login") ||
      pathname.startsWith("/register")
    ) {
      return "account";
    }
    if (pathname.startsWith("/guest-houses")) return "search";
    return "";
  })();

  /*
   * A floating ink bar lifted off the bottom edge, like a travel app's: the
   * current tab gets a saffron lamp dot under its icon, and "+" (list your
   * guest house) sits in a lapis circle in the middle.
   */
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 bottom-[max(0.6rem,env(safe-area-inset-bottom))] z-40 md:hidden"
    >
      <div className="flex h-[3.6rem] items-stretch rounded-[var(--tabbar-radius)] bg-ink px-1 shadow-[0_18px_40px_-14px_rgba(22,32,74,0.65)] ring-1 ring-white/10">
        {tabs.map((tab) => {
          const on = active === tab.key;
          const Icon = tab.icon;

          if (tab.key === "post") {
            return (
              <Link
                key={tab.key}
                href={tab.href}
                prefetch={false}
                className="flex flex-1 items-center justify-center"
              >
                <span className="sr-only">List your guest house</span>
                <span aria-hidden className="grid h-11 w-11 place-items-center rounded-full bg-primary text-white shadow-[0_8px_18px_-6px_var(--primary)] transition-transform active:scale-95">
                  <Plus className="h-[22px] w-[22px]" strokeWidth={2.6} />
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={tab.key}
              href={tab.href}
              prefetch={false}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 transition-colors",
                on ? "text-white" : "text-white/55",
              )}
            >
              <Icon className="h-[20px] w-[20px]" strokeWidth={on ? 2.4 : 1.9} />
              <span className={cn("max-w-full truncate text-[10.5px] leading-none", on ? "font-bold" : "font-medium")}>{tab.label}</span>
              <span aria-hidden className={cn("h-1 w-1 rounded-full transition-opacity", on ? "bg-saffron opacity-100" : "opacity-0")} />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
