'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { FREE_ROUTES, freeTrip } from '@/lib/freeDay';
import { duration, range, returnRange, schedule, travelTotal, VEHICLE_LABEL, type TripPlace } from '@/lib/trip';
import { addTrip, HOAN_KIEM, useTripState } from '@/lib/tripStore';
import type { PlaceSummary } from '@/lib/types';
import { Icon } from '../Icon';
import { MapView } from '../MapView';
import { Chip } from '../ui';
import { btnPrimary, Thumb } from './ui';

export function FreeDayView({ places, ended }: { places: TripPlace[]; ended: boolean }) {
  const router = useRouter();
  const { draft, trips, ready } = useTripState();
  const [shown, setShown] = useState(FREE_ROUTES[0]!.id);
  const bySlug = useMemo(() => Object.fromEntries(places.map((p) => [p.slug, p])) as Record<string, TripPlace | undefined>, [places]);

  const map = useMemo(() => {
    const stops = FREE_ROUTES.find((r) => r.id === shown)!.stops;
    const onMap = stops.flatMap((s, i) => {
      const p = bySlug[s.slug];
      return p?.latitude != null && p.longitude != null ? [{ p, i }] : [];
    });
    return {
      // MapView chỉ đọc tên, loại, tọa độ và trạng thái đối chiếu
      points: onMap.map(({ p }) => ({ ...p, verificationStatus: 'coordinates_checked' }) as TripPlace & Pick<PlaceSummary, 'verificationStatus'> as PlaceSummary),
      captions: Object.fromEntries(onMap.map(({ p, i }) => [p.slug, String(i + 1)])),
      route: [HOAN_KIEM, ...onMap.map(({ p }) => ({ lat: p.latitude!, lng: p.longitude! })), HOAN_KIEM],
    };
  }, [shown, bySlug]);

  return (
    <>
      <section aria-label="Bản đồ lộ trình" className="mt-6">
        <div role="group" aria-label="Chọn lộ trình trên bản đồ" className="flex gap-2 overflow-x-auto pb-2">
          {FREE_ROUTES.map((r) => <Chip key={r.id} active={shown === r.id} onClick={() => setShown(r.id)}>{r.title}</Chip>)}
        </div>
        <MapView places={map.points} captions={map.captions} route={map.route} center={HOAN_KIEM} userLoc={HOAN_KIEM} userLabel={`Nơi đi: ${HOAN_KIEM.label}`} onSelect={(slug) => router.push(`/dia-diem/${slug}`)} label="Bản đồ các điểm trong lộ trình" className="mt-2 h-72 md:h-96" />
        <p className="mt-2 text-sm text-muted">Nét đứt là đường chim bay, không phải đường xe chạy.</p>
      </section>

      {FREE_ROUTES.map((r) => {
        const found = r.stops.flatMap((s) => bySlug[s.slug] ?? []);
        const trip = freeTrip(r, found, HOAN_KIEM, draft.people);
        const s = schedule(trip, bySlug);
        const total = travelTotal(s);
        const missing = r.stops.length - found.length;
        return (
          <section key={r.id} aria-labelledby={r.id} className="mt-10 border-t border-line pt-6">
            <h2 id={r.id} className="text-2xl font-extrabold tracking-tight">{r.title}</h2>
            <p className="mt-1 text-muted">{r.intro}</p>
            {found.length > 0 && (
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold">
                <span className="flex items-center gap-2"><Icon name={r.vehicle} className="size-5 text-muted" /><span className="first-letter:uppercase">{VEHICLE_LABEL[r.vehicle]}</span></span>
                <span className="tabular-nums">Đi {r.start}, về {returnRange(s) ?? 'chưa rõ'}</span>
                {total && <span className="font-normal text-muted">{range(total.fast, total.slow, duration)} trên đường{trip.stops.some((x) => x.kind === 'free') && ', có 1 giờ ăn'}</span>}
              </p>
            )}
            <ol className="mt-4 grid gap-x-6 gap-y-5 md:grid-cols-2">
              {r.stops.map((stop, i) => (
                <li key={stop.slug} className="flex gap-4">
                  <Thumb place={bySlug[stop.slug]} className="size-24" />
                  <div className="min-w-0">
                    <h3 className="font-bold leading-snug">
                      {i + 1}. {bySlug[stop.slug] ? <Link href={`/dia-diem/${stop.slug}`} className="hover:text-brand-600 hover:underline">{stop.name}</Link> : stop.name}
                    </h3>
                    <p className="text-sm text-muted">{stop.address}, khoảng {duration(stop.minutes)}</p>
                    <p className="mt-1">{stop.intro}</p>
                  </div>
                </li>
              ))}
            </ol>
            {!ended && found.length > 0 && (
              <button
                type="button"
                disabled={!ready}
                className={`${btnPrimary} mt-5 w-full md:w-auto`}
                onClick={() => {
                  // Đã tạo mà chưa sửa gì thì mở lại, không tạo bản trùng
                  const same = trips.find((t) => t.revision === 0 && t.title === trip.title && t.startAt === trip.startAt && t.people === trip.people && t.stops.length === trip.stops.length);
                  if (!same) addTrip(trip, found);
                  router.push(`/chuyen-di/${(same ?? trip).id}`);
                }}
              >
                <Icon name="route" className="size-5" /> Dùng lộ trình này
              </button>
            )}
            {missing > 0 && <p className="mt-2 text-sm text-muted">{missing} điểm chưa tải được nên không có trên bản đồ và trong chuyến.</p>}
          </section>
        );
      })}
    </>
  );
}
