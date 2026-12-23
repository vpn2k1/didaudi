import type { Metadata } from 'next';
import { FeedbackForm } from '@/components/trip-b/FeedbackForm';
import { PageShell } from '@/components/trip-b/common';
import { PLACES } from '@/mocks/data';

export const metadata: Metadata = { title: 'Góp ý địa điểm' };

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const mock = Object.values(PLACES).find((p) => p.id === slug);
  const raw = decodeURIComponent(slug).replace(/-/g, ' ');
  const name = mock?.name ?? raw.replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  return (
    <PageShell wide back={{ href: `/dia-diem/${slug}`, label: name }} crumb="Nguồn dữ liệu" title="Góp ý địa điểm">
      <FeedbackForm placeName={name} illustration={mock?.illustration ?? 'lake'} />
    </PageShell>
  );
}
