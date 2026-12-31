import { haversineKm } from './geo';
import type { Category, LatLng, PlaceSummary } from './types';

/** Chuyến đi trong ngày (docs/didaudi/SPEC-V2.md, mục 6 và 7). Hàm thuần, chạy trên máy người dùng. */
export type Vehicle = 'motorbike' | 'car' | 'walk';
export type Stop = { id: string; minutes: number; travelMinutes?: number; fixedStart?: string; doneAt?: string; note?: string } & (
  | { kind: 'place'; slug: string }
  | { kind: 'free'; label: string }
);
export interface Cost {
  id: string;
  label: string;
  vnd: number | null;
  per: 'person' | 'group';
}
export interface Trip {
  id: string;
  title: string;
  revision: number;
  /** ISO, giờ Việt Nam. */
  startAt: string;
  returnBy: string;
  origin: LatLng & { label: string; fromGps?: boolean };
  vehicle: Vehicle;
  people: number;
  stops: Stop[];
  costs: Cost[];
  /** Số phút chặng về do người dùng nhập. */
  returnMinutes?: number;
  returnedAt?: string;
}

/** Phần địa điểm lưu kèm chuyến đi, để xem và sửa lịch khi mất mạng. */
export type TripPlace = Pick<PlaceSummary, 'slug' | 'name' | 'category' | 'tags' | 'area' | 'provinceSlug' | 'latitude' | 'longitude' | 'photo' | 'openStatus'>;
export type Places = Record<string, TripPlace | undefined>;
export const toTripPlace = ({ slug, name, category, tags, area, provinceSlug, latitude, longitude, photo, openStatus }: PlaceSummary): TripPlace => ({
  slug, name, category, tags, area, provinceSlug, latitude, longitude, photo, openStatus,
});

export const VISIT_MIN: Record<Category, number> = { sight: 90, fun: 120, food: 45, cafe: 60, stay: 60 };
export const VEHICLE_LABEL: Record<Vehicle, string> = { motorbike: 'xe máy', car: 'ô tô', walk: 'đi bộ' };

// ---------- Thời gian đi đường ----------

// Tốc độ km/h [chậm, nhanh]. Giả định ban đầu, chưa đo: đối chiếu ít nhất 10 chặng thật mỗi phương tiện trước khi phát hành.
const SPEED: Record<Vehicle, { near: [number, number]; far: [number, number] | null }> = {
  motorbike: { near: [18, 28], far: [32, 42] },
  car: { near: [15, 28], far: [40, 60] },
  walk: { near: [4, 5], far: null },
};
const FAR_KM = 15;

export interface Leg {
  fast: number;
  slow: number;
  /** null khi thiếu tọa độ. */
  km: number | null;
  manual?: boolean;
}

const roundUp5 = (min: number) => Math.max(5, Math.ceil(min / 5 - 1e-9) * 5);

/** null = chưa ước tính được (thiếu tọa độ, hoặc đi bộ quá xa). */
export function travel(from: LatLng, to: LatLng, vehicle: Vehicle): Leg | null {
  const straight = haversineKm(from, to);
  const km = straight * (straight < FAR_KM ? 1.3 : 1.2);
  const speed = km <= FAR_KM ? SPEED[vehicle].near : SPEED[vehicle].far;
  return speed && { fast: roundUp5((km / speed[1]) * 60), slow: roundUp5((km / speed[0]) * 60), km };
}

/** Bán kính chim bay xa nhất còn đáng hỏi API: dành hết thời gian cho đường đi và về ở mức nhanh. */
export function reachKm(vehicle: Vehicle, windowMin: number): number {
  const { near, far } = SPEED[vehicle];
  const km = (windowMin / 2 / 60) * (far ?? near)[1];
  return Math.min(150, Math.max(1, far ? km / 1.2 : Math.min(km / 1.3, FAR_KM / 1.3)));
}

// ---------- Lịch ----------

export interface ScheduledStop {
  stop: Stop;
  /** Chặng tới điểm này; null với khối tự do; 'unknown' khi chưa tính được. */
  leg: Leg | 'unknown' | null;
  /** Phút tuyệt đối (từ epoch) theo mức chậm; null khi có đoạn trước đó chưa tính được. */
  start: number | null;
  end: number | null;
  /** Số phút tới muộn so với giờ hẹn. */
  lateBy: number;
}
export type Status = 'ok' | 'tight' | 'late' | 'unknown';
export interface Schedule {
  startAt: number;
  returnBy: number;
  stops: ScheduledStop[];
  returnLeg: Leg | 'unknown' | null;
  returnFast: number | null;
  returnSlow: number | null;
  status: Status;
  /** Hai điểm có giờ hẹn chồng nhau. */
  conflict: [Stop, Stop] | null;
}

