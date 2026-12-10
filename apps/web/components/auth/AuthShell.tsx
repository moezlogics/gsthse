import Link from 'next/link'
import { BrandLogo } from '@/components/BrandLogo'

/** Ink band, logo and white card: the frame shared by the small account pages. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#f4f6f6] px-4 py-10">
      <div aria-hidden className="absolute inset-x-0 top-0 -z-0 h-64 bg-navy" />
      <Link href="/" aria-label="GuestHouse.com.pk home" className="relative mb-5 rounded-2xl bg-white px-3 py-2 shadow-sm">
        <BrandLogo />
      </Link>
      <div className="relative w-full max-w-md rounded-3xl border border-slate-200/80 bg-card p-6 shadow-[0_24px_60px_-30px_rgba(11,59,58,0.6)] sm:p-8">
        {children}
      </div>
    </div>
  )
}
