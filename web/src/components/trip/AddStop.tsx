'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { clientApi } from '@/lib/api';
import { coarse } from '@/lib/geo';
import { duration, insertAfter, newId, returnRange, schedule, stopName, suggestFix, toTripPlace, VISIT_MIN, type Stop, type TripPlace } from '@/lib/trip';
import { updateTrip, useTripState } from '@/lib/tripStore';
import { Icon } from '../Icon';
import { Notice } from '../ui';
import { fixLabel } from './Itinerary';
import type { TripProps } from './TripScreen';
import { btnGhost, btnPrimary, inputCls, placeOf, ReturnRange, StatusLine, Thumb, TimeBand, toneOf } from './ui';

const NEAR_KM = 15;
const FREE = 'nghi';

/** L2: thêm điểm này thì về lúc nào. Không đổi lịch cho tới khi bấm xác nhận. */
export function AddStop({ trip, places, s }: TripProps) {
  const router = useRouter();
  const params = useSearchParams();
  const { saved } = useTripState();
  const wanted = params.get('place');
  const [after, setAfter] = useState<string | null>(trip.stops.at(-1)?.id ?? null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<TripPlace[]>([]);
  const [state, setState] = useState<'loading' | 'done' | 'error'>('loading');
  const [picked, setPicked] = useState<string | null>(wanted);
  const [keep, setKeep] = useState(false);
  const [wantedPlace, setWantedPlace] = useState<TripPlace | null>(null);

  // Tìm quanh điểm liền trước; chuyến trống thì quanh nơi đi. Tọa độ gửi đi đã làm tròn
  const afterIndex = trip.stops.findIndex((x) => x.id === after);
  const prev = trip.stops.slice(0, afterIndex + 1).reverse().map((x) => placeOf(x, places)).find((p) => p?.latitude != null && p.longitude != null);
  const near = coarse(prev ? { lat: prev.latitude!, lng: prev.longitude! } : trip.origin);

  useEffect(() => {
    const ctrl = new AbortController();
    setState('loading');
    const t = setTimeout(() => {
      clientApi
        .search(q.trim() ? { q: q.trim(), limit: 20 } : { near, radius: NEAR_KM, category: 'sight,fun,cafe,food', limit: 20 }, ctrl.signal)
        .then((r) => {
          // Chỉ lưu dữ liệu nội bộ vào máy; dữ liệu Google không được lưu lại
          setFound(r.items.filter((p) => p.source === 'local').map(toTripPlace));
          setState('done');
        })
        .catch(() => !ctrl.signal.aborted && setState('error'));
    }, q ? 300 : 0);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, near]);

  useEffect(() => {
    if (!wanted) return;
    clientApi
      .place(wanted)
      .then((r) => r.place.source === 'local' && setWantedPlace(toTripPlace(r.place)))
      .catch(() => setPicked((p) => (p === wanted ? null : p)));
  }, [wanted]);

  const inTrip = new Set(trip.stops.flatMap((x) => (x.kind === 'place' ? [x.slug] : [])));
  const candidates = useMemo(() => {
    const own = q ? [] : saved.flatMap((slug) => places[slug] ?? []);
    const all = [...(wantedPlace ? [wantedPlace] : []), ...found, ...own];
    return [...new Map(all.map((p) => [p.slug, p])).values()];
  }, [wantedPlace, found, saved, places, q]);

  const preview = (key: string) => {
    const place = candidates.find((p) => p.slug === key);
    if (!place && key !== FREE) return null;
    const stop: Stop = place ? { id: newId(), kind: 'place', slug: place.slug, minutes: VISIT_MIN[place.category] } : { id: newId(), kind: 'free', label: 'Khoảng nghỉ tự chọn', minutes: 45 };
    const known = place ? { ...places, [place.slug]: place } : places;
    const next = insertAfter(trip, stop, after);
    return { key, place, stop, known, trip: next, s: schedule(next, known) };
  };
  // Giữ id của điểm đang xem trước ổn định giữa các lần render
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => (picked ? preview(picked) : null), [picked, candidates, trip, places, after]);
  const fix = now && (now.s.status === 'tight' || now.s.status === 'late') ? suggestFix(now.trip, now.known, now.stop.id) : null;
  const result = now && (fix && !keep ? { trip: fix.trip, s: fix.schedule } : { trip: now.trip, s: now.s });
  const back = `/chuyen-di/${trip.id}`;
  const until = Math.max(s.returnBy, s.returnSlow ?? 0, now?.s.returnSlow ?? 0);

  const option = (on: boolean, title: string, sub: string, tone: string, pick: () => void) => (
    <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 ${on ? 'border-brand-600 bg-brand-50' : 'border-line'}`}>
      <input type="radio" name="fix" checked={on} onChange={pick} className="size-5 accent-brand-600" />
      <span>
        <span className="block font-semibold">{title}</span>
        <span className={`block text-[15px] ${tone}`}>{sub}</span>
      </span>
    </label>
  );

  const keys = [...candidates.filter((p) => !inTrip.has(p.slug)).map((p) => p.slug), ...(q ? [] : [FREE])].filter((k) => k !== picked);
  return (
    <div className="lg:py-6">
      <div className="flex min-h-14 items-center gap-2">
        <Link href={back} aria-label="Quay lại lịch" className="-ml-2 grid size-11 place-items-center">
          <Icon name="chevron" className="size-6 rotate-180" />
        </Link>
        <h1 className="text-lg font-bold">Thêm điểm</h1>
      </div>
      {trip.stops.length > 0 && (
        <label className="block text-sm text-muted">
          Ghé sau
          <select value={after ?? ''} onChange={(e) => setAfter(e.target.value || null)} className={`${inputCls} mt-1`}>
            <option value="">{trip.origin.label} (đầu chuyến)</option>
            {trip.stops.map((x) => <option key={x.id} value={x.id}>{stopName(x, places)}</option>)}
          </select>
        </label>
      )}

      {now && result && (
        <section aria-live="polite" className="mt-5">
          <p className="flex justify-between text-muted"><span>Đang có</span><span>về {returnRange(s) ?? '--:--'}</span></p>
          <div className="mt-1"><TimeBand s={s} until={until} size="sm" labels={false} /></div>
          <p className="mt-5 text-muted">Thêm {stopName(now.stop, now.known)} ({duration(now.stop.minutes)}), bạn về</p>
          <ReturnRange s={now.s} className="text-5xl leading-tight" />
          <div className="mt-2"><TimeBand s={now.s} until={until} size="lg" /></div>
          <StatusLine s={now.s} className="mt-1" />
          {now.s.status === 'unknown' && <p className="mt-1 text-muted">Thêm xong, nhập số phút đi ở màn Lịch để có giờ về.</p>}
          {fix && (
            <fieldset className="mt-5 space-y-3">
              <legend className="mb-3 text-lg font-bold">Cách để về kịp</legend>
              {option(!keep, fixLabel(fix, now.known), `Về ${returnRange(fix.schedule)}`, 'text-ok', () => setKeep(false))}
              {option(keep, now.s.status === 'late' ? 'Giữ nguyên, chấp nhận trễ' : 'Giữ nguyên, chấp nhận sát giờ', `Về ${returnRange(now.s)}`, toneOf(now.s), () => setKeep(true))}
            </fieldset>
          )}
          {(now.s.status === 'tight' || now.s.status === 'late') && !fix && <p className="mt-3 text-muted">Muốn về kịp thì không thêm điểm này, hoặc bớt điểm khác trong lịch.</p>}
        </section>
      )}

      <section className="mt-6">
        <h2 className="text-lg font-bold">{now ? 'Hoặc thêm điểm khác' : `Gần ${prev?.name ?? trip.origin.label}`}</h2>
        <label className="relative mt-3 block">
          <span className="sr-only">Tìm địa điểm theo tên</span>
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên hoặc món" className={`${inputCls} !pl-11`} />
        </label>
        {state === 'error' && <div className="mt-3"><Notice tone="warn">Chưa tìm được điểm mới, có thể do mất mạng. Bạn vẫn thêm được điểm đã lưu và khoảng nghỉ.</Notice></div>}
        {state === 'loading' && <p role="status" className="mt-3 text-muted">Đang tìm…</p>}
        <ul className="mt-2 divide-y divide-line">
          {keys.map((k) => {
            const p = preview(k);
            if (!p) return null;
            return (
              <li key={k} className="relative flex gap-4 py-3">
                {p.place ? <Thumb place={p.place} /> : <span className="grid size-20 shrink-0 place-items-center rounded-xl bg-canvas"><Icon name="cafe" className="size-7" /></span>}
                <div className="min-w-0">
                  <button type="button" onClick={() => { setPicked(k); setKeep(false); window.scrollTo({ top: 0 }); }} className="text-left text-[17px] font-bold leading-snug after:absolute after:inset-0">
                    {stopName(p.stop, p.known)}
                  </button>
                  <p className="text-muted">{duration(p.stop.minutes)}, về {returnRange(p.s) ?? 'chưa rõ'}</p>
                  <StatusLine s={p.s} className="text-[15px]" />
                </div>
              </li>
            );
          })}
        </ul>
        {state === 'done' && q && keys.length === 0 && <p className="py-4 text-muted">Không tìm thấy địa điểm nào khớp “{q}”.</p>}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:sticky lg:px-0">
        <Link href={back} className={`${btnGhost} min-h-14`}>Hủy</Link>
        <button
          type="button"
          disabled={!result}
          onClick={() => {
            if (!result || !now) return;
            updateTrip(trip.id, () => result.trip, now.place ? [now.place] : []);
            router.push(back);
          }}
          className={`${btnPrimary} min-h-14 flex-1`}
        >
          {result ? `Thêm${returnRange(result.s) ? `, về ${returnRange(result.s)}` : ''}` : 'Chọn một điểm'}
        </button>
      </div>
    </div>
  );
}
