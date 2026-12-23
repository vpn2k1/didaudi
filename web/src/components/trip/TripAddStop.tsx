'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Chip, Notice } from '../ui';
import { PLACES } from '@/mocks/data';
import { addMin, vnd } from '@/mocks/format';
import { updateTrip, useMockState } from '@/mocks/store';
import type { MockPlace, Trip } from '@/mocks/types';
import { lastDay, relink, toMin } from './tripLogic';
import { btnGhost, btnGold, btnPrimary, card, DEMO_NOTE, field, TripGate, TripPage } from './TripUi';

/** Số phút đi vòng ước tính (minh họa, ổn định theo mã địa điểm). */
const DETOUR: Record<string, number> = { 'ho-ban-viet': 25, 'phia-thap': 28 };
const detourOf = (p: MockPlace) => DETOUR[p.id] ?? 15 + ([...p.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 20);

export function TripAddStop({ id }: { id: string }) {
  return <TripGate id={id}>{(trip) => <Body trip={trip} />}</TripGate>;
}

function Body({ trip }: { trip: Trip }) {
  const router = useRouter();
  const { saved } = useMockState();
  const day = lastDay(trip);
  const [tab, setTab] = useState<'search' | 'saved'>('search');
  const [q, setQ] = useState('');
  const [maxDetour, setMaxDetour] = useState(30);
  const [pickId, setPickId] = useState<string | null>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const [swap, setSwap] = useState(false);
  const [dropId, setDropId] = useState<string | null>(null);

  const present = new Set(trip.days.flatMap((d) => d.visits.map((v) => v.placeId)));
  const list = useMemo(() => {
    const savedIds = new Set(saved.map((s) => s.placeId));
    const needle = q.trim().toLowerCase();
    return Object.values(PLACES)
      .filter((p) => p.kind !== 'rest' && !present.has(p.id) && p.area.startsWith(trip.destination) && (tab === 'search' || savedIds.has(p.id)) && p.name.toLowerCase().includes(needle))
      .map((p) => ({ p, detour: detourOf(p) }))
      .filter((x) => x.detour <= maxDetour);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, tab, maxDetour, saved, trip.destination, trip]);

  const pick = pickId ? PLACES[pickId]! : null;
  const detour = pick ? detourOf(pick) : 0;
  const drop = dropId ? day.visits.find((v) => v.id === dropId) : undefined;
  const base = toMin(day.endAt) + detour + (pick?.visitMin ?? 0) - (drop?.durationMin ?? 0);
  const deadline = toMin(trip.returnDeadline);
  const late = base - deadline;
  const newEnd = addMin('00:00', base);
  const droppable = day.visits.filter((v) => v.lock === null && v.durationMin > 0);
  const priceDiff = pick && (pick.priceVnd == null || (drop && PLACES[drop.placeId]!.priceVnd == null) ? null : pick.priceVnd - (drop ? PLACES[drop.placeId]!.priceVnd ?? 0 : 0));

  const reset = () => { setPickId(null); setSelId(null); setSwap(false); setDropId(null); };
  const apply = () => {
    if (!pick) return;
    updateTrip(trip.id, (t) => ({
      ...t,
      days: t.days.map((d, i) => {
        if (i !== t.days.length - 1) return d;
        const rest = d.visits.filter((v) => v.id !== dropId);
        const ret = rest[rest.length - 1]!;
        const before = rest.slice(0, -1);
        const prev = before[before.length - 1];
        const nv = { id: `n${t.revision}-${pick.id}`, placeId: pick.id, start: prev ? addMin(prev.start, prev.durationMin + detour) : '08:00', durationMin: pick.visitMin, lock: null, done: false };
        return relink(d, [...before, nv, { ...ret, start: newEnd }]);
      }),
    }));
    router.push(`/chuyen-di/${trip.id}`);
  };

  const right = (
    <aside aria-label="Xem trước thay đổi" className="min-w-0 space-y-4">
      <div className="space-y-2 rounded-[20px] bg-brand-600 p-5 text-white">
        <p className="text-xs font-bold uppercase text-white/80">Chặng đang sửa</p>
        <p className="text-2xl font-extrabold">{day.label} · {day.title === 'Trở về' ? `Về ${trip.origin}` : day.title}</p>
        <p className="text-sm text-white/80">Giờ về tối đa {trip.returnDeadline}. Các mốc đã khóa được giữ. Chỉ cập nhật sau khi bạn áp dụng.</p>
        <dl className="space-y-1 pt-1 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-white/80">Giờ về hiện tại</dt><dd className="font-bold">{day.endAt}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-white/80">Điểm bắt buộc</dt><dd className="text-right font-bold">{day.visits.filter((v) => v.lock === 'must').map((v) => PLACES[v.placeId]!.name).join(', ') || 'Không'}</dd></div>
        </dl>
      </div>
      <div aria-hidden className="flex h-36 items-end rounded-[20px] bg-gradient-to-br from-brand-900 to-brand-600 p-4"><span className="text-lg font-extrabold text-white">Cung đường {trip.destination}</span></div>
      <p className="text-xs text-muted">{DEMO_NOTE} Số phút đi vòng là ước tính.</p>
    </aside>
  );

  // 07b / 07a / xem trước
  if (pick) {
    const over = late > 0;
    return (
      <TripPage wide crumb={swap ? 'Xem trước' : over ? 'Xung đột' : 'Xem trước'} title={swap ? 'Đổi điểm dừng' : over ? `Về muộn ${late} phút` : 'Xem trước thay đổi'} aside={right}>
        <div className={`${card} space-y-4 p-5`}>
          {over && !swap && (
            <div role="alert" className="rounded-[14px] bg-brand-600 p-5 text-white">
              <p className="text-xs font-bold uppercase text-white/80">Vượt giờ về {late} phút</p>
              <p className="text-3xl font-extrabold">{day.endAt} → {newEnd}</p>
            </div>
          )}
          {swap && (
            <div className="rounded-[14px] bg-brand-600 p-5 text-white">
              <p className="text-xs font-bold uppercase text-white/80">Sau điều chỉnh</p>
              <p className="text-3xl font-extrabold">{newEnd}</p>
            </div>
          )}
          <dl className="divide-y divide-line">
            {[[swap && drop ? 'Thêm' : 'Thêm điểm', pick.name], ['Đi vòng', `+${detour} phút`], ['Tham quan', `+${pick.visitMin} phút`], ...(drop ? [[swap ? 'Bỏ điểm tùy chọn' : 'Bỏ điểm', `${PLACES[drop.placeId]!.name} (−${drop.durationMin} phút)`]] : []), [swap ? 'Giờ về hiện tại' : 'Giờ về', swap ? day.endAt : `${day.endAt} → ${newEnd}`], ['Giới hạn', trip.returnDeadline],
              ...(swap && drop ? [['Giờ về mới', newEnd], ['Chênh lệch', priceDiff == null ? 'Chưa có giá' : `${priceDiff >= 0 ? '+' : '−'}${vnd(Math.abs(priceDiff))}`]] : [])].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right font-bold">{v}</dd></div>
            ))}
          </dl>
          {swap && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-bold text-muted">Bỏ điểm tùy chọn</legend>
              <div className="flex flex-wrap gap-2">
                {droppable.map((v) => <Chip key={v.id} active={dropId === v.id} onClick={() => setDropId(dropId === v.id ? null : v.id)}>{PLACES[v.placeId]!.name}</Chip>)}
                {!droppable.length && <p className="text-sm text-muted">Không có điểm tùy chọn nào để bỏ.</p>}
              </div>
            </fieldset>
          )}
          {over && swap && <Notice tone="warn">Vẫn trễ {late} phút. Chọn bỏ thêm điểm hoặc giữ lịch cũ.</Notice>}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            {over && !swap && <button type="button" className={btnPrimary} onClick={() => setSwap(true)}>Xem điểm có thể bỏ</button>}
            {!over && <button type="button" className={btnGold} onClick={apply}>Áp dụng thay đổi</button>}
            {over && swap && <button type="button" className={btnGold} disabled={late > 0} onClick={apply}>Áp dụng thay đổi</button>}
            <button type="button" className={btnGhost} onClick={reset}>Giữ lịch cũ</button>
            {over && !swap && <Link href={`/chuyen-di/${trip.id}`} className={btnGhost}>Hủy</Link>}
          </div>
        </div>
      </TripPage>
    );
  }

  // 07: tìm
  return (
    <TripPage wide crumb="Dọc đường" title="Thêm điểm dừng" aside={right}>
      <div className="space-y-4">
        <div className="flex gap-2" role="tablist" aria-label="Nguồn địa điểm">
          {([['search', 'Tìm địa điểm'], ['saved', 'Đã lưu']] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)} className={`rounded-full px-4 py-2.5 text-sm font-bold ${tab === k ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700'}`}>{l}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_260px]">
          <div><label htmlFor="s-q" className="sr-only">Tìm tên địa điểm</label><input id="s-q" type="search" className={field} placeholder="Tìm tên địa điểm" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div><label htmlFor="s-d" className="sr-only">Đi vòng tối đa</label>
            <select id="s-d" className={field} value={maxDetour} onChange={(e) => setMaxDetour(+e.target.value)}>{[15, 20, 30, 45].map((m) => <option key={m} value={m}>Đi vòng tối đa {m} phút</option>)}</select></div>
        </div>
        <ul className="space-y-2">
          {list.map(({ p, detour: d }) => (
            <li key={p.id}>
              <button type="button" aria-pressed={selId === p.id} onClick={() => setSelId(p.id)} className={`${card} flex w-full items-center justify-between gap-3 p-4 text-left hover:border-brand-600 ${selId === p.id ? 'border-brand-600 ring-2 ring-brand-100' : ''}`}>
                <span><span className="block font-bold">{p.name}</span><span className="text-sm text-muted">{p.area} · {p.visitMin} phút{!p.verified && ' · Chưa xác minh'}</span></span>
                <span className="shrink-0 rounded-full bg-brand-50 px-3 py-1 text-sm font-bold text-brand-700">+{d} phút</span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className={`${btnGold} w-full`} disabled={!selId || !list.some((x) => x.p.id === selId)} onClick={() => setPickId(selId)}>Xem trước thay đổi</button>
        {!list.length && <Notice>Không có địa điểm nào trong giới hạn đi vòng. Thử tăng số phút hoặc xóa từ khóa. <Link href={`/chuyen-di/${trip.id}`} className="font-bold underline">Về lịch trình</Link></Notice>}
      </div>
    </TripPage>
  );
}
