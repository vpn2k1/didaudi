'use client';
import { useSyncExternalStore } from 'react';
import { dateOf, dayLabel, minToIso, toMin, type Places, type Trip, type TripDraft, type TripPlace } from './trip';

/** Chuyến đi, địa điểm đã lưu và lựa chọn gần nhất: chỉ nằm trong localStorage của máy này. */
export interface TripState {
  trips: Trip[];
  /** Bản chụp địa điểm dùng trong chuyến và mục Đã lưu, để xem khi mất mạng. */
  places: Places;
  saved: string[];
  draft: TripDraft;
}
interface Snapshot extends TripState {
  /** false khi render ở server và lần render đầu ở client. */
  ready: boolean;
  /** Thay đổi gần nhất chưa ghi được vào máy (thường do hết chỗ). */
  saveFailed: boolean;
}

const KEY = 'didaudi.trips.v2';
export const HOAN_KIEM = { label: 'Hồ Hoàn Kiếm', lat: 21.028799, lng: 105.852371 };

const today = () => dateOf(new Date().toISOString());
const addDays = (date: string, n: number) => minToIso(toMin(`${date}T00:00:00+07:00`) + n * 1440).slice(0, 10);
/** Hai ngày cuối tuần gần nhất, tính cả hôm nay. */
export function weekendDays(from = today()): string[] {
  return Array.from({ length: 8 }, (_, i) => addDays(from, i)).filter((d) => /^(T7|CN)/.test(dayLabel(d))).slice(0, 2);
}
const defaultDraft = (): TripDraft => ({ date: weekendDays()[0]!, start: '07:00', end: '19:30', origin: HOAN_KIEM, vehicle: 'motorbike', people: 2 });

const EMPTY: Snapshot = { trips: [], places: {}, saved: [], draft: { date: '2026-01-03', start: '07:00', end: '19:30', origin: HOAN_KIEM, vehicle: 'motorbike', people: 2 }, ready: false, saveFailed: false };
let state = EMPTY;
const listeners = new Set<() => void>();

export function parseState(raw: string | null): TripState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<TripState> | null;
    if (!s || !Array.isArray(s.trips) || !Array.isArray(s.saved) || typeof s.places !== 'object' || !s.places) return null;
    const draft = { ...defaultDraft(), ...s.draft };
    if (draft.date < today()) draft.date = defaultDraft().date;
    return { trips: s.trips, places: s.places, saved: s.saved, draft };
  } catch {
    return null;
  }
}

function load() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    // Bản lưu không đọc được: giữ lại một bản để không ghi đè mất dữ liệu của người dùng
    if (raw && !parseState(raw)) localStorage.setItem(`${KEY}.hong`, raw);
  } catch {
    /* trình duyệt chặn localStorage: vẫn dùng được trong phiên này, lần ghi đầu tiên sẽ báo lỗi */
  }
  state = { ...(parseState(raw) ?? { trips: [], places: {}, saved: [], draft: defaultDraft() }), ready: true, saveFailed: false };
}

function snapshot() {
  if (!state.ready) load();
  return state;
}
const notify = () => listeners.forEach((l) => l());

/** Ghi lỗi thì bản đã lưu trước đó còn nguyên, thay đổi mới chỉ còn trong bộ nhớ và saveFailed = true. */
function commit(change: Partial<TripState>) {
  const next = { ...snapshot(), ...change };
  const { trips, places, saved, draft } = next;
  const used = new Set([...saved, ...trips.flatMap((t) => t.stops.flatMap((s) => (s.kind === 'place' ? [s.slug] : [])))]);
  const kept: Places = Object.fromEntries(Object.entries(places).filter(([slug]) => used.has(slug)));
  let saveFailed = false;
  try {
    localStorage.setItem(KEY, JSON.stringify({ trips, places: kept, saved, draft } satisfies TripState));
  } catch {
    saveFailed = true;
  }
  state = { ...next, saveFailed };
  notify();
}

function onStorage(e: StorageEvent) {
  if (e.key !== KEY) return;
  load(); // tab khác vừa sửa
  notify();
}
function subscribe(l: () => void) {
  if (!listeners.size) window.addEventListener('storage', onStorage);
  listeners.add(l);
  return () => {
    listeners.delete(l);
    if (!listeners.size) window.removeEventListener('storage', onStorage);
  };
}

export const useTripState = () => useSyncExternalStore(subscribe, snapshot, () => EMPTY);
export const getTripState = (): TripState => snapshot();
export const retrySave = () => commit({});

const withPlaces = (list: TripPlace[]): Places => ({ ...snapshot().places, ...Object.fromEntries(list.map((p) => [p.slug, p])) });

export const setDraft = (change: Partial<TripDraft>) => commit({ draft: { ...snapshot().draft, ...change } });
export const addTrip = (trip: Trip, places: TripPlace[] = [], index = 0) => commit({ trips: [...snapshot().trips.slice(0, index), trip, ...snapshot().trips.slice(index)], places: withPlaces(places) });
export const removeTrip = (id: string) => commit({ trips: snapshot().trips.filter((t) => t.id !== id) });
export const updateTrip = (id: string, fn: (t: Trip) => Trip, places: TripPlace[] = []) =>
  commit({ trips: snapshot().trips.map((t) => (t.id === id ? { ...fn(t), revision: t.revision + 1 } : t)), places: withPlaces(places) });
export function toggleSaved(place: TripPlace) {
  const { saved } = snapshot();
  commit({ saved: saved.includes(place.slug) ? saved.filter((s) => s !== place.slug) : [place.slug, ...saved], places: withPlaces([place]) });
}

export function downloadTrips() {
  const { trips, places, saved } = snapshot();
  const url = URL.createObjectURL(new Blob([JSON.stringify({ trips, places, saved }, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `chuyen-di-${today()}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
