'use client';

import { useMemo } from 'react';
import { clock, duration, range, stopName, type TripPlace } from '@/lib/trip';
import type { PlaceSummary } from '@/lib/types';
import { MapView } from '../MapView';
import { Icon } from '../Icon';
import type { TripProps } from './TripScreen';
import { btnPrimary, placeOf, Thumb } from './ui';

/** L3: thấy các điểm nằm đâu, ghim ghi giờ tới. */
export function TripMap({ trip, places, s, selected, onSelect }: TripProps & { selected: string | null; onSelect: (slug: string) => void }) {
  const { points, captions, route } = useMemo(() => {
    const onMap = s.stops.flatMap((x) => {
      const p = placeOf(x.stop, places);
      return p?.latitude != null && p.longitude != null ? [{ x, p }] : [];
    });
    return {
      // MapView chỉ đọc tên, loại, tọa độ và trạng thái đối chiếu
      points: onMap.map(({ p }) => ({ ...p, verificationStatus: 'coordinates_checked' }) as TripPlace & Pick<PlaceSummary, 'verificationStatus'> as PlaceSummary),
      captions: Object.fromEntries(onMap.map(({ x, p }) => [p.slug, `${x.start == null ? '--:--' : clock(x.start)}\n${p.name}`])),
      route: onMap.length ? [trip.origin, ...onMap.map(({ p }) => ({ lat: p.latitude!, lng: p.longitude! })), trip.origin] : null,
    };
  }, [s, places, trip.origin]);

  const i = Math.max(0, s.stops.findIndex((x) => x.stop.kind === 'place' && x.stop.slug === (selected ?? points[0]?.slug)));
  const current = s.stops[i];
  const place = current && placeOf(current.stop, places);
  const before = s.stops.slice(0, i).reverse().find((x) => x.stop.kind === 'place');
  const free = s.stops.filter((x) => x.stop.kind === 'free').map((x) => x.stop);

  return (
    <div className="lg:sticky lg:top-52 lg:py-6">
      <MapView
        places={points}
        captions={captions}
        route={route}
        center={trip.origin}
        zoom={12}
        userLoc={trip.origin}
        userLabel={`Nơi đi: ${trip.origin.label}`}
        selectedSlug={selected}
        onSelect={onSelect}
        label="Bản đồ các điểm trong chuyến"
        className="mt-4 h-[52dvh] lg:mt-0 lg:h-[calc(100dvh-420px)] lg:min-h-80"
      />
      {place && current && (
        <div className="mt-4 flex gap-4">
          <Thumb place={place} />
          <div className="min-w-0">
            <h2 className="text-lg font-bold">{place.name}</h2>
            <p>{current.start == null ? '--:--' : `${clock(current.start)} – ${clock(current.end!)}`}, ở lại {duration(current.stop.minutes)}</p>
            {current.leg && current.leg !== 'unknown' && <p className="text-muted">Cách {before ? stopName(before.stop, places) : trip.origin.label} {range(current.leg.fast, current.leg.slow, duration)}</p>}
          </div>
        </div>
      )}
      {place?.latitude != null && place.longitude != null && (
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`} target="_blank" rel="noreferrer" className={`${btnPrimary} mt-4 w-full`}>
          <Icon name="navigation" className="size-5" /> Chỉ đường bằng Google Maps
        </a>
      )}
      <p className="mt-3 text-sm text-muted">
        Nét đứt là đường chim bay, không phải đường xe chạy.
        {free.length > 0 && ` ${free.map((f) => stopName(f, places)).join('; ')}: chưa chọn chỗ nên không có trên bản đồ.`}
      </p>
    </div>
  );
}
