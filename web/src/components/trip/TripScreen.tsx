'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { dateOf, dayLabel, deadline, reschedule, schedule, VEHICLE_LABEL, withVehicle, clock, type Places, type Schedule, type Trip } from '@/lib/trip';
import { downloadTrips, retrySave, updateTrip, useTripState } from '@/lib/tripStore';
import { Icon } from '../Icon';
import { useIsDesktop, useOnline } from '../useMediaQuery';
import { AddStop } from './AddStop';
import { CostView } from './CostView';
import { Itinerary } from './Itinerary';
import { GroupPicker } from './StartForm';
import { TimeRange } from './TimeRange';
import { TripMap } from './TripMap';
import { btnGhost, btnPrimary, Empty, inputCls, Loading, ReturnRange, StatusLine, TimeBand } from './ui';

export type TripView = 'lich' | 'ban-do' | 'chi-phi' | 'them-diem';
export interface TripProps {
  trip: Trip;
  places: Places;
  s: Schedule;
}

/** Khung chung của các màn trong một chuyến. Điện thoại hiện từng màn; từ 1024px lịch nằm trái, màn còn lại nằm phải. */
export function TripScreen({ id, view }: { id: string; view: TripView }) {
  const { trips, places, ready, saveFailed } = useTripState();
  const trip = trips.find((t) => t.id === id);
  const s = useMemo(() => trip && schedule(trip, places), [trip, places]);
  const desktop = useIsDesktop();
  const online = useOnline();
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  // Đầu trang dính làm Next tưởng trang mới đã hiện đủ nên không tự cuộn lên
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  if (!ready) return <Loading />;
  if (!trip || !s) {
    return (
      <Empty title="Không tìm thấy chuyến đi" action={<Link href="/chuyen-di" className={btnPrimary}>Về danh sách chuyến đi</Link>}>
        Chuyến đi chỉ lưu trên máy đã tạo ra nó. Có thể chuyến này đã bị xóa hoặc được tạo ở máy khác.
      </Empty>
    );
  }

  const props: TripProps = { trip, places, s };
  const base = `/chuyen-di/${trip.id}`;
  const title = `${dayLabel(dateOf(trip.startAt))}, ${trip.title}`;
  const adding = view === 'them-diem';
  const summary = view === 'lich' || view === 'ban-do';
  const tab = (href: string, on: boolean, label: string) => (
    <Link href={href} replace aria-current={on ? 'page' : undefined} className={`grid min-h-11 place-items-center rounded-xl ${on ? 'bg-surface font-bold text-ink' : 'text-muted'}`}>
      {label}
    </Link>
  );

  return (
    <div data-trip className="min-h-dvh bg-surface pb-24 lg:min-h-0 lg:pb-0">
      {/* Giờ về luôn thấy khi cuộn */}
      <div className={`sticky top-0 z-30 border-b border-line bg-surface lg:top-16 ${adding ? 'max-lg:hidden' : ''}`}>
        <div className="mx-auto max-w-7xl px-4 pb-2 lg:grid lg:grid-cols-[320px_1fr_auto] lg:items-center lg:gap-10 lg:py-4">
          {!adding && (
            <div className="flex min-h-12 items-center gap-2 lg:hidden">
              <Link href="/chuyen-di" aria-label="Về danh sách chuyến đi" className="-ml-2 grid size-11 shrink-0 place-items-center">
                <Icon name="chevron" className="size-6 rotate-180" />
              </Link>
              <p className="min-w-0 flex-1 truncate font-semibold">{title}</p>
              <button type="button" onClick={() => setEditing(!editing)} aria-expanded={editing} className="min-h-11 shrink-0 px-2 font-semibold text-brand-600">
                Sửa
              </button>
            </div>
          )}
          <div className={`${summary ? '' : 'hidden lg:block'}`} aria-live="polite">
            <p className="text-sm text-muted">Về tới {trip.origin.label} khoảng</p>
            <ReturnRange s={s} className="text-[2.6rem] leading-tight" />
            <StatusLine s={s} />
          </div>
          <div className="hidden lg:block">
            <TimeBand s={s} size="lg" />
          </div>
          <div className="hidden gap-4 lg:flex">
            <Link href={view === 'chi-phi' ? base : `${base}/chi-phi`} className="flex flex-col items-center gap-1 p-2 text-sm font-semibold text-brand-600">
              <Icon name={view === 'chi-phi' ? 'map' : 'wallet'} className="size-6" />
              {view === 'chi-phi' ? 'Bản đồ' : 'Chi phí'}
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4">
        {saveFailed && (
          <div role="alert" className="mt-4 rounded-2xl border-2 border-late p-4">
            <p className="font-bold text-late">Thay đổi vừa rồi chưa được lưu</p>
            <p className="mt-1">Máy hết chỗ lưu hoặc trình duyệt chặn lưu. Bản lưu trước đó vẫn còn nguyên.</p>
            <div className="mt-3 flex gap-3">
              <button type="button" onClick={retrySave} className={btnPrimary}>Thử lại</button>
              <button type="button" onClick={downloadTrips} className={btnGhost}>Tải tệp</button>
            </div>
          </div>
        )}
        {!online && (
          <p role="status" className="mt-4 rounded-2xl bg-canvas p-4">
            <b>Đang ngoại tuyến.</b> Lịch vẫn xem và sửa được. Bản đồ và gợi ý điểm mới sẽ có lại khi có mạng.
          </p>
        )}
        {summary && (
          <div className="pt-4 lg:hidden">
            <TimeBand s={s} size="lg" />
          </div>
        )}
        {!adding && (
          <nav aria-label="Các phần của chuyến" className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-spare p-1 lg:hidden">
            {tab(base, view === 'lich', 'Lịch')}
            {tab(`${base}/ban-do`, view === 'ban-do', 'Bản đồ')}
            {tab(`${base}/chi-phi`, view === 'chi-phi', 'Chi phí')}
          </nav>
        )}
        <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
          <div className={view === 'lich' ? '' : 'hidden lg:block'}>
            <div className="mt-6 hidden items-start justify-between gap-4 lg:flex">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">{trip.title}</h1>
                <p className="text-muted">
                  {dayLabel(dateOf(trip.startAt))}, {VEHICLE_LABEL[trip.vehicle]}, {trip.people} người
                </p>
              </div>
              <button type="button" onClick={() => setEditing(!editing)} aria-expanded={editing} className="min-h-11 px-2 font-semibold text-brand-600">
                Sửa
              </button>
            </div>
            {editing && <EditTrip trip={trip} s={s} onDone={() => setEditing(false)} />}
            <Itinerary {...props} selected={selected} onSelect={setSelected} />
          </div>
          <div className={view === 'lich' ? 'hidden lg:block' : ''}>
            {editing && view !== 'lich' && <div className="lg:hidden"><EditTrip trip={trip} s={s} onDone={() => setEditing(false)} /></div>}
            {view === 'chi-phi' ? <CostView {...props} /> : adding ? <AddStop {...props} /> : (desktop || view === 'ban-do') && <TripMap {...props} selected={selected} onSelect={setSelected} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function EditTrip({ trip, s, onDone }: { trip: Trip; s: Schedule; onDone: () => void }) {
  const date = dateOf(trip.startAt);
  const set = (fn: (t: Trip) => Trip) => updateTrip(trip.id, fn);
  return (
    <section aria-label="Sửa chuyến" className="mt-4 space-y-4 rounded-3xl bg-canvas p-4">
      <label className="block text-sm text-muted">
        Tên chuyến
        <input defaultValue={trip.title} maxLength={80} onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== trip.title && set((t) => ({ ...t, title: e.target.value.trim() }))} className={`${inputCls} mt-1`} />
      </label>
      <label className="block text-sm text-muted">
        Ngày đi
        <input type="date" value={date} onChange={(e) => e.target.value && set((t) => reschedule(t, e.target.value, clock(s.startAt), deadline(s)))} className={`${inputCls} mt-1`} />
      </label>
      <TimeRange start={clock(s.startAt)} end={deadline(s)} onChange={(v) => set((t) => reschedule(t, date, v.start, v.end))} />
      <GroupPicker vehicle={trip.vehicle} people={trip.people} onChange={(v) => set((t) => withVehicle({ ...t, people: v.people ?? t.people }, v.vehicle ?? t.vehicle))} />
      <button type="button" onClick={onDone} className={`${btnGhost} w-full`}>Xong</button>
    </section>
  );
}
