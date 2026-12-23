import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TripMap } from '@/components/trip/TripMap';

export const metadata: Metadata = { title: 'Bản đồ hành trình', robots: { index: false } };

export default async function TripMapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <TripMap id={id} />
    </Suspense>
  );
}
