import type { Metadata } from 'next';
import { TripList } from '@/components/trip/TripList';

export const metadata: Metadata = { title: 'Chuyến đi', robots: { index: false } };

export default function Page() {
  return <TripList />;
}