export const toMin = (iso: string) => Math.round(Date.parse(iso) / 60_000);

const coordsOf = (stop: Stop, places: Places): LatLng | null => {
  const p = stop.kind === 'place' ? places[stop.slug] : undefined;
  return p?.latitude != null && p.longitude != null ? { lat: p.latitude, lng: p.longitude } : null;
};

export function schedule(trip: Trip, places: Places): Schedule {
  const startAt = toMin(trip.startAt);
  const returnBy = toMin(trip.returnBy);
  let fast = startAt;
  let slow = startAt;
  let known = true;
  let at: LatLng | null = trip.origin;
  let moved = false;

  const legTo = (to: LatLng | null, manual: number | undefined): Leg | 'unknown' => {
    const est = at && to ? travel(at, to, trip.vehicle) : null;
    const leg = manual != null ? { fast: manual, slow: manual, km: est?.km ?? null, manual: true } : est;
    if (leg) {
      fast += leg.fast;
      slow += leg.slow;
    } else known = false;
    at = to;
    return leg ?? 'unknown';
  };

  const stops = trip.stops.map((stop): ScheduledStop => {
    let leg: ScheduledStop['leg'] = null;
    if (stop.kind === 'place') {
      leg = legTo(coordsOf(stop, places), stop.travelMinutes);
      moved = true;
    }
    let lateBy = 0;
    if (stop.fixedStart) {
      const f = toMin(stop.fixedStart);
      if (known) lateBy = Math.max(0, slow - f);
      fast = Math.max(fast, f);
      slow = Math.max(slow, f);
    }
    let start = slow;
    fast += stop.minutes;
    slow += stop.minutes;
    if (stop.doneAt) {
      // Đã rời điểm này: giờ thật thay cho giờ tính, kể cả các đoạn trước chưa tính được
      fast = slow = toMin(stop.doneAt);
      start = Math.min(start, slow);
      known = true;
    }
    return { stop, leg, start: known ? start : null, end: known ? slow : null, lateBy };
  });

  const returnLeg = moved ? legTo(trip.origin, trip.returnMinutes) : null;
  const fixed = trip.stops.flatMap((stop) => (stop.fixedStart ? [{ stop, from: toMin(stop.fixedStart) }] : []));
  let conflict: Schedule['conflict'] = null;
  for (let i = 1; i < fixed.length && !conflict; i++) {
    const a = fixed[i - 1]!;
    const b = fixed[i]!;
    if (b.from < a.from + a.stop.minutes) conflict = [a.stop, b.stop];
  }
  return {
    startAt,
    returnBy,
    stops,
    returnLeg,
    returnFast: known ? fast : null,
    returnSlow: known ? slow : null,
    status: !known ? 'unknown' : slow <= returnBy ? 'ok' : fast <= returnBy ? 'tight' : 'late',
    conflict,
  };
}

/** Tổng thời gian trên đường; null khi còn đoạn chưa tính được. */
export function travelTotal(s: Schedule): { fast: number; slow: number } | null {
  const legs = [...s.stops.map((x) => x.leg), s.returnLeg].filter((l) => l !== null);
  if (legs.includes('unknown')) return null;
  return (legs as Leg[]).reduce((sum, l) => ({ fast: sum.fast + l.fast, slow: sum.slow + l.slow }), { fast: 0, slow: 0 });
}

// ---------- Sửa lịch ----------

/** Điểm liền trước mỗi điểm (null = nơi đi) và điểm cuối cùng, bỏ qua khối tự do. */
function links(stops: Stop[]) {
  const before = new Map<string, string | null>();
  let prev: string | null = null;
  for (const s of stops) {
    if (s.kind !== 'place') continue;
    before.set(s.id, prev);
    prev = s.id;
  }
  return { before, last: prev };
}

/** Đổi danh sách điểm; số phút đường nhập tay chỉ giữ lại ở chặng còn nguyên hai đầu. */
export function withStops(trip: Trip, stops: Stop[]): Trip {
  const old = links(trip.stops);
  const now = links(stops);
  return {
    ...trip,
    returnMinutes: old.last === now.last ? trip.returnMinutes : undefined,
    stops: stops.map((s) => (s.travelMinutes != null && old.before.has(s.id) && old.before.get(s.id) !== now.before.get(s.id) ? { ...s, travelMinutes: undefined } : s)),
  };
}

