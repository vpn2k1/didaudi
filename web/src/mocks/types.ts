// Kiểu dữ liệu cho luồng chuyến đi (thiết kế N-series ngoài). Chỉ dùng cho mock; khi nối API thật, thay mocks/ bằng lib/api.ts.
export type Vehicle = 'motorbike' | 'car' | 'bus';
export type PlaceKind = 'sight' | 'food' | 'stay' | 'rest';
export type LockKind = 'time' | 'must' | null;

export interface MockPlace {
  id: string;
  name: string;
  area: string; // vd "Cao Bằng · Thiên nhiên"
  kind: PlaceKind;
  illustration: 'karst' | 'mountain' | 'lake' | 'park' | 'lanterns' | 'cityview' | 'pho' | 'coffee';
  visitMin: number;
  priceVnd: number | null; // null = chưa có giá (hiện "Chưa xác minh")
  verified: boolean;
  seasonNote?: string;
  lat: number;
  lng: number;
}

export interface Visit {
  id: string;
  placeId: string;
  start: string; // "07:30"
  durationMin: number;
  lock: LockKind;
  done: boolean;
  note?: string; // ghi chú riêng – bị ẩn khi chia sẻ
}

export interface Leg {
  fromVisitId: string;
  toVisitId: string;
  minutes: number;
  meters: number;
}

export interface TripDay {
  date: string; // "2027-01-01"
  label: string; // "Ngày 01"
  title: string; // "Khởi hành", "Tham quan", "Trở về"
  visits: Visit[];
  legs: Leg[];
  endAt: string;
}

export interface CostItem {
  id: string;
  label: string; // "Phòng · 2 đêm"
  kind: 'stay' | 'food' | 'ticket' | 'transport';
  lowVnd: number | null;
  highVnd: number | null; // null cả hai = chưa có giá
  manual: boolean; // nhập tay → giữ khi tính lại
  unit?: string;
}

export interface Trip {
  id: string;
  title: string; // "Cao Bằng"
  status: 'draft' | 'ready' | 'offline';
  origin: string;
  destination: string;
  startAt: string; // ISO
  endAt: string;
  people: number;
  vehicle: Vehicle;
  vehicles: number;
  rooms: number;
  nights: number;
  budgetPerPersonVnd: number;
  budgetHard: boolean;
  maxDriveMinPerDay: number;
  breakEveryMin: number;
  interests: string[];
  returnDeadline: string; // "20:00"
  days: TripDay[];
  costs: CostItem[];
  savedAt: string;
  revision: number;
}

export interface SavedPlace {
  placeId: string;
  savedAt: string;
  driveHint: string; // "14h50 trên xe"
}

export interface ShareLink {
  token: string;
  tripId: string;
  expiresAt: string;
  hideExactOrigin: boolean;
  hidePrivateNotes: boolean;
  revoked: boolean;
}
