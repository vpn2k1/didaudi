import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageShell } from '@/components/trip-b/common';
import { ListTabs, SavedList } from '@/components/trip-b/SavedList';

export const metadata: Metadata = { title: 'Địa điểm đã lưu' };

export default function Page() {
  return (
    <PageShell back={{ href: '/', label: 'ĐiĐâuĐi' }} crumb="Đã lưu" title="Địa điểm đã lưu" wide>
      <ListTabs active="saved" />
      <Suspense><SavedList /></Suspense>
    </PageShell>
  );
}