export function withVehicle(trip: Trip, vehicle: Vehicle): Trip {
  if (vehicle === trip.vehicle) return trip;
  return { ...trip, vehicle, returnMinutes: undefined, stops: trip.stops.map((s) => ({ ...s, travelMinutes: undefined })) };
}

/** Đổi ngày, giờ đi, giờ về; giờ hẹn giữ nguyên giờ trong ngày. */
export function reschedule(trip: Trip, date: string, start: string, end: string): Trip {
  const shift = toMin(isoAt(date, '00:00')) - toMin(isoAt(dateOf(trip.startAt), '00:00'));
  return {
    ...trip,
    startAt: isoAt(date, start),
    returnBy: isoAt(date, end),
    stops: trip.stops.map((s) => (s.fixedStart ? { ...s, fixedStart: minToIso(toMin(s.fixedStart) + shift) } : s)),
  };
}

export function insertAfter(trip: Trip, stop: Stop, afterId: string | null): Trip {
  const i = trip.stops.findIndex((s) => s.id === afterId) + 1;
  return withStops(trip, [...trip.stops.slice(0, i), stop, ...trip.stops.slice(i)]);
}

export function moveStop(trip: Trip, id: string, by: -1 | 1): Trip {
  const i = trip.stops.findIndex((s) => s.id === id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= trip.stops.length) return trip;
  const stops = [...trip.stops];
  [stops[i], stops[j]] = [stops[j]!, stops[i]!];
  return withStops(trip, stops);
}

export interface Fix {
  kind: 'shorten' | 'remove';
  stop: Stop;
  minutes?: number;
  trip: Trip;
  schedule: Schedule;
}

/** Cách đầu tiên đưa chuyến về Kịp (mục 6.4). Mỗi lần thử bắt đầu lại từ lịch gốc. keepId: điểm đang thêm, không đề xuất bỏ. */
export function suggestFix(trip: Trip, places: Places, keepId?: string): Fix | null {
  const todo = trip.stops.filter((s) => !s.doneAt);
  const longest = (list: Stop[], cut: number) => list.filter((s) => s.minutes - cut >= 30).sort((a, b) => b.minutes - a.minutes)[0];
  const open = todo.filter((s) => s.kind === 'place' && !s.fixedStart);
  const shorten = (stop: Stop | undefined, cut: number): Omit<Fix, 'schedule'>[] =>
    stop ? [{ kind: 'shorten', stop, minutes: stop.minutes - cut, trip: { ...trip, stops: trip.stops.map((s) => (s.id === stop.id ? { ...s, minutes: s.minutes - cut } : s)) } }] : [];

  const tries = [
    ...shorten(longest(todo.filter((s) => s.kind === 'free'), 15), 15),
    ...shorten(longest(open, 30), 30),
    ...open.filter((s) => s.id !== keepId).reverse().map((stop): Omit<Fix, 'schedule'> => ({ kind: 'remove', stop, trip: withStops(trip, trip.stops.filter((s) => s.id !== stop.id)) })),
  ];
  for (const t of tries) {
    const s = schedule(t.trip, places);
    if (s.status === 'ok') return { ...t, schedule: s };
  }
  return null;
}

// ---------- Chi phí ----------

export function costSummary(trip: Pick<Trip, 'costs' | 'people'>) {
  const total = trip.costs.reduce((sum, c) => sum + (c.vnd ?? 0) * (c.per === 'person' ? trip.people : 1), 0);
  return { total, perPerson: Math.ceil(total / trip.people / 1000) * 1000, missing: trip.costs.filter((c) => c.vnd == null).length };
}

// ---------- Tạo chuyến ----------

export const newId = () => Math.random().toString(36).slice(2, 10);

export interface TripDraft {
  date: string; // YYYY-MM-DD
  start: string; // HH:mm
  end: string; // HH:mm, "24:00" = nửa đêm
  origin: Trip['origin'];
  vehicle: Vehicle;
  people: number;
}

/** "24:00" thành 00:00 hôm sau. */
export const isoAt = (date: string, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  return minToIso(Math.round(Date.parse(`${date}T00:00:00+07:00`) / 60_000) + h * 60 + m);
};
export const minToIso = (min: number) => `${new Date((min + VN_OFFSET) * 60_000).toISOString().slice(0, 16)}:00+07:00`;

const LONG_TRIP_MIN = 5 * 60;

