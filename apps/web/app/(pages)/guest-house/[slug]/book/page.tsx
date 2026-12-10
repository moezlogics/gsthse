import { toTitleCase } from '@/lib/utils';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { serverApi, isNotFoundError } from '@/lib/server-api';
import BookCheckout from '@/components/booking/BookCheckout';
import { NOINDEX } from '@/lib/seo/robots';

/* The booking form: dates and guests from the listing, then the guest's details. Not for search engines. */
export const metadata: Metadata = { title: 'Book your stay', robots: NOINDEX };

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let p: any = null;
  try {
    p = await serverApi.getPropertyBySlug(slug);
  } catch (e) {
    if (isNotFoundError(e)) notFound();
    throw e;
  }
  if (!p || p.status !== 'approved') notFound();
  const area = typeof p.area === 'object' ? p.area : null;
  return (
    <BookCheckout
      property={{
        _id: String(p._id),
        slug: p.slug,
        title: p.title,
        photo: p.mainPhotoUrl || '',
        place: [area?.name, area?.city?.name].filter(Boolean).map((n) => toTitleCase(String(n))).join(', '),
        checkInTime: p.checkInTime || '',
        checkOutTime: p.checkOutTime || '',
      }}
    />
  );
}
