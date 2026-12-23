'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../Icon';
import { StatusCard } from '../StatusCard';
import { Chip, Notice } from '../ui';
import { TRIP_CAO_BANG } from '@/mocks/data';
import { addTrip, updateTrip, useMockState } from '@/mocks/store';
import { btnGhost, btnGold, btnPrimary, card, field, TripPage, TripSummary, useUiState } from './TripUi';

const INTERESTS = ['Thiên nhiên', 'Núi', 'Thác', 'Văn hóa', 'Ẩm thực'];
const VEHICLES = [['motorbike', 'Xe máy'], ['car', 'Ô tô'], ['bus', 'Xe khách']] as const;
const HOURS = ['05:00', '06:00', '07:00', '08:00'];
const BACK = ['18:00', '19:00', '20:00', '21:00'];
const FIRST_LEG_MIN = TRIP_CAO_BANG.days[0]!.legs[0]!.minutes;
const hmText = (m: number) => `${Math.floor(m / 60)} giờ${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`;
const pad = (n: number) => String(n).padStart(2, '0');

function Stepper({ value, set, min, max, label }: { value: number; set: (n: number) => void; min: number; max: number; label: string }) {
  return (
    <div className="flex h-12 items-center justify-between rounded-[14px] border border-line px-2" role="group" aria-label={label}>
      <button type="button" aria-label={`Giảm ${label}`} disabled={value <= min} onClick={() => set(value - 1)} className="size-9 rounded-full text-xl font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-30">−</button>
      <span className="font-bold" aria-live="polite">{value}</span>
      <button type="button" aria-label={`Tăng ${label}`} disabled={value >= max} onClick={() => set(value + 1)} className="size-9 rounded-full text-xl font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-30">+</button>
    </div>
  );
}

const row = field.replace('bg-white', 'bg-brand-50').replace('border-line', 'border-transparent');
const Label = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-muted">{children}</label>
);

