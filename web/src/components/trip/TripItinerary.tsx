'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '../Icon';
import { Notice, Pill } from '../ui';
import { vnd } from '@/mocks/format';
import { PLACES } from '@/mocks/data';
import { updateTrip } from '@/mocks/store';
import type { Trip, TripDay, Visit } from '@/mocks/types';
import { findConflict, projectPins, relink, slackMin, lastDay } from './tripLogic';
import { btnGhost, btnGold, btnPrimary, card, DEMO_NOTE, field, TripGate, useUiState } from './TripUi';

export function TripItinerary({ id }: { id: string }) {
  return <TripGate id={id}>{(trip) => <Body trip={trip} />}</TripGate>;
}

/** ?state=conflict: dựng sẵn hai mốc khóa giờ trùng ở ngày 2 để xem frame S3. */
function demoConflict(t: Trip): Trip {
  const i = Math.min(1, t.days.length - 1);
  const d = t.days[i]!;
  const v = d.visits[1];
  if (!v || findConflict(d)) return t;
  return { ...t, days: t.days.map((x, k) => (k === i ? { ...x, visits: x.visits.map((y) => (y.id === v.id ? { ...y, start: d.visits[0]!.start, lock: 'time' as const } : y.id === d.visits[0]!.id ? { ...y, lock: 'time' as const } : y)) } : x)) };
}

