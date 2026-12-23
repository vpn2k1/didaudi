import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TripItinerary } from '@/components/trip/TripItinerary';

export const metadata: Metadata = { title: 'Lịch trình', robots: { index: false } };

export default async function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <TripItinerary id={id} />
    </Suspense>
  );
}
