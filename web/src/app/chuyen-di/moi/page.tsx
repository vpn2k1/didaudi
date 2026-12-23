import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TripNewForm } from '@/components/trip/TripNewForm';

export const metadata: Metadata = { title: 'Tạo chuyến đi', robots: { index: false } };

export default function NewTripPage() {
  return (
    <Suspense>
      <TripNewForm />
    </Suspense>
  );
}
