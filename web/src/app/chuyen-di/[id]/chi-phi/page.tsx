import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CostView } from '@/components/trip-b/CostView';

export const metadata: Metadata = { title: 'Chi phí chuyến đi' };

export default function Page() {
  return <Suspense><CostView /></Suspense>;
}
