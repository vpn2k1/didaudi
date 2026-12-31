import type { Metadata } from 'next';
import { TripOptions } from '@/components/trip/TripOptions';
import { INTENTS } from '@/lib/intents';
import { api } from '@/lib/server';

export const metadata: Metadata = { title: 'Chọn chuyến', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function OptionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { intent, province } = await searchParams;
  const provinces = await api().provinces();
  const from = provinces.find((p) => p.slug === province);
  return (
    <TripOptions
      intent={INTENTS.find((i) => i.id === intent) ?? INTENTS[0]!}
      provinceNames={Object.fromEntries(provinces.map((p) => [p.slug, p.name]))}
      provinceOrigin={from?.centerLatitude != null && from.centerLongitude != null ? { label: `Trung tâm ${from.name}`, lat: from.centerLatitude, lng: from.centerLongitude } : null}
    />
  );
}
