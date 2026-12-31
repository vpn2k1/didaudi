'use client';

import Link from 'next/link';
import { useState } from 'react';
import { clock, dateOf, duration, isoAt, moveStop, range, returnRange, stopName, suggestFix, VEHICLE_LABEL, withStops, type Fix, type Leg, type Places, type ScheduledStop, type Stop, type Trip } from '@/lib/trip';
import { updateTrip } from '@/lib/tripStore';
import { Icon } from '../Icon';
import type { TripProps } from './TripScreen';
import { btnGhost, btnPrimary, btnText, inputCls, placeOf, Thumb } from './ui';

export const fixLabel = (f: Fix, places: Places) => (f.kind === 'remove' ? `Bỏ ${stopName(f.stop, places)}` : `Rút ${stopName(f.stop, places)} còn ${f.minutes} phút`);
const legText = (leg: Leg) => `${range(leg.fast, leg.slow, duration)}${leg.km != null ? `, khoảng ${Math.max(1, Math.round(leg.km))} km` : ''}`;

/** L1: xem và sửa cả ngày. */
export function Itinerary({ trip, places, s, selected, onSelect }: TripProps & { selected: string | null; onSelect: (slug: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const save = (fn: (t: Trip) => Trip) => updateTrip(trip.id, fn);
  const patch = (id: string, change: Partial<Stop>) => save((t) => ({ ...t, stops: t.stops.map((x) => (x.id === id ? ({ ...x, ...change } as Stop) : x)) }));
  const fix = s.status === 'tight' || s.status === 'late' ? suggestFix(trip, places) : null;
  const group = `${trip.people} người, ${VEHICLE_LABEL[trip.vehicle]}`;

  return (
    <div className="pt-5">
      {(s.status === 'tight' || s.status === 'late') && (
        <section aria-labelledby="fix" className="mb-5 rounded-2xl bg-canvas p-4">
          <h2 id="fix" className="font-bold">Cách để về kịp</h2>
          {fix ? (
            <button type="button" onClick={() => save(() => fix.trip)} className={`${btnGhost} mt-2 w-full !justify-start py-2 text-left`}>
              <span>
                {fixLabel(fix, places)}
                <span className="block text-sm text-ok">Về {returnRange(fix.schedule)}</span>
              </span>
            </button>
          ) : (
            <p className="mt-1 text-muted">Rút bớt hay bỏ một điểm vẫn chưa đủ để về kịp. Hãy bỏ thêm điểm hoặc lùi giờ phải về.</p>
          )}
        </section>
      )}
      {s.conflict && (
        <section role="alert" className="mb-5 rounded-2xl bg-canvas p-4">
          <h2 className="font-bold text-late">Hai giờ hẹn trùng nhau</h2>
          <p className="mt-1">{s.conflict.map((x) => `${stopName(x, places)} hẹn ${clock(Date.parse(x.fixedStart!) / 60_000)}`).join(', ')}. Đổi giờ một trong hai điểm.</p>
          {s.conflict.map((x) => (
            <button key={x.id} type="button" onClick={() => setOpen(x.id)} className={`${btnText} mr-5`}>Đổi giờ {stopName(x, places)}</button>
          ))}
        </section>
      )}

      <ol>
        <Row time={clock(s.startAt)} bar="bg-move" title={`Rời ${trip.origin.label}`} sub={group} />
        {s.stops.map((x, i) => {
          const place = placeOf(x.stop, places);
          const name = stopName(x.stop, places);
          return (
            <li key={x.stop.id}>
              {x.leg && <LegRow vehicle={trip.vehicle} leg={x.leg} onMinutes={(m) => patch(x.stop.id, { travelMinutes: m })} />}
              <div className={`relative grid grid-cols-[52px_10px_minmax(0,1fr)_auto] gap-x-3 rounded-xl py-1 ${place && selected === place.slug ? 'bg-brand-50' : ''}`}>
                <p className="pt-0.5 font-bold tabular-nums">{x.start == null ? '--:--' : clock(x.start)}</p>
                <span aria-hidden className="rounded-full bg-gold-400" />
                <div className="min-w-0 pb-3">
                  <h3 className="text-[17px] font-bold leading-snug">
                    {place ? <button type="button" className="text-left" onClick={() => onSelect(place.slug)}>{name}</button> : name}
                  </h3>
                  <p className="text-muted">{place ? `Ở lại ${duration(x.stop.minutes)}` : duration(x.stop.minutes)}{x.stop.fixedStart && `, hẹn ${clock(Date.parse(x.stop.fixedStart) / 60_000)}`}</p>
                  {x.lateBy > 0 && <p className="font-semibold text-late">Có thể tới muộn {duration(x.lateBy)} so với giờ hẹn</p>}
                  {place?.openStatus === 'unknown' && <p className="text-gold-700">Chưa rõ giờ mở cửa</p>}
                  {x.stop.note && <p className="mt-1 whitespace-pre-line text-sm">{x.stop.note}</p>}
                </div>
                <div className="flex items-start gap-1">
                  {place && <Thumb place={place} className="size-[72px]" />}
                  <button type="button" aria-expanded={open === x.stop.id} aria-label={`Sửa ${name}`} onClick={() => setOpen(open === x.stop.id ? null : x.stop.id)} className="grid h-11 w-9 place-items-center text-muted hover:text-brand-600">
                    <Icon name="more" className="size-6" strokeWidth={3} />
                  </button>
                </div>
              </div>
              {open === x.stop.id && (
                <StopEditor
                  x={x}
                  name={name}
                  slug={place?.slug}
                  first={i === 0}
                  last={i === s.stops.length - 1}
                  date={dateOf(trip.startAt)}
                  onPatch={(c) => patch(x.stop.id, c)}
                  onMove={(by) => save((t) => moveStop(t, x.stop.id, by))}
                  onRemove={() => { setOpen(null); save((t) => withStops(t, t.stops.filter((y) => y.id !== x.stop.id))); }}
                />
              )}
            </li>
          );
        })}
        {s.returnLeg && <li><LegRow vehicle={trip.vehicle} leg={s.returnLeg} onMinutes={(returnMinutes) => save((t) => ({ ...t, returnMinutes }))} /></li>}
        {trip.stops.length > 0 && (
          <Row
            time={s.returnSlow == null ? '--:--' : clock(s.returnSlow)}
            bar="bg-move"
            title={`Về tới ${trip.origin.label}`}
            sub={s.returnFast == null ? 'Nhập số phút cho đoạn còn thiếu để có giờ về' : s.returnFast === s.returnSlow ? '' : `Đường thông thì ${clock(s.returnFast)}`}
          />
        )}
      </ol>
      {trip.stops.length === 0 && <p className="py-6 text-muted">Chuyến này chưa có điểm nào. Thêm một điểm để biết mấy giờ về.</p>}

      <p className="mt-3 flex gap-2 text-sm text-muted">
        <Icon name="info" className="mt-0.5 size-5 shrink-0" />
        Giờ trong lịch tính theo lúc đường chậm. Thời gian đi là ước tính từ khoảng cách, chưa tính kẹt xe.
      </p>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:border-0 lg:px-0 lg:pb-8">
        <Link href={`/chuyen-di/${trip.id}/them-diem`} className={`${btnPrimary} min-h-14 w-full`}>
          <Icon name="plus" className="size-5" /> Thêm điểm
        </Link>
      </div>
    </div>
  );
}

function Row({ time, bar, title, sub }: { time: string; bar: string; title: string; sub: string }) {
  return (
    <li className="grid grid-cols-[52px_10px_minmax(0,1fr)] gap-x-3 py-1">
      <p className="pt-0.5 font-bold tabular-nums">{time}</p>
      <span aria-hidden className={`rounded-full ${bar}`} />
      <div className="pb-2">
        <h3 className="text-[17px] font-bold leading-snug">{title}</h3>
        <p className="text-muted">{sub}</p>
      </div>
    </li>
  );
}

function LegRow({ vehicle, leg, onMinutes }: { vehicle: Trip['vehicle']; leg: Leg | 'unknown'; onMinutes: (m: number | undefined) => void }) {
  const [editing, setEditing] = useState(false);
  const unknown = leg === 'unknown';
  return (
    <div className="grid grid-cols-[52px_10px_minmax(0,1fr)] gap-x-3 py-1">
      <span />
      <span aria-hidden className="mx-auto w-1 bg-move" />
      <div className="py-1">
        <div className="flex items-center gap-2 text-muted">
          <Icon name={unknown ? 'warn' : vehicle} className={`size-5 shrink-0 ${unknown ? 'text-gold-700' : ''}`} />
          <span className={`min-w-0 flex-1 ${unknown ? 'font-semibold text-gold-700' : ''}`}>{unknown ? 'Chưa tính được đoạn này' : legText(leg)}{!unknown && leg.manual && ' (bạn nhập)'}</span>
          {!unknown && <button type="button" onClick={() => setEditing(!editing)} aria-expanded={editing} aria-label="Sửa số phút đi đường" className="min-h-11 px-1 text-sm font-semibold text-brand-600">Sửa</button>}
        </div>
        {(unknown || editing) && (
          <form
            className="flex flex-wrap items-end gap-2 pb-2"
            onSubmit={(e) => {
              e.preventDefault();
              onMinutes(Number(new FormData(e.currentTarget).get('m')));
              setEditing(false);
            }}
          >
            <label className="text-sm text-muted">
              Số phút đi đoạn này
              <input name="m" type="number" inputMode="numeric" min={1} max={1440} required defaultValue={unknown ? undefined : leg.slow} className={`${inputCls} mt-1 !w-36`} />
            </label>
            <button type="submit" className={btnPrimary}>Lưu</button>
            {!unknown && leg.manual && <button type="button" onClick={() => { onMinutes(undefined); setEditing(false); }} className={btnGhost}>Dùng ước tính</button>}
          </form>
        )}
      </div>
    </div>
  );
}

interface EditorProps {
  x: ScheduledStop;
  name: string;
  slug?: string;
  first: boolean;
  last: boolean;
  date: string;
  onPatch: (c: Partial<Stop>) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}
function StopEditor({ x: { stop }, name, slug, first, last, date, onPatch, onMove, onRemove }: EditorProps) {
  const fixed = stop.fixedStart ? clock(Date.parse(stop.fixedStart) / 60_000) : '';
  const step = 'grid size-12 place-items-center rounded-xl border-2 border-line text-brand-600 disabled:opacity-40';
  return (
    <div role="group" aria-label={`Sửa ${name}`} className="mb-3 space-y-4 rounded-2xl bg-canvas p-4">
      <div className="flex items-center justify-between gap-2">
        <span>Thời gian ở lại</span>
        <span className="flex items-center gap-2">
          <button type="button" aria-label="Bớt 15 phút" disabled={stop.minutes <= 15} onClick={() => onPatch({ minutes: Math.max(15, stop.minutes - 15) })} className={step}><Icon name="minus" className="size-5" /></button>
          <output className="w-24 text-center font-bold">{duration(stop.minutes)}</output>
          <button type="button" aria-label="Thêm 15 phút" disabled={stop.minutes >= 720} onClick={() => onPatch({ minutes: stop.minutes + 15 })} className={step}><Icon name="plus" className="size-5" /></button>
        </span>
      </div>
      <label className="flex items-center justify-between gap-2">
        Giờ hẹn (nếu có)
        <span className="flex items-center gap-2">
          <input type="time" value={fixed} onChange={(e) => onPatch({ fixedStart: e.target.value ? isoAt(date, e.target.value) : undefined })} className={`${inputCls} !w-36`} />
        </span>
      </label>
      <label className="block text-sm text-muted">
        Ghi chú
        <textarea defaultValue={stop.note} rows={2} maxLength={500} onBlur={(e) => (e.target.value.trim() || undefined) !== stop.note && onPatch({ note: e.target.value.trim() || undefined })} className={`${inputCls} mt-1 !h-auto py-2`} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={first} onClick={() => onMove(-1)} className={btnGhost}><Icon name="up" className="size-5" /> Lên trước</button>
        <button type="button" disabled={last} onClick={() => onMove(1)} className={btnGhost}><Icon name="up" className="size-5 rotate-180" /> Xuống sau</button>
      </div>
      <div className="flex justify-between">
        {slug ? <Link href={`/dia-diem/${slug}`} className={btnText}>Xem địa điểm</Link> : <span />}
        <button type="button" onClick={onRemove} className="min-h-11 font-semibold text-late">Bỏ khỏi chuyến</button>
      </div>
    </div>
  );
}
