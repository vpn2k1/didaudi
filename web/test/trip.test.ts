import { describe, expect, it } from 'vitest';
import type { TripPlace } from '@/lib/trip';
import { buildTrip, clock, costSummary, deadline, insertAfter, isoAt, moveStop, reschedule, returnRange, schedule, statusText, stopName, suggestFix, travelTotal, withVehicle, type Places, type Stop, type Trip } from '@/lib/trip';

// Tọa độ chép từ be/data/places.json; kết quả đúng ở SPEC-V2.md mục 9
const place = (slug: string, name: string, latitude: number | null, longitude: number | null): TripPlace => ({ slug, name, latitude, longitude, category: 'sight', tags: [], area: null, provinceSlug: 'ninh-binh', photo: null, openStatus: 'unknown' });
const list = [place('hang-mua', 'Hang Múa', 20.229, 105.93), place('trang-an', 'Tràng An', 20.252726, 105.918081), place('co-do-hoa-lu', 'Cố đô Hoa Lư', 20.284612, 105.905137), place('tam-coc', 'Tam Cốc', 20.2171, 105.937), place('mat-toa-do', 'Chưa rõ', null, null)];
const places: Places = Object.fromEntries(list.map((p) => [p.slug, p]));
const at = (t: string) => isoAt('2026-12-26', t);
const stop = (slug: string, minutes: number, more: Partial<Stop> = {}) => ({ id: slug, kind: 'place', slug, minutes, ...more }) as Stop;
const base: Trip = {
  id: 't', title: 'Hang Múa và Tràng An', revision: 0, startAt: at('07:00'), returnBy: at('19:30'), vehicle: 'motorbike', people: 2, costs: [],
  origin: { label: 'Hồ Hoàn Kiếm', lat: 21.028799, lng: 105.852371 },
  stops: [stop('hang-mua', 90), { id: 'an', kind: 'free', label: 'Ăn trưa, tự chọn quán', minutes: 60 }, stop('trang-an', 150)],
};
const run = (t: Trip) => schedule(t, places);
const fix = (t: Trip) => {
  const f = suggestFix(t, places)!;
  return [f.kind, stopName(f.stop, places), f.minutes, returnRange(f.schedule), f.schedule.status];
};

