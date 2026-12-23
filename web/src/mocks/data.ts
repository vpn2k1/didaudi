import type { CostItem, MockPlace, SavedPlace, ShareLink, Trip } from './types';

export const PLACES: Record<string, MockPlace> = {
  'ban-gioc': { id: 'ban-gioc', name: 'Thác Bản Giốc', area: 'Cao Bằng · Thiên nhiên', kind: 'sight', illustration: 'karst', visitMin: 90, priceVnd: null, verified: false, seasonNote: 'Mùa khô thường gặp (tháng 11–04). Chưa có ghi nhận trong ngày.', lat: 22.855, lng: 106.723 },
  'nguom-ngao': { id: 'nguom-ngao', name: 'Động Ngườm Ngao', area: 'Cao Bằng · Hang động', kind: 'sight', illustration: 'mountain', visitMin: 60, priceVnd: 50000, verified: false, lat: 22.842, lng: 106.706 },
  'khuoi-ky': { id: 'khuoi-ky', name: 'Làng đá Khuổi Ky', area: 'Cao Bằng · Văn hóa', kind: 'stay', illustration: 'lanterns', visitMin: 60, priceVnd: null, verified: false, lat: 22.76, lng: 106.4 },
  'truc-lam': { id: 'truc-lam', name: 'Thiền viện Trúc Lâm', area: 'Cao Bằng · Tâm linh', kind: 'sight', illustration: 'park', visitMin: 45, priceVnd: 0, verified: false, lat: 22.83, lng: 106.7 },
  'ho-ban-viet': { id: 'ho-ban-viet', name: 'Hồ Bản Viết', area: 'Cao Bằng · Hồ', kind: 'sight', illustration: 'lake', visitMin: 30, priceVnd: 0, verified: false, lat: 22.85, lng: 106.71 },
  'phia-thap': { id: 'phia-thap', name: 'Làng Phia Thắp', area: 'Cao Bằng · Làng cổ', kind: 'sight', illustration: 'lanterns', visitMin: 40, priceVnd: null, verified: false, lat: 22.81, lng: 106.5 },
  'ba-vi': { id: 'ba-vi', name: 'Vườn quốc gia Ba Vì', area: 'Rừng thông · Chuyến ngắn ngày', kind: 'sight', illustration: 'park', visitMin: 120, priceVnd: 60000, verified: false, lat: 21.07, lng: 105.37 },
  'ha-noi': { id: 'ha-noi', name: 'Hà Nội', area: 'Điểm xuất phát', kind: 'rest', illustration: 'cityview', visitMin: 0, priceVnd: null, verified: true, lat: 21.0285, lng: 105.8542 },
};

const costs: CostItem[] = [
  { id: 'c-stay', label: 'Phòng · 2 đêm', kind: 'stay', lowVnd: 900000, highVnd: 900000, manual: true, unit: '450.000 đ × 1 phòng × 2 đêm' },
  { id: 'c-food', label: 'Ăn uống', kind: 'food', lowVnd: 1200000, highVnd: 1200000, manual: false },
  { id: 'c-ticket', label: 'Vé tham quan', kind: 'ticket', lowVnd: 300000, highVnd: 300000, manual: false },
  { id: 'c-move', label: 'Di chuyển', kind: 'transport', lowVnd: 600000, highVnd: 600000, manual: false },
];

