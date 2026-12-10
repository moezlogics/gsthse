import type { Metadata } from 'next';
import TripsView from '@/components/booking/TripsView';
import { PRIVATE } from '@/lib/seo/robots';

export const metadata: Metadata = { title: 'My trips', robots: PRIVATE };

export default function TripsPage() {
  return <TripsView />;
}
