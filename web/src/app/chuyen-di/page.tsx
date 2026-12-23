import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TripList } from '@/components/trip-b/TripList';

export const metadata: Metadata = { title: 'Chuyến đi của tôi' };

export default function Page() {
  return <Suspense><TripList /></Suspense>;
}
