import type { Metadata } from 'next';
import { SavedList } from '@/components/trip/SavedList';

export const metadata: Metadata = { title: 'Đã lưu', robots: { index: false } };

export default function Page() {
  return <SavedList />;
}
