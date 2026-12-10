import type { Metadata } from 'next';
import { Suspense } from 'react';
import BookingView from '@/components/booking/BookingView';
import { PRIVATE } from '@/lib/seo/robots';

export const metadata: Metadata = { title: 'Your booking', robots: PRIVATE };

export default async function BookingPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  return (
    <Suspense>
      <BookingView refCode={ref} />
    </Suspense>
  );
}