function Body({ trip: base }: { trip: Trip }) {
  const router = useRouter();
  const sp = useSearchParams();
  const st = useUiState();
  const trip = st === 'conflict' ? demoConflict(base) : base;
  const [dayIdx, setDayIdx] = useState(() => Math.min(Math.max(Number(sp.get('day') ?? 2) - 1, 0), trip.days.length - 1));
  const [editing, setEditing] = useState<string | null>(null);
  const day = trip.days[dayIdx]!;
  const conflict = findConflict(day);
  const slack = slackMin(trip);
  const cost = trip.costs.every((c) => c.highVnd != null) ? trip.costs.reduce((s, c) => s + (c.highVnd ?? 0), 0) : null;
  const editVisit = day.visits.find((v) => v.id === editing);

  const save = (visits: Visit[]) => updateTrip(trip.id, (t) => ({ ...t, days: t.days.map((d, i) => (i === dayIdx ? relink(d, visits) : d)) }));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 md:py-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-muted">{trip.startAt.slice(8, 10)} — {trip.endAt.slice(8, 10)} / {trip.endAt.slice(5, 7)} / {trip.endAt.slice(0, 4)}</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-3xl">{trip.title}</h1>
          <p className="text-sm text-muted">Hành trình {trip.days.length} ngày · {trip.people} khách · {trip.vehicle === 'motorbike' ? 'Xe máy' : trip.vehicle === 'car' ? 'Ô tô' : 'Xe khách'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/chuyen-di/${trip.id}/ban-do`} className={btnGhost}><Icon name="map" />Bản đồ</Link>
          <Link href={`/chuyen-di/${trip.id}/them-diem`} className={btnPrimary}>Thêm điểm dừng</Link>
        </div>
      </div>

      <div role="tablist" aria-label="Chọn ngày" className="mb-4 flex gap-2 overflow-x-auto">
        {trip.days.map((d, i) => (
          <button key={d.date} role="tab" aria-selected={i === dayIdx} type="button" onClick={() => { setDayIdx(i); setEditing(null); }}
            className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-bold ${i === dayIdx ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700 hover:bg-brand-100'}`}>{d.label}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          {conflict && (
            <div role="alert" className={`${card} border-gold-300 bg-gold-50 p-5`}>
              <h2 className="text-lg font-extrabold text-ink">Hai mốc giờ bị trùng</h2>
              <ul className="mt-2 space-y-1.5">
                {conflict.map((v) => (
                  <li key={v.id} className="flex items-center justify-between rounded-[14px] bg-white px-4 py-2.5 font-bold">
                    <span>{v.start} · {PLACES[v.placeId]!.name}</span><Pill tone="warn">Đã khóa</Pill>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                <button type="button" className={btnPrimary} onClick={() => setEditing(conflict[1].id)}>Sửa mốc thời gian</button>
                <Link href="/" className={btnGhost}>Về khám phá</Link>
              </div>
            </div>
          )}

          <ol className={`${card} divide-y divide-line`} aria-label={`Lịch ${day.label}`}>
            {day.visits.map((v, i) => {
              const p = PLACES[v.placeId]!;
              const leg = day.legs.find((l) => l.fromVisitId === v.id);
              return (
                <li key={v.id} className="min-w-0 p-4">
                  <div className="flex items-center gap-3">
                    <span className="w-14 shrink-0 font-extrabold text-brand-700">{v.start}</span>
                    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-ink">{p.name}</p>
                      <p className="text-sm text-muted [overflow-wrap:anywhere]">
                        {v.durationMin ? `${v.durationMin} phút` : p.area}
                        {v.lock === 'time' && ' · Giờ đã khóa'}{v.lock === 'must' && ' · Điểm bắt buộc'}{v.done && ' · Đã xong'}
                        {!p.verified && ' · Chưa xác minh'}
                      </p>
                    </div>
                    <button type="button" aria-label={`Sửa lần ghé ${p.name}`} onClick={() => setEditing(v.id)} className="grid size-10 place-items-center rounded-full text-brand-700 hover:bg-brand-50">
                      <Icon name="chevron" className="size-5" />
                    </button>
                  </div>
                  {leg && <p className="ml-0 mt-2 text-sm text-muted md:ml-[4.5rem]">{leg.minutes} phút đi xe</p>}
                </li>
              );
            })}
          </ol>
          <Link href={`/chuyen-di/${trip.id}/them-diem`} className={`${card} flex items-center gap-3 p-4 font-bold text-brand-700 hover:bg-brand-50`}>
            <Icon name="map" className="size-5" />Thêm điểm trên bản đồ
          </Link>
          <p className="text-xs text-muted">{DEMO_NOTE}</p>
        </div>

        <aside aria-label="Tổng quan chuyến đi" className="min-w-0 space-y-4">
          <MapPreview trip={trip} day={day} dayIdx={dayIdx} />
          <div className={`${card} p-5 ${slack < 0 ? 'border-red-200 bg-red-50' : ''}`}>
            <p className="font-extrabold text-ink">Dự kiến về {trip.origin} lúc {lastDay(trip).endAt}</p>
            <p className="text-sm text-muted">{slack >= 0 ? `Còn ${slack} phút trước giờ về đã đặt.` : `Trễ ${-slack} phút so với giờ về đã đặt.`}</p>
          </div>
          <div className={`${card} space-y-3 p-5`}>
            <h2 className="font-extrabold text-ink">Tổng quan chuyến đi</h2>
            {[['Giờ về muộn nhất', `${trip.returnDeadline} · ${trip.endAt.slice(8, 10)}/${trip.endAt.slice(5, 7)}`],
              ['Ngân sách nhóm', vnd(trip.budgetPerPersonVnd * trip.people)],
              ['Dự toán mỗi người', cost == null ? 'Chưa có giá' : vnd(Math.round(cost / trip.people))]].map(([k, v]) => (
              <div key={k} className="flex flex-wrap justify-between gap-x-3"><span className="text-muted">{k}</span><span className="font-bold">{v}</span></div>
            ))}
            <Link href={`/chuyen-di/${trip.id}/chi-phi`} className="block text-sm font-bold text-brand-700">Xem chi phí</Link>
          </div>
        </aside>
      </div>

      {editVisit && (
        <EditSheet key={editVisit.id} day={day} visit={editVisit} onClose={() => setEditing(null)}
          onSave={(visits) => { save(visits); setEditing(null); if (st) router.replace(`/chuyen-di/${trip.id}`); }} />
      )}
    </div>
  );
}

function EditSheet({ day, visit, onClose, onSave }: { day: TripDay; visit: Visit; onClose: () => void; onSave: (v: Visit[]) => void }) {
  const p = PLACES[visit.placeId]!;
  const [start, setStart] = useState(visit.start);
  const [dur, setDur] = useState(visit.durationMin);
  const [lock, setLock] = useState(visit.lock === 'time');
  const idx = day.visits.findIndex((v) => v.id === visit.id);
  const [pos, setPos] = useState(idx);
  const [removed, setRemoved] = useState(false);
  const fixed = visit.lock === 'must' || visit.durationMin === 0;

  const apply = () => {
    const next = day.visits.filter((v) => v.id !== visit.id);
    if (!removed) next.splice(pos, 0, { ...visit, start, durationMin: dur, lock: visit.lock === 'must' ? 'must' : lock ? 'time' : null });
    onSave(next);
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="Sửa lần ghé" className="fixed inset-0 z-40 flex items-end justify-center bg-brand-900/40 p-0 md:items-center md:p-6">
      <div className="max-h-dvh w-full max-w-md space-y-4 overflow-y-auto rounded-t-[20px] bg-white p-5 md:rounded-[20px]">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Sửa lần ghé</h2>
          <button type="button" aria-label="Đóng" onClick={onClose} className="grid size-10 place-items-center rounded-full hover:bg-brand-50"><Icon name="x" /></button>
        </div>
        <p className="font-bold text-brand-700">{p.name} · {day.label}</p>
        <div><label htmlFor="e-start" className="mb-1.5 block text-sm font-bold text-muted">Bắt đầu</label>
          <input id="e-start" type="time" className={field} value={start} onChange={(e) => setStart(e.target.value)} disabled={removed} /></div>
        <div><p className="mb-1.5 text-sm font-bold text-muted">Thời lượng</p>
          <div className="flex h-12 items-center justify-between rounded-[14px] border border-line px-2">
            <button type="button" aria-label="Giảm 15 phút" disabled={fixed || dur <= 15} onClick={() => setDur(dur - 15)} className="size-9 rounded-full text-xl font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-30">−</button>
            <span className="font-bold" aria-live="polite">{dur} phút</span>
            <button type="button" aria-label="Tăng 15 phút" disabled={fixed || dur >= 480} onClick={() => setDur(dur + 15)} className="size-9 rounded-full text-xl font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-30">+</button>
          </div></div>
        <label className="flex items-center justify-between rounded-[14px] border border-line px-4 py-3 font-bold">
          Khóa giờ
          <input type="checkbox" className="size-5 accent-[#204bd9]" checked={lock || visit.lock === 'must'} disabled={visit.lock === 'must'} onChange={(e) => setLock(e.target.checked)} />
        </label>
        <div className="flex items-center justify-between rounded-[14px] border border-line px-4 py-2">
          <span className="font-bold">Vị trí {pos + 1}/{day.visits.length}</span>
          <span className="flex gap-1">
            <button type="button" aria-label="Chuyển lên" disabled={removed || pos <= 0} onClick={() => setPos(pos - 1)} className="size-9 rounded-full font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-30">↑</button>
            <button type="button" aria-label="Chuyển xuống" disabled={removed || pos >= day.visits.length - 1} onClick={() => setPos(pos + 1)} className="size-9 rounded-full font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-30">↓</button>
          </span>
        </div>
        <label className="flex items-center justify-between rounded-[14px] border border-line px-4 py-3 font-bold">
          Bỏ khỏi lịch
          <input type="checkbox" className="size-5 accent-[#c0392b]" checked={removed} disabled={fixed} onChange={(e) => setRemoved(e.target.checked)} />
        </label>
        {removed && <Notice tone="warn">Điểm này sẽ bị xóa khỏi lịch khi bạn lưu.</Notice>}
        <button type="button" className={`${btnGold} w-full`} onClick={apply}>Lưu thay đổi</button>
      </div>
    </div>
  );
}

/** Thẻ "Bản đồ" xem trước (minh họa, vị trí tương đối). */
function MapPreview({ trip, day, dayIdx }: { trip: Trip; day: TripDay; dayIdx: number }) {
  const pts = projectPins(day, 300, 150, 30);
  return (
    <div className={`${card} overflow-hidden`}>
      <div className="flex items-center justify-between px-5 pt-4"><h2 className="font-extrabold text-ink">Bản đồ</h2><span className="text-xs font-bold text-muted">{pts.length} điểm tham quan</span></div>
      <svg viewBox="0 0 300 150" role="img" aria-label={`Bản đồ minh họa ${pts.length} điểm của ${day.label}`} className="mt-3 block h-auto w-full bg-brand-50">
        <g stroke="#d7e0f2">{[1, 2, 3].map((i) => <line key={`v${i}`} x1={i * 75} y1="0" x2={i * 75} y2="150" />)}{[1, 2].map((i) => <line key={`h${i}`} x1="0" y1={i * 50} x2="300" y2={i * 50} />)}</g>
        {pts.length > 1 && <polyline points={pts.map((q) => `${q.x},${q.y}`).join(' ')} fill="none" stroke="#204bd9" strokeWidth="2" strokeDasharray="5 5" opacity=".5" />}
        {pts.map((q) => <g key={q.v.id} transform={`translate(${q.x} ${q.y})`}><circle r="11" fill="#204bd9" stroke="#fff" strokeWidth="2" /><text textAnchor="middle" dy="4" fontSize="11" fontWeight="700" fill="#fff">{q.n}</text></g>)}
      </svg>
      <div className="space-y-3 p-5 pt-3">
        <p className="text-xs text-muted">Minh họa, vị trí tương đối. © OpenStreetMap contributors · ODbL</p>
        <Link href={`/chuyen-di/${trip.id}/ban-do?day=${dayIdx + 1}`} className={`${btnGhost} w-full`}>Mở bản đồ</Link>
      </div>
    </div>
  );
}