describe('lịch và giờ về', () => {
  it('về qua nửa đêm thì ghi rõ hôm sau', () => {
    const late = (m: number) => returnRange(run({ ...base, stops: [stop('hang-mua', m)] }));
    expect(late(90)).not.toContain('hôm sau');
    expect(late(720)).toMatch(/^00:\d\d – 01:\d\d hôm sau$/);
  });

  it('đang thêm Tam Cốc thì không đề xuất bỏ chính nó', () => {
    const t = insertAfter(base, stop('tam-coc', 120), 'trang-an');
    expect(suggestFix(t, places)!.stop.id).toBe('tam-coc');
    expect(suggestFix(t, places, 'tam-coc')!.stop.id).not.toBe('tam-coc');
  });

  it('T1: chuyến gốc về 17:15–18:55, dư 35 phút', () => {
    const s = run(base);
    expect(s.stops.map((x) => `${clock(x.start!)}–${clock(x.end!)}`)).toEqual(['10:25–11:55', '11:55–12:55', '13:10–15:40']);
    expect(s.stops.map((x) => x.leg && x.leg !== 'unknown' && [x.leg.fast, x.leg.slow])).toEqual([[155, 205], null, [10, 15]]);
    expect(s.returnLeg).toMatchObject({ fast: 150, slow: 195 });
    expect(returnRange(s)).toBe('17:15 – 18:55');
    expect(statusText(s)).toBe('Về kịp, còn dư 35 phút');
    expect(travelTotal(s)).toEqual({ fast: 315, slow: 415 });
  });

  it('T2, T3: thêm Hoa Lư thì sát giờ, rút Tràng An còn 120 phút thì kịp', () => {
    const t = insertAfter(base, stop('co-do-hoa-lu', 45), 'trang-an');
    expect(returnRange(run(t))).toBe('18:10 – 19:55');
    expect(statusText(run(t))).toBe('Sát giờ. Nếu đường chậm, bạn trễ 25 phút');
    expect(fix(t)).toEqual(['shorten', 'Tràng An', 120, '17:40 – 19:25', 'ok']);
  });

  it('T4: thêm Tam Cốc thì trễ, đề xuất bỏ Tam Cốc', () => {
    const t = insertAfter(base, stop('tam-coc', 120), 'trang-an');
    expect(returnRange(run(t))).toBe('19:40 – 21:25');
    expect(statusText(run(t))).toBe('Trễ ít nhất 10 phút');
    expect(fix(t)).toEqual(['remove', 'Tam Cốc', undefined, '17:15 – 18:55', 'ok']);
  });

  it('T5: rời Hang Múa muộn chỉ tính lại phần chưa đi', () => {
    const t = { ...base, stops: base.stops.map((s) => (s.id === 'hang-mua' ? { ...s, doneAt: at('12:40') } : s)) };
    expect(returnRange(run(t))).toBe('18:50 – 19:40');
    expect(run(t).status).toBe('tight');
    expect(fix(t)).toEqual(['shorten', 'Ăn trưa, tự chọn quán', 45, '18:35 – 19:25', 'ok']);
  });

  it('T11: khoản chưa có giá không bị tính là 0đ', () => {
    const costs = [
      { id: '1', label: 'Thuyền', vnd: 250_000, per: 'person' as const },
      { id: '2', label: 'Ăn trưa', vnd: 100_000, per: 'person' as const },
      { id: '3', label: 'Xăng', vnd: 86_000, per: 'group' as const },
      { id: '4', label: 'Vé Hang Múa', vnd: null, per: 'person' as const },
    ];
    expect(costSummary({ people: 2, costs })).toEqual({ total: 786_000, perPerson: 393_000, missing: 1 });
  });

  it('T12: phút nhập tay dùng cho cả hai mức, mất khi chặng hoặc phương tiện đổi', () => {
    const t = { ...base, returnMinutes: 170, stops: base.stops.map((s) => (s.id === 'hang-mua' ? { ...s, travelMinutes: 200 } : s)) };
    expect(run(t).stops[0]!.leg).toMatchObject({ fast: 200, slow: 200, manual: true });
    // Chen khối tự do không đổi chặng nào
    const free = insertAfter(t, { id: 'nghi', kind: 'free', label: 'Nghỉ', minutes: 30 }, null);
    expect(free).toMatchObject({ returnMinutes: 170 });
    expect(free.stops[1]!.travelMinutes).toBe(200);
    // Thêm điểm cuối: chỉ chặng về đổi
    const more = insertAfter(t, stop('tam-coc', 30), 'trang-an');
    expect([more.returnMinutes, more.stops[0]!.travelMinutes]).toEqual([undefined, 200]);
    // Đưa Tràng An lên trước Hang Múa: cả hai cùng đổi
    const moved = moveStop(moveStop(t, 'trang-an', -1), 'trang-an', -1);
    expect(moved.stops.map((s) => [s.id, s.travelMinutes])).toEqual([['trang-an', undefined], ['hang-mua', undefined], ['an', undefined]]);
    expect(moved.returnMinutes).toBeUndefined();
    expect(withVehicle(t, 'car').stops[0]!.travelMinutes).toBeUndefined();
  });

  it('giờ hẹn: tới sớm thì chờ, tới muộn và chồng nhau thì báo', () => {
    const at2 = (a: string, b?: string) => run({ ...base, stops: [stop('hang-mua', 90, { fixedStart: at(a) }), stop('trang-an', 60, b ? { fixedStart: at(b) } : {})] });
    expect(clock(at2('11:00').stops[0]!.start!)).toBe('11:00');
    expect(at2('10:00').stops[0]!.lateBy).toBe(25);
    expect(at2('13:10', '13:10').conflict?.map((s) => s.id)).toEqual(['hang-mua', 'trang-an']);
    expect(at2('11:00', '13:00').conflict).toBeNull();
  });

  it('đổi ngày: giờ hẹn đi theo ngày mới', () => {
    const t = reschedule({ ...base, stops: [stop('hang-mua', 90, { fixedStart: at('11:00') })] }, '2027-01-02', '08:00', '24:00');
    expect([t.startAt, t.returnBy, t.stops[0]!.fixedStart]).toEqual(['2027-01-02T08:00:00+07:00', '2027-01-03T00:00:00+07:00', '2027-01-02T11:00:00+07:00']);
  });

  it('chưa có tọa độ hoặc đi bộ quá xa: không đoán giờ về, nhập tay thì tính được', () => {
    const t = { ...base, stops: [stop('mat-toa-do', 60)] };
    expect(run(t)).toMatchObject({ status: 'unknown', returnSlow: null });
    expect(run({ ...t, returnMinutes: 30, stops: [stop('mat-toa-do', 60, { travelMinutes: 30 })] }).status).toBe('ok');
    expect(run({ ...base, vehicle: 'walk' }).status).toBe('unknown');
  });
});

describe('tạo chuyến', () => {
  const draft = { date: '2026-12-26', start: '07:00', end: '24:00', origin: base.origin, vehicle: 'motorbike' as const, people: 2 };
  it('chuyến dài có khối ăn trưa, chuyến ngắn thì không; 24:00 là nửa đêm', () => {
    const t = buildTrip(draft, [list[0]!, list[1]!]);
    expect(t.title).toBe('Hang Múa và Tràng An');
    expect(t.stops.map((s) => stopName(s, places))).toEqual(['Hang Múa', 'Ăn trưa, tự chọn quán', 'Tràng An']);
    expect(t.returnBy).toBe('2026-12-27T00:00:00+07:00');
    expect(deadline(run(t))).toBe('24:00');
    const near = { ...list[0]!, latitude: 21.03, longitude: 105.85 };
    expect(buildTrip(draft, [near]).stops).toHaveLength(1);
    expect(buildTrip(draft, [near], { 'hang-mua': 25 }).stops[0]!.minutes).toBe(25);
  });
});
