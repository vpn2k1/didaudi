import type { ReactNode } from 'react';
import { clock, deadline, returnRange, scheduleLabel, statusText, type Places, type Schedule, type Stop, type TripPlace } from '@/lib/trip';
import { Icon, type IconName } from '../Icon';
import { PlaceImage } from '../PlaceImage';

const BTN = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';
export const btnPrimary = `${BTN} bg-brand-600 text-white hover:bg-brand-700`;
export const btnGhost = `${BTN} border-2 border-line bg-surface text-brand-600 hover:border-brand-600`;
export const btnText = 'inline-flex min-h-11 items-center gap-2 font-semibold text-brand-600 hover:underline';
export const inputCls = 'h-12 w-full min-w-0 rounded-xl border border-line bg-surface px-3 text-base text-ink';

const TONE = {
  ok: { cls: 'text-ok', icon: 'check' },
  tight: { cls: 'text-gold-700', icon: 'warn' },
  late: { cls: 'text-late', icon: 'alert' },
  unknown: { cls: 'text-gold-700', icon: 'warn' },
} as const satisfies Record<Schedule['status'], { cls: string; icon: IconName }>;
export const toneOf = (s: Schedule) => TONE[s.status].cls;

export function StatusLine({ s, className = '' }: { s: Schedule; className?: string }) {
  return (
    <p className={`flex items-start gap-2 font-semibold ${TONE[s.status].cls} ${className}`}>
      <Icon name={TONE[s.status].icon} className="mt-0.5 size-5 shrink-0" />
      {statusText(s)}
    </p>
  );
}

export function ReturnRange({ s, className = '' }: { s: Schedule; className?: string }) {
  return <p className={`font-extrabold tabular-nums tracking-tight ${className}`}>{returnRange(s) ?? '--:--'}</p>;
}

/** Dải giờ: từ giờ đi tới giờ phải về, vẽ đúng tỉ lệ theo mức chậm. until = cuối trục, để so nhiều dải trên cùng một trục. */
export function TimeBand({ s, until, size = 'md', labels = true }: { s: Schedule; until?: number; size?: 'sm' | 'md' | 'lg'; labels?: boolean }) {
  const parts: { from: number; to: number; cls: string }[] = [];
  let at = s.startAt;
  const add = (to: number | null, cls: string) => {
    if (to == null || to <= at) return;
    // Phần sau giờ phải về luôn là đỏ
    if (at < s.returnBy) parts.push({ from: at, to: Math.min(to, s.returnBy), cls });
    if (to > s.returnBy) parts.push({ from: Math.max(at, s.returnBy), to, cls: 'bg-late' });
    at = to;
  };
  for (const x of s.stops) {
    if (x.leg && x.leg !== 'unknown') add(x.start == null ? null : Math.min(at + x.leg.slow, x.start), 'bg-move');
    if (x.start != null && x.start > at) at = x.start; // chờ tới giờ hẹn
    add(x.end, 'bg-gold-400');
  }
  add(s.returnSlow, 'bg-move');

  const end = Math.max(until ?? 0, s.returnBy, s.returnSlow ?? 0);
  const pct = (m: number) => `${((m - s.startAt) / (end - s.startAt)) * 100}%`;
  // Chuyến trễ quá nhiều đẩy vạch hạn sát đầu trục: chỉ ghi hạn, bỏ giờ đi để chữ không đè nhau
  const crowded = (s.returnBy - s.startAt) / (end - s.startAt) < 0.45;
  const height = { sm: 'h-5', md: 'h-7', lg: 'h-9' }[size];
  return (
    <div>
      <div role="img" aria-label={scheduleLabel(s)} className={`relative ${height}`}>
        <div className="absolute inset-y-0 left-0 rounded-lg bg-spare" style={{ width: pct(s.returnBy) }} />
        {parts.map((p, i) => (
          <span key={i} className={`absolute inset-y-0 rounded-[3px] border-r-2 border-canvas first-of-type:rounded-l-lg ${p.cls}`} style={{ left: pct(p.from), width: `calc(${pct(p.to)} - ${pct(p.from)})` }} />
        ))}
        <span className="absolute -bottom-1 top-0 w-[3px] -translate-x-full bg-ink" style={{ left: pct(s.returnBy) }} />
      </div>
      {labels && (
        <div aria-hidden className="relative mt-1.5 flex h-5 justify-between text-[13px] tabular-nums text-muted">
          {!crowded && <span>{clock(s.startAt)}</span>}
          <span className={`absolute whitespace-nowrap ${crowded ? '' : '-translate-x-full'}`} style={{ left: pct(s.returnBy) }}>
            Hạn {deadline(s)}
          </span>
        </div>
      )}
    </div>
  );
}

export function BandLegend() {
  return (
    <p aria-hidden className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
      {[['bg-move', 'Đi đường'], ['bg-gold-400', 'Ở điểm chơi'], ['bg-spare', 'Còn dư']].map(([cls, label]) => (
        <span key={label} className="flex items-center gap-2">
          <span className={`size-4 rounded ${cls}`} />
          {label}
        </span>
      ))}
    </p>
  );
}

export function Thumb({ place, className = 'size-20' }: { place?: TripPlace; className?: string }) {
  if (!place) return <span className={`grid shrink-0 place-items-center rounded-xl bg-canvas text-muted ${className}`}><Icon name="pin" className="size-6" /></span>;
  return <PlaceImage place={place} credit="icon" className={`shrink-0 rounded-xl ${className}`} />;
}

export const placeOf = (stop: Stop, places: Places) => (stop.kind === 'place' ? places[stop.slug] : undefined);

/** Khoảng trống khi chưa đọc xong localStorage, tránh nháy trạng thái rỗng. */
export function Loading() {
  return <p role="status" className="px-4 py-16 text-center text-muted">Đang mở…</p>;
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh nhỏ trong public */}
      <img src="/mit.png" alt="" className="size-32" />
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="max-w-sm text-muted">{children}</div>
      {action}
    </div>
  );
}
