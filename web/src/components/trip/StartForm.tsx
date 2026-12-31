'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FREE_DAY_PATH } from '@/lib/freeDay';
import { INTENTS } from '@/lib/intents';
import { dayLabel, duration, range, travel, VEHICLE_LABEL, VISIT_MIN, isoAt, toMin, type TripPlace, type Vehicle } from '@/lib/trip';
import { setDraft, useTripState, weekendDays } from '@/lib/tripStore';
import type { Intent } from '@/lib/types';
import { Icon, type IconName } from '../Icon';
import { PlaceImage } from '../PlaceImage';
import { OriginPicker } from './OriginPicker';
import { TimeRange } from './TimeRange';
import { btnPrimary, inputCls } from './ui';

const INTENT_ICON: Record<Intent, IconName> = { travel: 'mountain', date: 'heart', food: 'food', cafe: 'cafe', family: 'users' };
const chip = (on: boolean) => `min-h-12 rounded-xl px-2 font-semibold transition ${on ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-600 hover:bg-brand-100'}`;

/** K1: nói mình rảnh lúc nào. */
export function StartForm({ nearby, freeDay }: { nearby: TripPlace[]; freeDay: boolean }) {
  const router = useRouter();
  const { draft, ready } = useTripState();
  const [intent, setIntent] = useState<Intent>('travel');
  const [open, setOpen] = useState<'origin' | 'group' | null>(null);
  const [pickDate, setPickDate] = useState(false);
  const days = ready ? weekendDays() : [];
  const other = pickDate || (ready && !days.includes(draft.date));
  const windowMin = toMin(isoAt(draft.date, draft.end)) - toMin(isoAt(draft.date, draft.start));

  const near = nearby.flatMap((place) => {
    const leg = place.latitude != null && place.longitude != null ? travel(draft.origin, { lat: place.latitude, lng: place.longitude }, draft.vehicle) : null;
    return leg && leg.slow * 2 + VISIT_MIN[place.category] <= windowMin ? [{ place, leg }] : [];
  });

  const row = (key: 'origin' | 'group', icon: IconName, text: string) => (
    <button type="button" aria-expanded={open === key} onClick={() => setOpen(open === key ? null : key)} className="flex min-h-14 w-full items-center gap-3 border-t border-line text-left">
      <Icon name={icon} className="size-6 shrink-0 text-muted" />
      <span className="min-w-0 flex-1 truncate">{text}</span>
      <span className="font-semibold text-brand-600">{open === key ? 'Xong' : 'Đổi'}</span>
    </button>
  );

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 md:pt-8">
      {freeDay && (
        <Link href={FREE_DAY_PATH} className="mb-6 flex min-h-14 items-center gap-3 rounded-2xl bg-gold-50 px-4 py-2 font-semibold text-gold-700 ring-1 ring-inset ring-gold-200">
          <Icon name="tag" className="size-6 shrink-0" />
          <span className="flex-1">Ngày 1/1/2027: 17 điểm ở Hà Nội miễn phí vé vào cổng</span>
          <Icon name="chevron" className="size-5 shrink-0" />
        </Link>
      )}
      <div className="flex items-end justify-between">
        <div className="pb-6">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">Bạn rảnh <br className="md:hidden" />từ mấy giờ?</h1>
          <p className="mt-3 hidden text-lg text-muted md:block">Chọn giờ đi và giờ phải về. ĐiĐâuĐi xếp chuyến kịp giờ về nhà.</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh nhỏ trong public */}
        <img src="/mit.png" alt="" className="-mb-1 size-32 shrink-0 md:size-44" />
      </div>

      <form
        className={`rounded-3xl bg-surface p-4 md:p-6 ${ready ? '' : 'invisible'}`}
        onSubmit={(e) => {
          e.preventDefault();
          router.push(`/goi-y?intent=${intent}`);
        }}
      >
        <div role="group" aria-label="Ngày đi" className="grid grid-cols-3 gap-2 md:max-w-md">
          {days.map((d) => (
            <button key={d} type="button" aria-pressed={!other && draft.date === d} onClick={() => { setPickDate(false); setDraft({ date: d }); }} className={chip(!other && draft.date === d)}>
              {dayLabel(d)}
            </button>
          ))}
          <button type="button" aria-pressed={other} onClick={() => setPickDate(true)} className={chip(other)}>
            {other && !days.includes(draft.date) ? dayLabel(draft.date) : 'Ngày khác'}
          </button>
        </div>
        {other && (
          <label className="mt-3 block text-sm text-muted md:max-w-md">
            Ngày đi
            <input type="date" required value={draft.date} min={new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)} onChange={(e) => e.target.value && setDraft({ date: e.target.value })} className={`${inputCls} mt-1`} />
          </label>
        )}

        <div className="mt-5">
          <TimeRange start={draft.start} end={draft.end} onChange={setDraft} />
        </div>

        <fieldset className="mt-5">
          <legend className="text-muted">Muốn đi kiểu gì?</legend>
          <div className="mt-2 grid grid-cols-5 gap-1.5 md:gap-3">
            {INTENTS.map((i) => (
              <button key={i.id} type="button" aria-pressed={intent === i.id} onClick={() => setIntent(i.id)} className={`${chip(intent === i.id)} flex min-h-[68px] flex-col items-center justify-center gap-1 !px-0 text-[13px] md:min-h-14 md:flex-row md:gap-2 md:text-base`}>
                <Icon name={INTENT_ICON[i.id]} className="size-6" />
                {i.short}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-5">
          {row('origin', 'pin', `Từ ${draft.origin.label}`)}
          {open === 'origin' && (
            <div className="pb-4">
              <OriginPicker value={draft.origin} onChange={(origin) => setDraft({ origin })} />
            </div>
          )}
          {row('group', draft.vehicle, `${VEHICLE_LABEL[draft.vehicle][0]!.toUpperCase()}${VEHICLE_LABEL[draft.vehicle].slice(1)}, ${draft.people} người`)}
          {open === 'group' && <GroupPicker vehicle={draft.vehicle} people={draft.people} onChange={setDraft} />}
        </div>
        <button type="submit" className={`${btnPrimary} mt-3 min-h-14 w-full text-lg`}>
          Xếp chuyến cho tôi
        </button>
      </form>

      {near.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold">Gần đủ để về trong ngày</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4">
            {near.map(({ place, leg }) => (
              <li key={place.slug} className="relative">
                <PlaceImage place={place} className="h-24 rounded-2xl md:h-32" />
                <Link href={`/dia-diem/${place.slug}`} className="mt-2 block font-bold after:absolute after:inset-0">
                  {place.name}
                </Link>
                <p className="text-sm text-muted">
                  {range(leg.fast, leg.slow, duration)} {VEHICLE_LABEL[draft.vehicle]}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Link href="/tinh-thanh" className="mt-6 flex min-h-14 items-center gap-3 border-y border-line font-semibold text-brand-600">
        <Icon name="search" className="size-6" />
        <span className="flex-1">Tìm địa điểm cả nước</span>
        <Icon name="chevron" className="size-5" />
      </Link>
    </div>
  );
}

export function GroupPicker({ vehicle, people, onChange }: { vehicle: Vehicle; people: number; onChange: (v: { vehicle?: Vehicle; people?: number }) => void }) {
  return (
    <div className="space-y-3 pb-4">
      <div role="group" aria-label="Phương tiện" className="grid grid-cols-3 gap-2">
        {(Object.keys(VEHICLE_LABEL) as Vehicle[]).map((v) => (
          <button key={v} type="button" aria-pressed={vehicle === v} onClick={() => onChange({ vehicle: v })} className={`${chip(vehicle === v)} flex items-center justify-center gap-1.5 whitespace-nowrap !px-1`}>
            <Icon name={v} className="size-5" />
            <span className="first-letter:uppercase">{VEHICLE_LABEL[v]}</span>
          </button>
        ))}
      </div>
      <label className="block text-sm text-muted">
        Số người
        <select value={people} onChange={(e) => onChange({ people: +e.target.value })} className={`${inputCls} mt-1`}>
          {Array.from({ length: Math.max(12, people) }, (_, i) => <option key={i} value={i + 1}>{i + 1} người</option>)}
        </select>
      </label>
    </div>
  );
}
