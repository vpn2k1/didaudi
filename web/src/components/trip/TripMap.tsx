'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { projectPins } from './tripLogic';
import { btnPrimary, card, TripGate } from './TripUi';

const W = 640, H = 420, PAD = 70;

export function TripMap({ id }: { id: string }) {
  return (
    <TripGate id={id}>
      {(trip) => <MapBody trip={trip} />}
    </TripGate>
  );
}

function MapBody({ trip }: { trip: import('@/mocks/types').Trip }) {
  const dayParam = Number(useSearchParams().get('day'));
  const [dayIdx, setDayIdx] = useState(dayParam >= 1 && dayParam <= trip.days.length ? dayParam - 1 : Math.min(1, trip.days.length - 1));
  const day = trip.days[dayIdx]!;
  const pts = projectPins(day, W, H, PAD);
  const [sel, setSel] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const cur = pts.find((x) => x.v.id === (sel ?? pts[0]?.v.id));
  const VW = 820, vw = VW / zoom, vh = H / zoom;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6 md:py-8">
      <nav aria-label="Đường dẫn" className="mb-4 text-sm font-semibold text-muted">
        <Link href={`/chuyen-di/${trip.id}`} className="text-brand-700">‹ Lịch trình</Link> <span aria-hidden>/</span> <span>Bản đồ</span>
      </nav>
      <div className={`${card} relative min-h-[560px] overflow-hidden bg-brand-50`}>
        <svg viewBox={`${(VW - vw) / 2} ${(H - vh) / 2} ${vw} ${vh}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Bản đồ minh họa ${pts.length} điểm của ${day.label}`} className="absolute inset-0 size-full">
          <rect x="-400" y="-400" width="1440" height="1220" fill="#eaf0fb" />
          <g stroke="#d7e0f2" strokeWidth="1">
            {Array.from({ length: 17 }, (_, i) => <line key={`v${i}`} x1={i * 80 - 320} y1="-400" x2={i * 80 - 320} y2="820" />)}
            {Array.from({ length: 15 }, (_, i) => <line key={`h${i}`} x1="-400" y1={i * 84 - 336} x2="1040" y2={i * 84 - 336} />)}
          </g>
          <g transform="translate(180 0)">
          {pts.length > 1 && <polyline points={pts.map((q) => `${q.x},${q.y}`).join(' ')} fill="none" stroke="#204bd9" strokeWidth="3" strokeDasharray="8 8" opacity=".5" />}
          {pts.map((q) => (
            <g key={q.v.id} transform={`translate(${q.x} ${q.y})`} role="button" tabIndex={0} aria-label={`Ghim ${q.n}: ${q.p.name}`} className="cursor-pointer focus:outline-none"
              onClick={() => setSel(q.v.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSel(q.v.id)}>
              <circle r={cur?.v.id === q.v.id ? 22 : 18} fill={cur?.v.id === q.v.id ? '#ffae51' : '#204bd9'} stroke="#fff" strokeWidth="3" />
              <text textAnchor="middle" dy="6" fontSize="16" fontWeight="700" fill={cur?.v.id === q.v.id ? '#0f1f5c' : '#fff'}>{q.n}</text>
              <text textAnchor="middle" dy="40" fontSize="13" fontWeight="700" fill="#101b3e">{q.p.name}</text>
            </g>
          ))}
          </g>
        </svg>

        <div className="relative z-10 m-3 w-auto space-y-2 rounded-[20px] bg-white p-4 shadow-lg md:absolute md:left-4 md:top-4 md:m-0 md:w-[300px]">
          <p className="text-xs font-bold uppercase text-muted">Ngày {String(dayIdx + 1).padStart(2, '0')} / {trip.title}</p>
          <h1 className="text-xl font-extrabold text-ink">Khám phá trên bản đồ</h1>
          <label htmlFor="m-day" className="sr-only">Ngày</label>
          <select id="m-day" className="h-10 w-full rounded-[14px] border border-line bg-white px-3 text-sm font-semibold" value={dayIdx} onChange={(e) => { setDayIdx(+e.target.value); setSel(null); }}>
            {trip.days.map((d, i) => <option key={d.date} value={i}>{d.label} · {d.title}</option>)}
          </select>
          <p className="text-sm text-muted">{pts.length === 2 ? 'Hai' : pts.length} điểm tham quan trong lịch trình</p>
          <ul className="space-y-1.5">
            {pts.map((x) => (
              <li key={x.v.id}>
                <button type="button" onClick={() => setSel(x.v.id)} aria-pressed={cur?.v.id === x.v.id}
                  className={`flex w-full items-center gap-3 rounded-[14px] p-2 text-left ${cur?.v.id === x.v.id ? 'bg-brand-50 ring-1 ring-brand-600' : 'hover:bg-brand-50'}`}>
                  <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">{x.n}</span>
                  <span className="min-w-0"><span className="block truncate font-bold">{x.p.name}</span><span className="text-xs text-muted">{x.v.start} · {x.v.durationMin} phút</span></span>
                </button>
              </li>
            ))}
            {!pts.length && <li className="text-sm text-muted">Ngày này chưa có điểm tham quan để vẽ.</li>}
          </ul>
        </div>

        <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
          <button type="button" aria-label="Phóng to" disabled={zoom >= 2.5} onClick={() => setZoom(zoom + 0.5)} className="grid size-10 place-items-center rounded-full bg-white text-xl font-bold text-brand-700 shadow disabled:opacity-40">+</button>
          <button type="button" aria-label="Thu nhỏ" disabled={zoom <= 1} onClick={() => setZoom(zoom - 0.5)} className="grid size-10 place-items-center rounded-full bg-white text-xl font-bold text-brand-700 shadow disabled:opacity-40">−</button>
        </div>

        {cur && (
          <div className="relative z-10 mx-3 mb-3 space-y-2 rounded-[20px] bg-white p-4 shadow-lg md:absolute md:bottom-10 md:right-4 md:m-0 md:w-[340px]">
            <p className="text-xs font-bold uppercase text-muted">Ngày {dayIdx + 1} · {cur.p.area.split(' · ')[0]}</p>
            <p className="text-lg font-extrabold">{cur.p.name} <span className="text-base text-brand-700">{cur.v.start}</span></p>
            <p className="text-sm text-muted">{cur.v.durationMin} phút tham quan{!cur.p.verified && ' · Chưa xác minh'}</p>
            <Link href={`/chuyen-di/${trip.id}?day=${dayIdx + 1}`} className={`${btnPrimary} w-full`}>Xem trong lịch trình</Link>
          </div>
        )}
        <p className="relative z-10 mx-3 mb-3 text-xs text-muted md:absolute md:bottom-2 md:right-3 md:m-0 md:rounded md:bg-white/80 md:px-2">Bản đồ minh họa, vị trí tương đối. © OpenStreetMap contributors · ODbL. Chưa tính tuyến đường.</p>
      </div>
    </div>
  );
}
