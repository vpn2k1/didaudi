'use client';
import { useParams, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { PLACES } from '@/mocks/data';
import { addMin } from '@/mocks/format';
import { updateTrip, useTrip } from '@/mocks/store';
import { Notice } from '../ui';
import { BTN_CTA, BTN_GHOST, CARD, NotFoundTrip, PageShell, ROW, SideImage } from './common';

export function TodayView() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const trip = useTrip(id);
  const [rain, setRain] = useState(sp.get('state') === 'rain');
  const [msg, setMsg] = useState<string | null>(null);
  if (!trip) return <NotFoundTrip />;

  const want = Number(sp.get('ngay'));
  const di = want >= 1 && want <= trip.days.length ? want - 1 : Math.max(0, trip.days.findIndex((d) => d.visits.some((v) => !v.done && PLACES[v.placeId]?.kind !== 'rest')));
  const day = trip.days[di]!;
  const next = day.visits.find((v) => !v.done);
  const nextPlace = next && PLACES[next.placeId];
  const patchDay = (fn: (v: typeof day.visits) => typeof day.visits) => updateTrip(trip.id, (t) => ({ ...t, days: t.days.map((d, i) => (i === di ? { ...d, visits: fn(d.visits) } : d)) }));

  const late = () => {
    // điểm khóa giờ giữ nguyên; các điểm chưa đến còn lại lùi 45 phút
    patchDay((vs) => vs.map((v) => (v.done || v.lock === 'time' ? v : { ...v, start: addMin(v.start, 45) })));
    setMsg('Đã lùi các điểm chưa khóa giờ 45 phút. Mốc đã khóa được giữ.');
  };
  const from = day.visits.find((v) => !v.done && v.placeId === 'truc-lam');
  const lockedName = PLACES[day.visits.find((v) => v.lock)?.placeId ?? '']?.name ?? '—';
  const applyRain = () => {
    if (from) patchDay((vs) => vs.map((v) => (v.id === from.id ? { ...v, placeId: 'nguom-ngao', durationMin: PLACES['nguom-ngao']!.visitMin } : v)));
    setRain(false);
    setMsg(from ? 'Đã áp dụng phương án mưa.' : 'Không có điểm nào cần thay.');
  };
  const back = { href: `/chuyen-di/${trip.id}`, label: 'Lịch trình' };
  const side = <SideImage illustration={nextPlace?.illustration ?? 'karst'} title={nextPlace?.name ?? trip.title} />;

  if (rain)
    return (
      <PageShell wide back={back} crumb={day.label} title="Điều chỉnh vì mưa">
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[3fr_2fr]">
          <div className={CARD}>
            <section className="mb-3 rounded-[20px] bg-brand-600 p-5 text-white" aria-label="Sau điều chỉnh">
              <p className="text-xs font-bold tracking-widest opacity-90">SAU ĐIỀU CHỈNH</p>
              <p className="text-3xl font-extrabold">{day.endAt}</p>
            </section>
            <dl>
              {([['Giữ điểm đã khóa', lockedName], ['Thay Trúc Lâm', 'Ngườm Ngao'], ['Đến nơi nghỉ', day.endAt], ['Giữ lịch cũ', 'Hủy']] as const).map(([k, v]) => (
                <div key={k} className={ROW}><dt>{k}</dt><dd className="font-bold">{v}</dd></div>
              ))}
            </dl>
            <p className="mt-2 text-xs text-muted">Phương án mẫu, chưa dựa trên dự báo thật. Lịch chỉ cập nhật sau khi bạn áp dụng.</p>
            <button type="button" className={`${BTN_CTA} mt-4 w-full`} onClick={applyRain}>Áp dụng phương án</button>
          </div>
          <div className="space-y-4">
            <div className="rounded-[20px] bg-brand-50 p-4 text-sm"><p className="font-bold">Các mốc đã khóa được giữ</p><p className="text-muted">Chỉ cập nhật sau khi bạn áp dụng.</p></div>
            <section className={CARD}>
              <h2 className="mb-1 text-lg font-bold">Trước khi thay đổi</h2>
              <div className={ROW}><span>Giờ về tối đa</span><b>{trip.returnDeadline}</b></div>
              <div className={ROW}><span>Điểm bắt buộc</span><b>{lockedName}</b></div>
              <button type="button" className={`${BTN_GHOST} mt-2`} onClick={() => setRain(false)}>Giữ lịch hiện tại</button>
            </section>
          </div>
        </div>
      </PageShell>
    );

  return (
    <PageShell wide back={back} crumb={day.label} title="Hôm nay đi đâu?">
      {msg && <p role="status" className="mb-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">{msg}</p>}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[3fr_2fr]">
        <div className={CARD}>
          {nextPlace && next ? (
            <section className="mb-3 rounded-[20px] bg-brand-600 p-5 text-white" aria-label="Điểm tiếp theo">
              <p className="text-xs font-bold tracking-widest opacity-90">TIẾP THEO · {next.start}</p>
              <p className="text-3xl font-extrabold">{nextPlace.name}</p>
            </section>
          ) : (
            <Notice>Đã xong các điểm của {day.label}.</Notice>
          )}
          <dl>
            {day.visits.map((v) => (
              <div key={v.id} className={ROW}><dt>{v.start} {PLACES[v.placeId]?.name}</dt><dd className="font-bold">{v.done ? 'Đã xong' : v.id === next?.id ? 'Tiếp theo' : 'Chờ'}</dd></div>
            ))}
            <div className={ROW}><dt>Thời tiết mẫu</dt><dd className="font-bold">Mưa nhẹ</dd></div>
            <div className={ROW}><dt>Cập nhật 06:30</dt><dd><button type="button" className="font-bold text-brand-700 underline" onClick={() => setMsg('Thời tiết là dữ liệu mẫu 06:30, chưa có nguồn dự báo thật.')}>Xem nguồn</button></dd></div>
            <div className={ROW}><dt>Tôi bị trễ</dt><dd className="font-bold">+45 phút</dd></div>
          </dl>
          <button type="button" disabled={!next} className={`${BTN_CTA} mt-4 w-full`} onClick={() => { patchDay((vs) => vs.map((v) => (v.id === next?.id ? { ...v, done: true } : v))); setMsg('Đã đánh dấu đã đến.'); }}>
            Đánh dấu đã đến
          </button>
        </div>
        <div className="space-y-4">
          {side}
          <section className={CARD}>
            <h2 className="mb-3 text-lg font-bold">Thay đổi kế hoạch</h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="h-11 rounded-full bg-brand-50 px-4 text-sm font-bold text-brand-700 hover:bg-brand-100" onClick={late}>Tôi trễ 45 phút</button>
              <button type="button" className="h-11 rounded-full bg-brand-50 px-4 text-sm font-bold text-brand-700 hover:bg-brand-100" onClick={() => setRain(true)}>Điều chỉnh vì mưa</button>
            </div>
          </section>
        </div>
      </div>
    </PageShell>
  );
}
