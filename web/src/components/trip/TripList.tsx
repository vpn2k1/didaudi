'use client';

import Link from 'next/link';
import { useState } from 'react';
import { clock, dateOf, dayLabel, deadline, returnRange, schedule, statusText, toMin, VEHICLE_LABEL, type Trip } from '@/lib/trip';
import { addTrip, downloadTrips, removeTrip, useTripState } from '@/lib/tripStore';
import { Icon } from '../Icon';
import { btnPrimary, btnText, Empty, Loading, TimeBand, toneOf } from './ui';

/** C1: mở lại chuyến. */
export function TripList() {
  const { trips, places, ready, saveFailed } = useTripState();
  const [removed, setRemoved] = useState<{ trip: Trip; index: number } | null>(null);
  if (!ready) return <Loading />;
  const now = Date.now() / 60_000;
  const byTime = [...trips].sort((a, b) => toMin(a.startAt) - toMin(b.startAt));
  const groups = [
    { title: 'Sắp đi', items: byTime.filter((t) => toMin(t.returnBy) >= now) },
    { title: 'Đã đi', items: byTime.filter((t) => toMin(t.returnBy) < now).reverse() },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-4xl font-extrabold tracking-tight">Chuyến đi</h1>
        <Link href="/" className={btnPrimary}><Icon name="plus" className="size-5" /> Chuyến mới</Link>
      </div>
      {saveFailed && <p role="alert" className="mt-4 font-semibold text-late">Thay đổi vừa rồi chưa được lưu: máy hết chỗ hoặc trình duyệt chặn lưu.</p>}
      {trips.length === 0 && <Empty title="Chưa có chuyến nào">Chọn giờ đi và giờ phải về ở Khám phá để có chuyến đầu tiên.</Empty>}
      {groups.map((g) => g.items.length > 0 && (
        <section key={g.title} className="mt-6">
          <h2 className="text-lg font-bold text-muted">{g.title}</h2>
          <ul className="mt-2 space-y-4">
            {g.items.map((t) => {
              const s = schedule(t, places);
              return (
                <li key={t.id} className="relative rounded-3xl bg-surface p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-muted">{dayLabel(dateOf(t.startAt))}, {clock(s.startAt)} – {deadline(s)}, {VEHICLE_LABEL[t.vehicle]}</p>
                      <h3 className="text-xl font-bold leading-snug"><Link href={`/chuyen-di/${t.id}`} className="after:absolute after:inset-0">{t.title}</Link></h3>
                    </div>
                    <button type="button" aria-label={`Xóa chuyến ${t.title}`} onClick={() => { setRemoved({ trip: t, index: trips.indexOf(t) }); removeTrip(t.id); }} className="relative z-10 grid size-11 shrink-0 place-items-center text-muted hover:text-late">
                      <Icon name="x" className="size-5" />
                    </button>
                  </div>
                  <div className="mt-3"><TimeBand s={s} size="sm" labels={false} /></div>
                  <p className={`mt-3 font-semibold ${toneOf(s)}`}>{returnRange(s) && `Về ${returnRange(s)}. `}{statusText(s)}</p>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <div className="mt-6 flex items-center gap-3 text-muted">
        <Icon name="info" className="size-5 shrink-0" />
        <p className="flex-1 text-[15px]">Chuyến đi chỉ lưu trên máy này. Xóa dữ liệu trình duyệt là mất.</p>
        {trips.length > 0 && <button type="button" onClick={downloadTrips} className={btnText}>Tải tệp</button>}
      </div>
      {removed && (
        <div role="status" className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-2 text-white md:bottom-6">
          <span className="min-w-0 truncate">Đã xóa {removed.trip.title}</span>
          <span className="flex shrink-0">
            <button type="button" onClick={() => { addTrip(removed.trip, [], removed.index); setRemoved(null); }} className="min-h-11 px-3 font-bold text-gold-400">Hoàn tác</button>
            <button type="button" aria-label="Đóng thông báo" onClick={() => setRemoved(null)} className="grid size-11 place-items-center"><Icon name="x" className="size-5" /></button>
          </span>
        </div>
      )}
    </div>
  );
}
