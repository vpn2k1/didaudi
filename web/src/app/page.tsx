import { redirect } from 'next/navigation';
import { StartForm } from '@/components/trip/StartForm';
import { freeDayEnded } from '@/lib/freeDay';
import { toTripPlace } from '@/lib/trip';
import { api } from '@/lib/server';

export const dynamic = 'force-dynamic';

const NEARBY = ['bat-trang', 'duong-lam', 'hang-mua', 'trang-an'];

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Link tìm kiếm cũ ở trang chủ: tìm kiếm cả nước nay nằm ở /tinh-thanh
  const { q, category } = await searchParams;
  if (typeof q === 'string' || typeof category === 'string') {
    redirect(`/tinh-thanh?${new URLSearchParams({ ...(typeof q === 'string' && { q }), ...(typeof category === 'string' && { category }) })}`);
  }
  const client = api();
  const nearby = await Promise.all(NEARBY.map((slug) => client.place(slug).then((r) => toTripPlace(r.place)).catch(() => null)));
  return <StartForm nearby={nearby.filter((p) => p !== null)} freeDay={!freeDayEnded()} />;
}
