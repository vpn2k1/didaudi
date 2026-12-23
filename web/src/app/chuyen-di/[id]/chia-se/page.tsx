import type { Metadata } from 'next';
import { ShareView } from '@/components/trip-b/ShareView';

export const metadata: Metadata = { title: 'Chia sẻ chuyến đi' };

export default function Page() {
  return <ShareView />;
}
