'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { clientApi } from '@/lib/api';
import { BUDGETS, type IntentConfig } from '@/lib/intents';
import { chooseOptions, planParams } from '@/lib/options';
import { clock, dayLabel, duration, range, returnRange, travelTotal, VEHICLE_LABEL, type Trip } from '@/lib/trip';
import { addTrip, setDraft, useTripState } from '@/lib/tripStore';
import type { PlanOption } from '@/lib/types';
import { Icon } from '../Icon';
import { Chip, Notice, Skeleton } from '../ui';
import { BandLegend, btnGhost, btnPrimary, btnText, Empty, inputCls, Loading, StatusLine, Thumb, TimeBand } from './ui';

const fingerprint = (t: Trip) => JSON.stringify([t.startAt, t.returnBy, t.origin, t.vehicle, t.people, t.stops.map((s) => (s.kind === 'place' ? s.slug : s.label))]);

/** K2: chọn 1 trong tối đa 3 chuyến. API chọn cụm điểm, giờ về tính tại máy. */
export function TripOptions({ intent, provinceNames, provinceOrigin }: { intent: IntentConfig; provinceNames: Record<string, string>; provinceOrigin: Trip['origin'] | null }) {
  const router = useRouter();
  const { draft: saved, trips, ready } = useTripState();
  const [prefs, setPrefs] = useState<string[]>([]);
  const [budget, setBudget] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; options: PlanOption[] | null }>({ key: '', options: null });

  // Mở từ trang tỉnh: xuất phát từ trung tâm tỉnh đó
  useEffect(() => {
    if (provinceOrigin) setDraft({ origin: provinceOrigin });
  }, [provinceOrigin]);
  const draft = useMemo(() => (provinceOrigin ? { ...saved, origin: provinceOrigin } : saved), [saved, provinceOrigin]);

  const key = JSON.stringify(planParams(draft, intent.id, { prefs: prefs.join(',') || undefined, budget: budget || undefined }));
  useEffect(() => {
    if (!ready) return;
    const ctrl = new AbortController();
    clientApi
      .plan(JSON.parse(key), ctrl.signal)
      .then((r) => setResult({ key, options: r.plan.options }))
      .catch(() => !ctrl.signal.aborted && setResult({ key, options: null }));
    return () => ctrl.abort();
  }, [key, ready, attempt]);

  const loading = result.key !== key;
  const { chosen, earliest } = useMemo(() => (result.options ? chooseOptions(draft, result.options) : { chosen: [], earliest: null }), [draft, result.options]);
  if (!ready) return <Loading />;

  const allOk = chosen.every((o) => o.schedule.status === 'ok');
  const until = Math.max(...chosen.map((o) => Math.max(o.schedule.returnBy, o.schedule.returnSlow ?? 0)));
  const earliestClock = earliest != null && clock(earliest) > draft.start ? clock(earliest) : null;
  const failed = !loading && !result.options;

  return (
    <div className="mx-auto max-w-5xl px-4 pt-3 md:pt-8">
      <Link href="/" className="flex min-h-12 items-center gap-2 font-semibold hover:text-brand-600">
        <Icon name="chevron" className="size-5 rotate-180" />
        <span className="min-w-0 truncate">
          {dayLabel(draft.date)}, {draft.start} – {draft.end}, {VEHICLE_LABEL[draft.vehicle]}, {draft.people} người
        </span>
        <span className="sr-only">Đổi lựa chọn</span>
      </Link>
      <h1 aria-live="polite" className="mt-3 text-3xl font-extrabold tracking-tight md:text-5xl">
        {loading ? 'Đang xếp chuyến…' : failed ? 'Chưa xếp được chuyến' : chosen.length ? `${chosen.length} chuyến ${allOk ? 'về kịp' : 'phải về trước'} ${draft.end}` : `Không có chuyến nào về kịp ${draft.end}`}
      </h1>
      <p className="mt-1 text-muted">
        {intent.short}, đi từ {draft.origin.label}
      </p>

      <details className="mt-3">
        <summary className={`${btnText} cursor-pointer`}>
          Lọc theo sở thích và mức giá{prefs.length + (budget ? 1 : 0) > 0 && ` (${prefs.length + (budget ? 1 : 0)})`}
        </summary>
        <div className="space-y-3 pb-3">
          {intent.prefs.length > 0 && (
            <div role="group" aria-label="Sở thích" className="flex flex-wrap gap-2">
              {intent.prefs.map((o) => (
                <Chip key={o.value} active={prefs.includes(o.value)} onClick={() => setPrefs(prefs.includes(o.value) ? prefs.filter((x) => x !== o.value) : [...prefs, o.value])}>
                  {o.label}
                </Chip>
              ))}
            </div>
          )}
          <label className="block max-w-xs text-sm text-muted">
            Mức giá mỗi người (ước tính)
            <select value={budget} onChange={(e) => setBudget(e.target.value)} className={`${inputCls} mt-1`}>
              {BUDGETS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
            </select>
          </label>
        </div>
      </details>

      {loading ? (
        <div className="mt-4 space-y-8" aria-hidden>
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
        </div>
      ) : failed ? (
        <div className="mt-4 space-y-4">
          <Notice tone="error">Không gọi được máy chủ gợi ý. Kiểm tra mạng rồi thử lại.</Notice>
          <button type="button" onClick={() => { setResult({ key: '', options: null }); setAttempt(attempt + 1); }} className={btnPrimary}>Thử lại</button>
        </div>
      ) : chosen.length === 0 ? (
        <Empty
          title={earliestClock ? `Sớm nhất là ${earliestClock}` : 'Chưa có chuyến phù hợp'}
          action={
            <>
              {earliestClock && <button type="button" onClick={() => setDraft({ end: earliestClock })} className={btnPrimary}>Đổi giờ về thành {earliestClock}</button>}
              <Link href="/" className={btnGhost}>Đổi lựa chọn</Link>
            </>
          }
        >
          {earliestClock ? `Chuyến ngắn nhất từ ${draft.origin.label} về lúc ${earliestClock}.` : 'Chưa có địa điểm phù hợp trong tầm đi. Thử bỏ bớt bộ lọc, đổi nơi đi hoặc phương tiện.'}
        </Empty>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-line">
            {chosen.map((o, i) => {
              const total = travelTotal(o.schedule)!;
              const where = [...new Set(o.places.map((p) => provinceNames[p.provinceSlug ?? '']).filter(Boolean))].join(', ');
              const hasMeal = o.trip.stops.some((s) => s.kind === 'free');
              return (
                <li key={o.places.map((p) => p.slug).join()} className={`relative py-6 md:grid md:grid-cols-[320px_1fr_190px] md:gap-6 ${i === 0 ? 'pt-0 md:pt-6' : ''}`}>
                  <div className={`flex gap-4 ${i === 0 ? 'max-md:flex-col' : ''}`}>
                    <Thumb place={o.places[0]} className={i === 0 ? 'h-44 w-full md:size-24' : 'size-20 md:size-24'} />
                    <div className="min-w-0">
                      <h2 className="text-xl font-bold leading-snug">
                        <button
                          type="button"
                          className="text-left after:absolute after:inset-0"
                          onClick={() => {
                            // Đã mở đúng chuyến này mà chưa sửa gì thì mở lại, không tạo bản trùng
                            const same = trips.find((t) => t.revision === 0 && fingerprint(t) === fingerprint(o.trip));
                            if (!same) addTrip(o.trip, o.places);
                            router.push(`/chuyen-di/${(same ?? o.trip).id}`);
                          }}
                        >
                          {o.trip.title}
                        </button>
                      </h2>
                      <p className="text-muted">
                        {where}, {o.places.length} điểm{hasMeal && ' và bữa ăn'}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 md:mt-1">
                    <TimeBand s={o.schedule} until={until} />
                    <p className="mt-2 text-muted max-md:hidden">{range(total.fast, total.slow, duration)} trên đường</p>
                  </div>
                  <div className="mt-2">
                    <p className="text-lg font-bold tabular-nums">Về {returnRange(o.schedule)}</p>
                    <StatusLine s={o.schedule} className="text-[15px]" />
                    <p className="mt-1 text-muted md:hidden">{range(total.fast, total.slow, duration)} trên đường</p>
                    <p aria-hidden className={`${btnText} max-md:hidden`}>Xem lịch <Icon name="chevron" /></p>
                  </div>
                </li>
              );
            })}
          </ul>
          <BandLegend />
          {chosen.length < 3 && <p className="mt-4 text-muted">Chỉ có {chosen.length} chuyến vừa khoảng giờ này. Nới giờ về hoặc đổi nơi đi để có thêm.</p>}
          <p className="mt-4 flex gap-2 text-sm text-muted">
            <Icon name="info" className="mt-0.5 size-4 shrink-0" />
            Thời gian đi là ước tính từ khoảng cách, chưa tính kẹt xe. Phần lớn địa điểm chưa rõ giờ mở cửa, hãy kiểm tra trước khi đi.
          </p>
        </>
      )}
    </div>
  );
}
