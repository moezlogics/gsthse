import Link from 'next/link';
import { Facebook, Instagram, Linkedin, Mail, MessageCircle, Phone, Youtube } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { getSiteSettings } from '@/lib/site-settings.server';
import { DEFAULT_SOCIALS, resolved, waDigits } from '@/lib/site-settings';

/*
 * A minimal footer: the logo and one line about the site, the few links
 * people look for, the popular city pages as one quiet line (useful
 * internal links for search engines), contact and socials, and the legal
 * line. Contact details come from Settings → General.
 */

const EXPLORE = [
  { name: 'All Guest Houses', href: '/guest-houses' },
  { name: 'Plans for Owners', href: '/packages' },
  { name: 'Travel Guides', href: '/blog' },
  { name: 'Booking Safely', href: '/safety-tips' },
  { name: 'About Us', href: '/about' },
  { name: 'Contact Us', href: '/contact' },
];

const LEGAL = [
  { name: 'Privacy', href: '/privacy-policy' },
  { name: 'Terms', href: '/terms' },
  { name: 'Cookies', href: '/cookie-policy' },
  { name: 'Listing policy', href: '/listing-policy' },
  { name: 'Refunds', href: '/refund-policy' },
  { name: 'Disclaimer', href: '/disclaimer' },
];

/** The busiest cities' guest house pages — internal links on every page. */
const CITIES = ['Lahore', 'Islamabad', 'Karachi', 'Rawalpindi', 'Murree', 'Peshawar', 'Multan', 'Faisalabad', 'Quetta', 'Swat'].map((name) => ({
  name: `Guest Houses in ${name}`,
  href: `/guest-houses/${name.toLowerCase()}`,
}));


function SocialIcon({ name }: { name: string }) {
  const cls = 'h-4 w-4';
  switch (name) {
    case 'Facebook':
      return <Facebook className={cls} />;
    case 'Instagram':
      return <Instagram className={cls} />;
    case 'YouTube':
      return <Youtube className={cls} />;
    case 'LinkedIn':
      return <Linkedin className={cls} />;
    case 'TikTok':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="currentColor" aria-hidden>
          <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1 0-5.18c.27 0 .53.04.77.12V9.66a5.73 5.73 0 0 0-.77-.05 5.68 5.68 0 1 0 5.68 5.68V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.24-1.48z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="currentColor" aria-hidden>
          <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z" />
        </svg>
      );
  }
}

function Column({ title, links }: { title: string; links: { name: string; href: string }[] }) {
  return (
    <div>
      <h3 className="mb-2 text-[11.5px] font-bold uppercase tracking-wider text-slate-400">{title}</h3>
      <ul className="space-y-1.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-[13px] text-slate-600 transition-colors hover:text-primary">
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Footer = async () => {
  const settings = await getSiteSettings();
  const r = resolved(settings);
  const footerLogo = settings.footerLogoUrl || settings.logoUrl;
  const socials = r.socials.length ? r.socials : DEFAULT_SOCIALS;
  const year = new Date().getFullYear();

  const quick = EXPLORE;
  const popular = CITIES;

  return (
    <footer className="mt-8 bg-ink text-white md:mt-12">
      <div className="container container-flush mx-auto px-4 md:px-6">
        {/* The owner's way in, at the top of the footer. */}
        <div className="flex flex-col gap-4 border-b border-white/10 py-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-lg">
            <p className="font-display text-[22px] leading-tight sm:text-[26px]">Own a guest house?</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-white/70">
              List it free and take bookings online. Requests reach your phone, you confirm in one tap, and you only pay on stays that happen.
            </p>
          </div>
          <Link
            href="/dashboard/property/add-property"
            className="btn-shape inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-saffron px-6 text-[15px] font-bold text-ink hover:bg-saffron/90"
          >
            List your guest house
          </Link>
        </div>

        <div className="grid gap-8 py-8 md:grid-cols-[1.3fr_1fr_1fr]">
          <div className="max-w-xs">
            <Link href="/" aria-label={`${r.siteName} home`} className="inline-block">
              {footerLogo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={footerLogo} alt={r.siteName} className="h-[var(--logo-h)] w-auto max-w-[200px] object-contain" />
              ) : (
                <BrandLogo name={r.siteName} textClassName="text-white" />
              )}
            </Link>
            <p className="mt-3 text-[13.5px] leading-relaxed text-white/65">{r.footerAbout}</p>
            {socials.length > 0 && (
              <div className="mt-4 flex gap-2">
                {socials.map(([name, href]) => (
                  <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-saffron hover:text-ink">
                    <SocialIcon name={name} />
                  </a>
                ))}
              </div>
            )}
          </div>

          <nav aria-label="Footer" className="grid content-start gap-2.5 text-[14px]">
            <p className="text-[13px] font-semibold text-white/50">GuestHouse.com.pk</p>
            {quick.map((l) => (
              <Link key={l.href} href={l.href} className="text-white/80 hover:text-saffron">{l.name}</Link>
            ))}
          </nav>

          <div className="grid content-start gap-2.5 text-[14px]">
            <p className="text-[13px] font-semibold text-white/50">Talk to us</p>
            <a href={r.phoneHref} className="inline-flex items-center gap-2 text-white/80 hover:text-saffron">
              <Phone className="h-4 w-4 text-white/45" /> {r.phone}
            </a>
            <a href={`https://wa.me/${waDigits(r.whatsapp)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-white/80 hover:text-saffron">
              <MessageCircle className="h-4 w-4 text-white/45" /> WhatsApp us
            </a>
            <a href={`mailto:${r.email}`} className="inline-flex items-center gap-2 break-all text-white/80 hover:text-saffron">
              <Mail className="h-4 w-4 shrink-0 text-white/45" /> {r.email}
            </a>
          </div>
        </div>

        {/* Every big city's guest house page — internal links on every page. */}
        <nav aria-label="Guest houses by city" className="flex flex-wrap gap-2 border-t border-white/10 py-5">
          {popular.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full bg-white/[0.07] px-3 py-1.5 text-[12.5px] text-white/75 hover:bg-white/15 hover:text-white">
              {l.name}
            </Link>
          ))}
        </nav>

        <div className="flex flex-col gap-1 border-t border-white/10 py-4 text-[12.5px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>{settings.copyrightText ? settings.copyrightText.replace('{year}', String(year)) : `© ${year} ${r.siteName}. All rights reserved.`}</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-4 gap-y-1">
            {LEGAL.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-white">{l.name}</Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
