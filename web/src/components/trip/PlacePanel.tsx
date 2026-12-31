'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { buildTrip, dateOf, dayLabel, duration, range, returnRange, schedule, toMin, VISIT_MIN, type TripPlace } from '@/lib/trip';
import { addTrip, toggleSaved, useTripState } from '@/lib/tripStore';
import { Icon } from '../Icon';
import { btnGhost, btnPrimary, StatusLine, TimeBand } from './ui';

/** K3: chỉ ghé nơi này thì mấy giờ về, lưu lại hoặc thêm vào chuyến. */
export function PlacePanel({ place }: { place: TripPlace }) {
  const router = useRouter();
  const { draft, trips, saved, ready } = useTripState();
  const [choosing, setChoosing] = useState(false);
  if (!ready) return <div className="h-96 rounded-3xl bg-surface" />;
  const trip = { ...buildTrip(draft, [place]), id: 'xem-truoc' };
  const solo = { ...trip, stops: trip.stops.filter((s) => s.kind === 'place') };
  const s = schedule(solo, { [place.slug]: place });
  const leg = s.stops[0]?.leg;
  const upcoming = trips.filter((t) => toMin(t.returnBy) >= Date.now() / 60_000);
  const isSaved = saved.includes(place.slug);
  const create = () => {
    const t = buildTrip(draft, [place]);
    addTrip(t, [place]);
    router.push(`/chuyen-di/${t.id}`);
  };

  return (
    <section aria-label="Đi và về" className="rounded-3xl bg-surface p-4 ring-1 ring-line md:p-5">
      <p className="text-muted">Đi từ {draft.origin.label} lúc {draft.start}, chỉ ghé nơi này</p>
      <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight">{returnRange(s) ? `Về ${returnRange(s)}` : 'Chưa tính được giờ về'}</p>
      <div className="mt-3"><TimeBand s={s} /></div>
      {s.status !== 'unknown' && <StatusLine s={s} className="mt-1" />}
      <dl className="mt-3 divide-y divide-line border-t border-line">
        <div className="flex justify-between gap-3 py-3"><dt className="text-muted">Đường đi</dt><dd className="text-right font-semibold">{leg && leg !== 'unknown' ? range(leg.fast, leg.slow, duration) : draft.vehicle === 'walk' ? 'Quá xa để đi bộ' : 'Chưa rõ'}</dd></div>
        <div className="flex justify-between gap-3 py-3"><dt className="text-muted">Thời lượng</dt><dd className="text-right font-semibold">Tạm tính {duration(VISIT_MIN[place.category])}</dd></div>
      </dl>
      <div className="mt-2 flex gap-3">
        <button type="button" aria-pressed={isSaved} onClick={() => toggleSaved(place)} className={`${btnGhost} !px-4`}>
          <Icon name="bookmark" className={`size-5 ${isSaved ? 'fill-current' : ''}`} /> {isSaved ? 'Đã lưu' : 'Lưu'}
        </button>
        <button type="button" aria-expanded={upcoming.length ? choosing : undefined} onClick={() => (upcoming.length ? setChoosing(!choosing) : create())} className={`${btnPrimary} flex-1 whitespace-nowrap !px-3`}>
          <Icon name="plus" className="size-5" /> Thêm vào chuyến
        </button>
      </div>
      {choosing && (
        <ul className="mt-3 divide-y divide-line rounded-2xl bg-surface px-4">
          {upcoming.map((t) => (
            <li key={t.id}>
              <Link href={`/chuyen-di/${t.id}/them-diem?place=${place.slug}`} className="flex min-h-12 items-center gap-2 py-2 font-semibold">
                <span className="min-w-0 flex-1">{dayLabel(dateOf(t.startAt))}, {t.title}</span><Icon name="chevron" />
              </Link>
            </li>
          ))}
          <li><button type="button" onClick={create} className="min-h-12 w-full text-left font-semibold text-brand-600">Tạo chuyến mới</button></li>
        </ul>
      )}
    </section>
  );
}
