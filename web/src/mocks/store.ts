'use client';
import { useSyncExternalStore } from 'react';
import { SAVED, TRIPS } from './data';
import { syncPlaces } from './live';
import type { SavedPlace, Trip } from './types';

// Store mock trong bộ nhớ (reset khi tải lại trang). Khi nối API thật chỉ cần thay file này.
interface State { trips: Trip[]; saved: SavedPlace[] }
let state: State = { trips: structuredClone(TRIPS), saved: structuredClone(SAVED) };
const listeners = new Set<() => void>();
const KEY = 'didaudi.trips.v1';
let hydrated = false;
const emit = () => {
  state = { ...state }; // đổi identity để useSyncExternalStore render lại
  if (hydrated) try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* đầy bộ nhớ: bỏ qua, dữ liệu vẫn còn trong phiên */ }
  listeners.forEach((l) => l());
};
// Chạy một lần ở client (sau mount) để tránh lệch hydration: nạp bản lưu trên máy + dữ liệu địa điểm thật.
function hydrate() {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = JSON.parse(raw) as State;
  } catch { /* bản lưu hỏng: dùng dữ liệu mẫu */ }
  emit();
  syncPlaces().then((changed) => changed && emit()).catch(() => { /* API chưa chạy: giữ dữ liệu mẫu */ });
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  hydrate();
  return () => void listeners.delete(l);
};

export const useMockState = () => useSyncExternalStore(subscribe, () => state, () => state);
export const useTrip = (id: string) => useMockState().trips.find((t) => t.id === id);

export function updateTrip(id: string, fn: (t: Trip) => Trip) {
  state = { ...state, trips: state.trips.map((t) => (t.id === id ? { ...fn(t), revision: t.revision + 1 } : t)) };
  emit();
}
export function addTrip(t: Trip) {
  state = { ...state, trips: [t, ...state.trips] };
  emit();
}
export function removeTrip(id: string) {
  state = { ...state, trips: state.trips.filter((t) => t.id !== id) };
  emit();
}
export function toggleSaved(placeId: string) {
  const has = state.saved.some((s) => s.placeId === placeId);
  state = { ...state, saved: has ? state.saved.filter((s) => s.placeId !== placeId) : [...state.saved, { placeId, savedAt: new Date().toISOString().slice(0, 10), driveHint: '' }] };
  emit();
}
export function resetMock() {
  state = { trips: structuredClone(TRIPS), saved: structuredClone(SAVED) };
  emit();
}