export function TripNewForm() {
  const router = useRouter();
  const uiState = useUiState();
  const step = useSearchParams().get('step');
  const { trips } = useMockState();
  const [panel, setPanel] = useState<'form' | 'calendar' | 'options'>(step === 'calendar' ? 'calendar' : step === 'options' ? 'options' : 'form');
  const [dest, setDest] = useState('Cao Bằng');
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(3);
  const [pick, setPick] = useState<'start' | 'end'>('start');
  const [startTime, setStartTime] = useState('06:00');
  const [back, setBack] = useState('20:00');
  const [vehicle, setVehicle] = useState<'motorbike' | 'car' | 'bus'>('motorbike');
  const [people, setPeople] = useState(2);
  const [vehicles, setVehicles] = useState(1);
  const [budget, setBudget] = useState(2500000);
  const [hard, setHard] = useState(true);
  const [interests, setInterests] = useState(['Thiên nhiên', 'Núi', 'Thác']);
  const [roundTrip, setRoundTrip] = useState('Khứ hồi');
  const [maxDrive, setMaxDrive] = useState(6);
  const [rest, setRest] = useState(90);
  const [rooms, setRooms] = useState(1);
  const [phase, setPhase] = useState<'idle' | 'computing' | 'noroute'>(uiState === 'empty' ? 'noroute' : 'idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const days = to - from + 1;
  const when = `${pad(from)} – ${pad(to)}/01/2027`;
  const summary = <TripSummary title={dest} origin="Hà Nội" when={when} people={`${people} người · ${vehicles} xe`} cover />;
  const toggle = (i: string) => setInterests((v) => (v.includes(i) ? v.filter((x) => x !== i) : [...v, i]));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (dest === 'Ba Vì') return router.push('/chuyen-di/ba-vi-1n');
    if (maxDrive * 60 < FIRST_LEG_MIN) return setPhase('noroute');
    setPhase('computing');
    timer.current = setTimeout(() => {
      const iso = (d: number) => `2027-01-${pad(d)}`;
      const patch = (t: typeof TRIP_CAO_BANG): typeof TRIP_CAO_BANG => ({
        ...t,
        startAt: `${iso(from)}T${startTime}:00+07:00`,
        endAt: `${iso(to)}T${back}:00+07:00`,
        people, vehicle, vehicles, rooms, nights: Math.max(days - 1, 0),
        budgetPerPersonVnd: budget, budgetHard: hard, maxDriveMinPerDay: maxDrive * 60, breakEveryMin: rest,
        interests: interests.length ? interests : t.interests, returnDeadline: back,
        days: t.days.map((d, i) => ({ ...d, date: iso(from + i) })),
      });
      if (trips.some((t) => t.id === TRIP_CAO_BANG.id)) updateTrip(TRIP_CAO_BANG.id, patch);
      else addTrip(patch(structuredClone(TRIP_CAO_BANG)));
      router.push(`/chuyen-di/${TRIP_CAO_BANG.id}`);
    }, 1400);
  }

  // E4: đang tính
  if (uiState === 'loading' || phase === 'computing') {
    const steps = [['Kiểm tra điểm đến', 'Hoàn tất'], ['Tính đường về', 'Đang xử lý'], ['Dự toán', 'Chờ kết quả']];
    return (
      <TripPage crumb="Đang tải" title="Đang tính lịch trình">
        <div className={`${card} space-y-3 p-5`} role="status" aria-live="polite">
          {steps.map(([a, b], i) => (
            <div key={a} className="flex items-center justify-between rounded-[14px] bg-canvas px-4 py-3">
              <span className="font-bold">{a}</span>
              <span className={`text-sm font-bold ${i === 0 ? 'text-ok' : i === 1 ? 'animate-pulse text-brand-700' : 'text-muted'}`}>{b}</span>
            </div>
          ))}
          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <button type="button" className={btnGhost} onClick={() => { clearTimeout(timer.current); setPhase('idle'); if (uiState) router.replace('/chuyen-di/moi'); }}>Hủy và giữ lịch cũ</button>
            <Link href="/" className={btnGhost}>Về khám phá</Link>
          </div>
        </div>
      </TripPage>
    );
  }

  // E2: chưa rõ đường về
  if (uiState === 'error')
    return (
      <TripPage crumb="Bản nháp" title="Chưa rõ đường về">
        <div role="alert" className={`${card} space-y-4 p-5`}>
          <div className="flex flex-wrap gap-2"><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">Xe máy</span><span className="rounded-full bg-gold-50 px-3 py-1 text-xs font-bold text-gold-700">Thiếu dữ liệu</span></div>
          <dl className="divide-y divide-line">
            {[['Cao Bằng → Hà Nội', 'Chưa có tuyến'], ['Giờ về', 'Chưa thể tính']].map(([k, v]) => (
              <div key={k} className="flex justify-between py-3"><dt className="text-muted">{k}</dt><dd className="font-bold">{v}</dd></div>
            ))}
          </dl>
          <p className="text-sm text-muted">Chưa có dữ liệu tuyến về nên chưa thể kiểm tra giờ về tối đa.</p>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button type="button" className={btnPrimary} onClick={() => router.replace('/chuyen-di/moi?state=loading')}>Thử tính lại</button>
            <Link href="/" className={btnGhost}>Về khám phá</Link>
          </div>
        </div>
      </TripPage>
    );

  // 03b: chưa có tuyến phù hợp
  if (phase === 'noroute')
    return (
      <>
      <nav aria-label="Đường dẫn" className="mx-auto w-full max-w-5xl px-4 pt-6 text-sm font-semibold text-muted md:px-6">
        <Link href="/" className="text-brand-700">‹ ĐiĐâuĐi</Link> <span aria-hidden>/</span> <span>Điều chỉnh</span>
      </nav>
      <StatusCard icon="🛣️" title="Chưa có tuyến phù hợp"
        actions={<>
          <button type="button" className={btnPrimary} onClick={() => { setPhase('idle'); setPanel('options'); if (uiState) router.replace('/chuyen-di/moi'); }}>Điều chỉnh bộ lọc</button>
          <Link href="/" className={btnGhost}>Về khám phá</Link>
        </>}>
        <dl className="space-y-1 text-left">
          <div className="flex justify-between gap-8"><dt>Giới hạn giờ xe</dt><dd className="font-bold text-ink">{uiState === 'empty' ? '3 giờ' : `${maxDrive} giờ`}</dd></div>
          <div className="flex justify-between gap-8"><dt>Chặng đầu cần</dt><dd className="font-bold text-ink">{hmText(FIRST_LEG_MIN)}</dd></div>
        </dl>
        <button type="button" className="mt-3 font-bold text-brand-700 underline" onClick={() => { setDest('Ba Vì'); setPhase('idle'); if (uiState) router.replace('/chuyen-di/moi'); }}>Đổi nơi đến Ba Vì</button>
      </StatusCard>
      </>
    );

  // 02a: lịch
  if (panel === 'calendar') {
    const clickDay = (d: number) => {
      if (pick === 'start' || d < from) { setFrom(d); setTo(d); setPick('end'); } else { setTo(d); setPick('start'); }
    };
    return (
      <TripPage crumb="Lịch" title="Ngày khởi hành" aside={summary}>
        <div className={`${card} p-5`}>
          <div className="mb-3 flex items-center justify-between font-extrabold" aria-live="polite">
            <button type="button" aria-label="Tháng trước" disabled className="size-9 rounded-full text-xl text-brand-700 disabled:opacity-30">‹</button>
            Tháng 01 năm 2027
            <button type="button" aria-label="Tháng sau" disabled className="size-9 rounded-full text-xl text-brand-700 disabled:opacity-30">›</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label="Lịch tháng 1 năm 2027">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => <div key={d} className="py-1 text-xs font-bold text-muted">{d}</div>)}
            {Array.from({ length: 4 }, (_, i) => <div key={`b${i}`} />)}
            {Array.from({ length: 31 }, (_, i) => {
              const d = i + 1, on = d >= from && d <= to;
              return (
                <button key={d} type="button" aria-pressed={on} aria-label={`Ngày ${d} tháng 1`} onClick={() => clickDay(d)}
                  className={`h-10 rounded-full text-sm font-bold ${d === from || d === to ? 'bg-brand-600 text-white' : on ? 'bg-brand-50 text-brand-700' : 'hover:bg-brand-50'}`}>{d}</button>
              );
            })}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div><Label id="t-start">Khởi hành</Label><select id="t-start" className={field} value={startTime} onChange={(e) => setStartTime(e.target.value)}>{HOURS.map((h) => <option key={h}>{h}</option>)}</select></div>
            <div><Label id="t-back">Về trước</Label><select id="t-back" className={field} value={back} onChange={(e) => setBack(e.target.value)}>{BACK.map((h) => <option key={h}>{h}</option>)}</select></div>
          </div>
          <button type="button" className={`${btnGold} mt-4 w-full`} onClick={() => setPanel('form')}>Chọn {days} ngày</button>
        </div>
      </TripPage>
    );
  }

  // 02b: tuỳ chọn
  if (panel === 'options')
    return (
      <TripPage crumb="Tùy chọn" title="Nhịp chuyến đi" aside={summary}>
        <div className={`${card} space-y-4 p-5`}>
          <div><Label id="o-drive">Chạy xe mỗi ngày</Label>
            <select id="o-drive" className={row} value={maxDrive} onChange={(e) => setMaxDrive(+e.target.value)}>{[3, 4, 5, 6, 8].map((h) => <option key={h} value={h}>Tối đa {h} giờ</option>)}</select></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label id="o-rest">Nghỉ mỗi</Label>
              <select id="o-rest" className={row} value={rest} onChange={(e) => setRest(+e.target.value)}>{[60, 90, 120].map((m) => <option key={m} value={m}>{m} phút</option>)}</select></div>
            <div><p className="mb-1.5 text-sm font-bold text-muted">Số phòng mỗi đêm</p><Stepper value={rooms} set={setRooms} min={0} max={5} label="số phòng" /></div>
            <div><Label id="o-hard">Giới hạn chi phí</Label>
              <select id="o-hard" className={row} value={hard ? '1' : '0'} onChange={(e) => setHard(e.target.value === '1')}><option value="1">Bắt buộc</option><option value="0">Tham khảo</option></select></div>
            <div><Label id="o-back">Giờ về</Label>
              <select id="o-back" className={row} value={back} onChange={(e) => setBack(e.target.value)}>{BACK.map((h) => <option key={h}>{h}</option>)}</select></div>
          </div>
          <fieldset><legend className="mb-1.5 text-sm font-bold text-muted">Sở thích</legend>
            <div className="flex flex-wrap gap-2">{INTERESTS.map((i) => <Chip key={i} active={interests.includes(i)} onClick={() => toggle(i)}>{i}</Chip>)}</div></fieldset>
          <button type="button" className={`${btnGold} w-full`} onClick={() => setPanel('form')}>Lưu tùy chọn</button>
        </div>
      </TripPage>
    );

  // 02: form
  return (
    <TripPage crumb="Tùy chọn" title="Chuyến đi của bạn" aside={summary}>
      <form onSubmit={submit} className={`${card} space-y-4 p-5`}>
        <Notice>Giờ, giá và tuyến đường trong bản này là minh họa, chưa xác minh.</Notice>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label id="f-from">Xuất phát</Label><input id="f-from" className={`${row} text-muted`} value="Hà Nội" readOnly /></div>
          <div><Label id="f-dest">Nơi đến</Label>
            <select id="f-dest" className={row} value={dest} onChange={(e) => setDest(e.target.value)}><option>Cao Bằng</option><option>Ba Vì</option></select></div>
        </div>
        <div><Label id="f-round">Loại chuyến</Label>
          <select id="f-round" className={row} value={roundTrip} onChange={(e) => setRoundTrip(e.target.value)}><option>Khứ hồi</option><option>Một chiều</option></select></div>
        <div><p className="mb-1.5 text-sm font-bold text-muted">Ngày đi · ngày về</p>
          <button type="button" className={`${row} flex items-center text-left`} onClick={() => setPanel('calendar')} aria-label={`Chọn ngày, hiện ${when}, khởi hành ${startTime}, về trước ${back}`}>
            {pad(from)}/01 · {startTime} → {pad(to)}/01 · {back}</button></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label id="f-veh">Phương tiện</Label>
            <select id="f-veh" className={row} value={vehicle} onChange={(e) => setVehicle(e.target.value as typeof vehicle)}>{VEHICLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div><Label id="f-bud">Ngân sách mỗi người (đ mỗi người)</Label>
            <input id="f-bud" className={row} inputMode="numeric" value={budget.toLocaleString('vi-VN')} onChange={(e) => setBudget(Number(e.target.value.replace(/\D/g, '')) || 0)} /></div>
          <div><p className="mb-1.5 text-sm font-bold text-muted">Số khách</p><Stepper value={people} set={setPeople} min={1} max={10} label="số khách" /></div>
          <div><p className="mb-1.5 text-sm font-bold text-muted">Số xe</p><Stepper value={vehicles} set={setVehicles} min={1} max={5} label="số xe" /></div>
        </div>
        <div><p className="mb-1.5 text-sm font-bold text-muted">Sở thích</p>
          <button type="button" onClick={() => setPanel('options')} className={`${row} flex items-center justify-between text-left`} aria-label="Tùy chỉnh sở thích và giờ chạy tối đa">
            <span>{interests[0] ?? 'Chưa chọn'} · Tuỳ chỉnh</span><Icon name="chevron" className="size-5 text-brand-700" /></button></div>
        <button type="submit" className={`${btnGold} w-full`}>Tạo lịch trình</button>
      </form>
    </TripPage>
  );
}
