import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FREE_ROUTES, freeDayEnded, freeTrip } from '@/lib/freeDay';
import { schedule, type TripPlace } from '@/lib/trip';
import { HOAN_KIEM } from '@/lib/tripStore';

const data = JSON.parse(readFileSync(new URL('../../be/data/places.json', import.meta.url), 'utf8')) as TripPlace[];
const bySlug = Object.fromEntries(data.map((p) => [p.slug, p]));

describe('17 điểm miễn phí 1/1/2027', () => {
  it('đủ 17 điểm, không trùng, đều có trong dữ liệu', () => {
    const slugs = FREE_ROUTES.flatMap((r) => r.stops.map((s) => s.slug));
    expect(new Set(slugs).size).toBe(17);
    expect(slugs).toHaveLength(17);
    expect(slugs.filter((s) => !bySlug[s])).toEqual([]);
  });

  it.each(FREE_ROUTES)('$title về kịp giờ, đúng số phút từng điểm', (r) => {
    const t = freeTrip(r, r.stops.map((s) => bySlug[s.slug]!), HOAN_KIEM, 2);
    expect(schedule(t, bySlug).status).toBe('ok');
    expect(t.stops.filter((s) => s.kind === 'place').map((s) => s.minutes)).toEqual(r.stops.map((s) => s.minutes));
  });

  it('hết hạn theo giờ Việt Nam', () => {
    expect(freeDayEnded(new Date('2027-01-01T16:59:00Z'))).toBe(false);
    expect(freeDayEnded(new Date('2027-01-01T17:00:00Z'))).toBe(true);
  });
});
