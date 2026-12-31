import type { Metadata } from 'next';
import { TripScreen } from '@/components/trip/TripScreen';

export const metadata: Metadata = { title: 'Bản đồ chuyến đi', robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <TripScreen id={(await params).id} view="ban-do" />;
}
