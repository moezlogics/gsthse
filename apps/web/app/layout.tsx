 import type { Metadata, Viewport } from "next";
import { Figtree, Inter, Open_Sans, Poppins, Roboto } from "next/font/google";
import "./globals.css";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Providers } from "./providers";
import { AuthProvider } from "@/context/auth-context";
import StructuredData from "@/components/StructuredData";
import ChunkReloadGuard from "@/components/ChunkReloadGuard";
import ScrollRestorer from "@/components/ScrollRestorer";
import { SiteSettingsProvider } from "@/components/SiteSettingsProvider";
import PushPrompt from "@/components/push/PushPrompt";
import { getSiteSettings } from "@/lib/site-settings.server";
import { isHex, themeStyle } from "@/lib/site-settings";
import { verificationCodes } from "@/lib/verification";
import WhatsAppRef from '@/components/WhatsAppRef';

// GuestHouse.com.pk's own type: Figtree for everything (served through the
// same --font-geist-sans variable the stylesheet already reads). Variable
// font — no fixed weights.
const geistSans = Figtree({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

/*
 * The other fonts the admin can pick in Settings → Appearance. Declaring them
 * costs nothing until one is chosen: preload is off, and a browser only
 * downloads a font file when some text is actually set in it.
 */
// next/font needs literal options here, so each one is spelled out.
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", preload: false, variable: "--font-inter" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", preload: false, variable: "--font-poppins" });
const roboto = Roboto({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", preload: false, variable: "--font-roboto" });
const openSans = Open_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap", preload: false, variable: "--font-open-sans" });

const metadataBase: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://guesthouse.com.pk'),
  title: {
    default: "Book Guest Houses in Pakistan Online – No Booking Fee",
    // Pages write their own full titles.
    template: "%s"
  },
  description: "Guest houses in Lahore, Islamabad, Karachi, Murree and across Pakistan. See free dates and nightly rates, book online, and pay the owner directly.",
  keywords: ["guest house", "guest houses in pakistan", "guest house in lahore", "guest house in islamabad", "guest house in karachi", "guest house in murree", "family guest house", "cheap guest house"],
  authors: [{ name: "GuestHouse.com.pk Team" }],
  creator: "GuestHouse.com.pk",
  publisher: "GuestHouse.com.pk",
  formatDetection: {
    email: false,
    address: true,
    telephone: true,
  },
  openGraph: {
    type: 'website',
    locale: 'en_PK',
    url: process.env.NEXT_PUBLIC_SITE_URL || 'https://guesthouse.com.pk',
    siteName: 'GuestHouse.com.pk',
    title: 'Book Guest Houses in Pakistan Online – No Booking Fee',
    description: "Guest houses in Lahore, Islamabad, Karachi, Murree and across Pakistan. See free dates and nightly rates, book online, and pay the owner directly.",
    images: [
      {
        url: '/og',
        width: 1200,
        height: 630,
        alt: 'GuestHouse.com.pk — guest houses in Pakistan',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GuestHouse.com.pk — Guest Houses in Pakistan',
    description: 'Guest houses across Pakistan: nightly rates, photos and direct contact with the owner.',
    images: ['/og'],
  },
  applicationName: 'GuestHouse.com.pk',
  category: 'travel',
  referrer: 'origin-when-cross-origin',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'GuestHouse', statusBarStyle: 'default' },
  // Large image previews and full snippets in Google. (Pages that must stay
  // out of the index set their own robots; 404s get Next's "noindex".)
  robots: { googleBot: { 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
};

/*
 * The defaults above, with whatever the admin has set in Settings → General
 * (default title and description, share image, Search Console verification)
 * and Settings → Appearance (favicon). Empty settings leave the built-in
 * values alone — these pages are ranked, so nothing changes unless someone
 * changes it on purpose.
 */
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  const meta: Metadata = { ...metadataBase };
  if (s.seoTitle) {
    meta.title = { default: s.seoTitle, template: "%s" };
    meta.openGraph = { ...meta.openGraph, title: s.seoTitle };
  }
  if (s.seoDescription) {
    meta.description = s.seoDescription;
    meta.openGraph = { ...meta.openGraph, description: s.seoDescription };
  }
  if (s.ogImageUrl) {
    meta.openGraph = { ...meta.openGraph, images: [{ url: s.ogImageUrl, width: 1200, height: 630 }] };
    meta.twitter = { ...meta.twitter, images: [s.ogImageUrl] };
  }
  if (s.siteName) {
    meta.openGraph = { ...meta.openGraph, siteName: s.siteName };
    meta.authors = [{ name: `${s.siteName} Team` }];
    meta.creator = s.siteName;
    meta.publisher = s.siteName;
  }
  // Search Console / Bing codes, cleaned of whatever was pasted around them (lib/verification.ts).
  const google = verificationCodes(s.googleVerification);
  const bing = verificationCodes(s.bingVerification);
  if (google.length || bing.length) {
    meta.verification = {
      ...(google.length ? { google: google.length === 1 ? google[0] : google } : {}),
      ...(bing.length ? { other: { 'msvalidate.01': bing } } : {}),
    };
  }
  /*
   * The favicon from Settings → Appearance, and only that one: the built-in
   * favicon.ico now lives in public/ (still served at /favicon.ico) instead
   * of app/, where Next added it to every page ahead of the admin's — so
   * browsers kept showing the old one. A PNG made from the same picture
   * (/api/push/favicon.png) is listed too, for browsers and iPhones that don't
   * take .webp or .svg icons.
   */
  if (s.faviconUrl) {
    const v = encodeURIComponent((s.faviconUrl.split('/').pop() || '1').slice(0, 60));
    // Exactly as uploaded, only converted to PNG — not the notification icon, which sits on a white square.
    const png = `/api/push/favicon.png?v=${v}`;
    const apple = `/api/push/apple-icon.png?v=${v}`;
    meta.icons = {
      icon: [{ url: png, type: 'image/png', sizes: '192x192' }, { url: s.faviconUrl }],
      shortcut: png,
      apple: [{ url: apple, sizes: '180x180' }],
    };
  } else {
    meta.icons = { icon: [{ url: '/icon', type: 'image/png', sizes: '512x512' }], shortcut: '/icon', apple: [{ url: '/apple-icon', sizes: '180x180' }] };
  }
  return meta;
}

/*
 * The address-bar colour phone browsers (Chrome on Android, Safari on iPhone)
 * paint around the page — Settings → Appearance. White matches the header.
 */
export async function generateViewport(): Promise<Viewport> {
  const s = await getSiteSettings();
  return { themeColor: isHex(s.browserBarColor) ? s.browserBarColor : "#16204a" };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const fontVariables = [geistSans, inter, poppins, roboto, openSans].map((f) => f.variable).join(" ");

  return (
    // Colours, radius and font from Settings → Appearance, as CSS variables:
    // every component reads them through the Tailwind tokens.
    <html lang="en" className={fontVariables} style={themeStyle(settings)}>
      <body className="antialiased">
        <WhatsAppRef />
        {/* First, and outside the providers: a stale document that cannot load
            its chunks must still be able to rescue itself. */}
        <ChunkReloadGuard />
        <ScrollRestorer />
        <Providers>
          <AuthProvider>
            <TooltipProvider>
              <SiteSettingsProvider value={settings}>
                <StructuredData />
                {children}
              </SiteSettingsProvider>
              <PushPrompt />
              <Sonner />
            </TooltipProvider>
          </AuthProvider>
        </Providers>
      </body>
    </html>
  );
}