export const TRIP_CAO_BANG: Trip = {
  id: 'cao-bang-3n',
  title: 'Cao Bằng',
  status: 'ready',
  origin: 'Hà Nội',
  destination: 'Cao Bằng',
  startAt: '2027-01-01T06:00:00+07:00',
  endAt: '2027-01-03T20:00:00+07:00',
  people: 2,
  vehicle: 'motorbike',
  vehicles: 1,
  rooms: 1,
  nights: 2,
  budgetPerPersonVnd: 2500000,
  budgetHard: true,
  maxDriveMinPerDay: 360,
  breakEveryMin: 90,
  interests: ['Thiên nhiên', 'Núi', 'Thác'],
  returnDeadline: '20:00',
  savedAt: '2026-12-22T08:00:00+07:00',
  revision: 5,
  costs,
  days: [
    { date: '2027-01-01', label: 'Ngày 01', title: 'Khởi hành', endAt: '15:00', legs: [{ fromVisitId: 'v1', toVisitId: 'v2', minutes: 300, meters: 270000 }], visits: [
      { id: 'v1', placeId: 'ha-noi', start: '06:00', durationMin: 0, lock: 'time', done: true },
      { id: 'v2', placeId: 'khuoi-ky', start: '15:00', durationMin: 60, lock: null, done: true, note: 'Gọi homestay trước 14:00' },
    ] },
    { date: '2027-01-02', label: 'Ngày 02', title: 'Tham quan', endAt: '17:05', legs: [{ fromVisitId: 'v3', toVisitId: 'v4', minutes: 15, meters: 6000 }, { fromVisitId: 'v4', toVisitId: 'v5', minutes: 15, meters: 7000 }, { fromVisitId: 'v5', toVisitId: 'v5b', minutes: 45, meters: 30000 }], visits: [
      { id: 'v2b', placeId: 'khuoi-ky', start: '07:00', durationMin: 30, lock: null, done: true },
      { id: 'v3', placeId: 'ban-gioc', start: '07:30', durationMin: 90, lock: 'time', done: false },
      { id: 'v4', placeId: 'truc-lam', start: '10:00', durationMin: 45, lock: null, done: false },
      { id: 'v5', placeId: 'nguom-ngao', start: '13:30', durationMin: 60, lock: null, done: false },
      { id: 'v5b', placeId: 'khuoi-ky', start: '16:00', durationMin: 0, lock: null, done: false },
    ] },
    { date: '2027-01-03', label: 'Ngày 03', title: 'Trở về', endAt: '19:30', legs: [{ fromVisitId: 'v6', toVisitId: 'v7', minutes: 320, meters: 280000 }], visits: [
      { id: 'v6', placeId: 'phia-thap', start: '08:30', durationMin: 30, lock: null, done: false },
      { id: 'v7', placeId: 'ha-noi', start: '19:30', durationMin: 0, lock: 'must', done: false },
    ] },
  ],
};

export const TRIP_BA_VI: Trip = {
  ...TRIP_CAO_BANG,
  id: 'ba-vi-1n',
  title: 'Ba Vì',
  status: 'draft',
  destination: 'Ba Vì',
  startAt: '2027-01-09T06:30:00+07:00',
  endAt: '2027-01-09T20:00:00+07:00',
  nights: 0,
  rooms: 0,
  revision: 1,
  days: [{ date: '2027-01-09', label: 'Ngày 01', title: 'Trong ngày', endAt: '18:00', legs: [], visits: [{ id: 'b1', placeId: 'ba-vi', start: '09:30', durationMin: 120, lock: null, done: false }] }],
  costs: [],
};

export const TRIPS: Trip[] = [TRIP_CAO_BANG, TRIP_BA_VI];

export const SAVED: SavedPlace[] = [
  { placeId: 'ban-gioc', savedAt: '2026-12-20', driveHint: '14h50 trên xe' },
  { placeId: 'ba-vi', savedAt: '2026-12-21', driveHint: '3h20 trên xe' },
];

export const SHARE: ShareLink = { token: 'demo', tripId: 'cao-bang-3n', expiresAt: '2026-12-29', hideExactOrigin: true, hidePrivateNotes: true, revoked: false };
export const SHARE_EXPIRED: ShareLink = { ...SHARE, token: 'het-han', expiresAt: '2026-12-01', revoked: true };

export const placeOf = (id: string) => PLACES[id]!;
export const tripById = (id: string) => TRIPS.find((t) => t.id === id);
