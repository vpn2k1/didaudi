import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TripAddStop } from '@/components/trip/TripAddStop';

export const metadata: Metadata = { title: 'Thêm điểm dừng', robots: { index: false } };

export default async function AddStopPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <TripAddStop id={id} />
    </Suspense>
  );
}
