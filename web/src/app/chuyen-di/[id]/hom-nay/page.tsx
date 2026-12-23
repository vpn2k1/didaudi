import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TodayView } from '@/components/trip-b/TodayView';

export const metadata: Metadata = { title: 'Hôm nay đi đâu?' };

export default function Page() {
  return <Suspense><TodayView /></Suspense>;
}