/** Chuyến từ một cụm điểm gợi ý. Chuyến dài quá 5 giờ có sẵn một khối ăn 60 phút, đặt ở điểm gần 12:00 nhất. minutes: số phút ở lại theo slug, thay cho mức mặc định. */
export function buildTrip(draft: TripDraft, picked: TripPlace[], minutes: Record<string, number> = {}): Trip {
  const places = Object.fromEntries(picked.map((p) => [p.slug, p]));
  const trip: Trip = {
    id: newId(),
    title: tripTitle(picked.map((p) => p.name)),
    revision: 0,
    startAt: isoAt(draft.date, draft.start),
    returnBy: isoAt(draft.date, draft.end),
    origin: draft.origin,
    vehicle: draft.vehicle,
    people: draft.people,
    stops: picked.map((p) => ({ id: newId(), kind: 'place', slug: p.slug, minutes: minutes[p.slug] ?? VISIT_MIN[p.category] })),
    costs: [],
  };
  const s = schedule(trip, places);
  if (!picked.length || s.returnSlow == null || s.returnSlow - s.startAt <= LONG_TRIP_MIN || picked.some((p) => p.category === 'food')) return trip;
  const noon = toMin(isoAt(draft.date, '12:00'));
  const nearest = [...s.stops].sort((a, b) => Math.abs(a.end! - noon) - Math.abs(b.end! - noon))[0]!;
  const h = clock(nearest.end!).slice(0, 2);
  const meal = +h < 10 ? 'Ăn sáng' : +h < 15 ? 'Ăn trưa' : 'Ăn tối';
  return insertAfter(trip, { id: newId(), kind: 'free', label: `${meal}, tự chọn quán`, minutes: 60 }, nearest.stop.id);
}

export const tripTitle = (names: string[]) => (names.length < 2 ? (names[0] ?? 'Chuyến mới') : `${names.slice(0, -1).join(', ')} và ${names.at(-1)}`);

// ---------- Hiển thị ----------

const VN_OFFSET = 7 * 60; // Việt Nam không đổi giờ mùa
export const clock = (min: number) => {
  const m = (((min + VN_OFFSET) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
export const dateOf = (iso: string) => minToIso(toMin(iso)).slice(0, 10);
/** Hạn 00:00 hôm sau hiện là 24:00. */
export const deadline = (s: Pick<Schedule, 'returnBy' | 'startAt'>) => (clock(s.returnBy) === '00:00' && s.returnBy > s.startAt ? '24:00' : clock(s.returnBy));
export const duration = (min: number) => (min < 60 ? `${min} phút` : `${Math.floor(min / 60)} giờ${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`);
export const range = (a: number, b: number, f: (n: number) => string) => {
  if (a === b) return f(a);
  return f === duration && b < 60 ? `${a} – ${duration(b)}` : `${f(a)} – ${f(b)}`;
};
export function returnRange(s: Schedule): string | null {
  if (s.returnFast == null || s.returnSlow == null) return null;
  const day = (m: number) => Math.floor((m + VN_OFFSET) / 1440) - Math.floor((s.startAt + VN_OFFSET) / 1440);
  const tag = (d: number) => (d === 0 ? '' : d === 1 ? ' hôm sau' : ` sau ${d} ngày`);
  const [a, b] = [day(s.returnFast), day(s.returnSlow)];
  if (s.returnFast === s.returnSlow) return clock(s.returnSlow) + tag(b);
  return `${clock(s.returnFast)}${a === b ? '' : tag(a)} – ${clock(s.returnSlow)}${tag(b)}`;
}
export const money = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

/** "T7 26/12" */
export function dayLabel(date: string) {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return `${['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

export function statusText(s: Schedule): string {
  if (s.status === 'unknown') return 'Chưa tính được giờ về';
  if (s.status === 'ok') return s.returnBy === s.returnSlow ? 'Về kịp, vừa đúng hạn' : `Về kịp, còn dư ${duration(s.returnBy - s.returnSlow!)}`;
  if (s.status === 'tight') return `Sát giờ. Nếu đường chậm, bạn trễ ${duration(s.returnSlow! - s.returnBy)}`;
  return `Trễ ít nhất ${duration(s.returnFast! - s.returnBy)}`;
}

/** Nhãn dải giờ cho trình đọc màn hình. */
export function scheduleLabel(s: Schedule): string {
  const back = s.returnFast == null || s.returnSlow == null ? '' : `, về ${returnRange(s)}`;
  return `Đi ${clock(s.startAt)}${back}, phải về trước ${deadline(s)}. ${statusText(s)}`;
}

export const stopName = (stop: Stop, places: Places) => (stop.kind === 'free' ? stop.label : (places[stop.slug]?.name ?? 'Địa điểm chưa tải được'));
