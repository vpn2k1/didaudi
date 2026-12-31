import { describe, expect, it } from 'vitest';
import { chooseOptions, planParams } from '@/lib/options';
import { clock, type TripDraft } from '@/lib/trip';
import type { PlaceSummary, PlanOption } from '@/lib/types';

const draft: TripDraft = { date: '2026-12-26', start: '07:00', end: '19:30', origin: { label: 'Hồ Hoàn Kiếm', lat: 21.028799, lng: 105.852371 }, vehicle: 'motorbike', people: 2 };
const p = (slug: string, latitude: number, longitude: number) => ({ slug, name: slug, category: 'sight', latitude, longitude, tags: [] }) as unknown as PlaceSummary;
const far = [p('hang-mua', 20.229, 105.93), p('trang-an', 20.252726, 105.918081), p('tam-coc', 20.2171, 105.937)];
const near = p('gan', 21.03, 105.85);
const opt = (score: number, ...places: PlaceSummary[]): PlanOption => ({ score, places });

describe('chọn chuyến', () => {
  it('bớt điểm cuối cho tới khi về kịp, giữ 3 chuyến điểm cao nhất, hòa điểm thì ít đường hơn trước', () => {
    const { chosen } = chooseOptions(draft, [opt(1, near), opt(2, far[0]!), opt(3, ...far), opt(2, near), opt(0.5, near)]);
    expect(chosen.map((o) => o.places.map((x) => x.slug))).toEqual([['hang-mua', 'trang-an'], ['gan'], ['hang-mua']]);
    expect(chosen.every((o) => o.schedule.status === 'ok')).toBe(true);
  });

  it('không chuyến nào về kịp 08:00 → báo giờ về sớm nhất 08:40', () => {
    const { chosen, earliest } = chooseOptions({ ...draft, end: '08:00' }, [opt(1, near), opt(3, ...far)]);
    expect(chosen).toEqual([]);
    expect(clock(earliest!)).toBe('08:40');
  });

  it('GPS chỉ gửi tọa độ đã làm tròn', () => {
    const q = planParams({ ...draft, origin: { ...draft.origin, fromGps: true } }, 'travel', {});
    expect(q).toMatchObject({ near: '21.03,105.85' });
    expect(q).not.toHaveProperty('from');
  });
});
