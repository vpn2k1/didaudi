import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Trip, TripPlace } from '@/lib/trip';

const KEY = 'didaudi.trips.v2';
const place: TripPlace = { slug: 'hang-mua', name: 'Hang Múa', category: 'sight', tags: [], area: null, provinceSlug: 'ninh-binh', latitude: 20.229, longitude: 105.93, photo: null, openStatus: 'unknown' };
const trip: Trip = {
  id: 't1', title: 'Hang Múa', revision: 0, startAt: '2027-01-02T07:00:00+07:00', returnBy: '2027-01-02T19:30:00+07:00', origin: { label: 'A', lat: 21, lng: 105 }, vehicle: 'motorbike', people: 2, costs: [],
  stops: [{ id: 's1', kind: 'place', slug: 'hang-mua', minutes: 90, travelMinutes: 200 }],
};
let data: Map<string, string>;
let full = false;
const fresh = async () => {
  vi.resetModules(); // như tải lại trang
  return import('@/lib/tripStore');
};

beforeEach(() => {
  data = new Map();
  full = false;
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (full) throw new DOMException('đầy', 'QuotaExceededError');
      data.set(k, v);
    },
  });
});

describe('lưu chuyến trên máy', () => {
  it('T12: tải lại trang còn nguyên chuyến, số phút nhập tay và địa điểm', async () => {
    (await fresh()).addTrip(trip, [place]);
    const s = (await fresh()).getTripState();
    expect(s.trips[0]).toEqual(trip);
    expect(s.places['hang-mua']?.name).toBe('Hang Múa');
  });

  it('T8: máy đầy thì báo lỗi, bản lưu trước đó còn nguyên, thử lại được', async () => {
    const store = await fresh();
    store.addTrip(trip, [place]);
    const before = data.get(KEY);
    full = true;
    store.updateTrip('t1', (t) => ({ ...t, title: 'Mới' }));
    expect(store.getTripState()).toMatchObject({ saveFailed: true, trips: [{ title: 'Mới', revision: 1 }] });
    expect(data.get(KEY)).toBe(before);
    full = false;
    store.retrySave();
    expect(store.getTripState()).toMatchObject({ saveFailed: false });
    expect(JSON.parse(data.get(KEY)!).trips[0].title).toBe('Mới');
  });

  it('bản lưu hỏng: mở trang trống và giữ lại bản cũ', async () => {
    data.set(KEY, '{hỏng');
    expect((await fresh()).getTripState().trips).toEqual([]);
    expect(data.get(`${KEY}.hong`)).toBe('{hỏng');
  });

  it('bỏ lưu địa điểm thì dọn khỏi bản ghi; xóa chuyến hoàn tác được', async () => {
    const store = await fresh();
    store.toggleSaved(place);
    expect(JSON.parse(data.get(KEY)!).places).toHaveProperty('hang-mua');
    store.toggleSaved(place);
    expect(JSON.parse(data.get(KEY)!).places).toEqual({});
    store.addTrip(trip, [place]);
    store.removeTrip('t1');
    store.addTrip(trip);
    expect(store.getTripState().places['hang-mua']).toBeDefined();
  });

  it('hai ngày cuối tuần gần nhất', async () => {
    const { weekendDays } = await fresh();
    expect(weekendDays('2026-12-31')).toEqual(['2027-01-02', '2027-01-03']);
    expect(weekendDays('2026-12-27')).toEqual(['2026-12-27', '2027-01-02']);
  });
});
