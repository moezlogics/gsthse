import type { Metadata } from 'next';
import { Suspense } from 'react';
import OwnerLinkView from '@/components/booking/OwnerLinkView';
import { PRIVATE } from '@/lib/seo/robots';

export const metadata: Metadata = { title: 'Booking request', robots: PRIVATE };

/* The owner's no-login page: opened from the notification or a WhatsApp message. */
export default async function OwnerBookingPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  return (
    <Suspense>
      <OwnerLinkView refCode={ref} />
    </Suspense>
  );
}
