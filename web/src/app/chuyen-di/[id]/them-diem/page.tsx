import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TripScreen } from '@/components/trip/TripScreen';

export const metadata: Metadata = { title: 'Thêm điểm', robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense><TripScreen id={(await params).id} view="them-diem" /></Suspense>;
}
