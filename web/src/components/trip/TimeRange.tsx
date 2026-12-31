'use client';

const FROM = 6 * 60;
const TO = 24 * 60;
const STEP = 15;
const GAP = 60;
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const min = (t: string) => {
  const [h, m] = t.split(':').map(Number) as [number, number];
  return h * 60 + m;
};
const times = (from: number, to: number) => Array.from({ length: Math.floor((to - from) / STEP) + 1 }, (_, i) => hhmm(from + i * STEP));

/** Chọn giờ đi và giờ phải về: kéo hai đầu, dùng phím mũi tên, hoặc chọn thẳng giờ. */
export function TimeRange({ start, end, onChange }: { start: string; end: string; onChange: (v: { start: string; end: string }) => void }) {
  const a = min(start);
  const b = min(end);
  const setStart = (m: number) => onChange({ start: hhmm(Math.min(m, b - GAP)), end });
  const setEnd = (m: number) => onChange({ start, end: hhmm(Math.max(m, a + GAP)) });
  const pct = (m: number) => ((m - FROM) / (TO - FROM)) * 100;
  const select = 'min-h-11 cursor-pointer appearance-none bg-transparent text-[2.75rem] font-extrabold leading-tight tabular-nums tracking-tight md:text-6xl';
  // Núm rộng 32px chạy trong thanh nên phần tô phải bù theo tâm núm
  const x = (m: number) => `calc(${pct(m)}% + ${16 - pct(m) * 0.32}px)`;
  const options = (list: string[], now: string) => (list.includes(now) ? list : [...list, now].sort()).map((t) => <option key={t}>{t}</option>);

  return (
    <div>
      <div className="flex justify-between">
        <label className="text-sm text-muted">
          Đi
          <select value={start} onChange={(e) => setStart(min(e.target.value))} className={`${select} block text-ink`}>
            {options(times(FROM, b - GAP), start)}
          </select>
        </label>
        <label className="text-right text-sm text-muted">
          Phải về trước
          <select value={end} onChange={(e) => setEnd(min(e.target.value))} className={`${select} block text-right text-ink`}>
            {options(times(a + GAP, TO), end)}
          </select>
        </label>
      </div>
      <div className="relative mt-2 h-11">
        <div className="absolute inset-x-0 top-1/2 h-6 -translate-y-1/2 rounded-full bg-spare" />
        <div className="absolute top-1/2 h-6 -translate-y-1/2 bg-gold-400" style={{ left: x(a), right: `calc(100% - (${x(b).slice(5, -1)}))` }} />
        <input type="range" min={FROM} max={TO} step={STEP} value={a} onChange={(e) => setStart(+e.target.value)} aria-label="Giờ đi" aria-valuetext={start} className="time-thumb" />
        <input type="range" min={FROM} max={TO} step={STEP} value={b} onChange={(e) => setEnd(+e.target.value)} aria-label="Giờ phải về" aria-valuetext={end} className="time-thumb" />
      </div>
      <div aria-hidden className="mt-1 flex justify-between text-sm text-muted">
        {['6h', '12h', '18h', '24h'].map((t) => <span key={t}>{t}</span>)}
      </div>
    </div>
  );
}
