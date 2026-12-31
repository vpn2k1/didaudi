import { coarse } from './geo';
import { buildTrip, reachKm, schedule, toMin, isoAt, toTripPlace, travelTotal, type Schedule, type Trip, type TripDraft, type TripPlace } from './trip';
import type { PlanOption } from './types';

export interface TripOption {
  trip: Trip;
  places: TripPlace[];
  schedule: Schedule;
  score: number;
}

const SHORT_WINDOW_MIN = 5 * 60;

export function planParams(draft: TripDraft, intent: string, filter: { prefs?: string; budget?: string }) {
  const windowMin = toMin(isoAt(draft.date, draft.end)) - toMin(isoAt(draft.date, draft.start));
  const h = +draft.start.slice(0, 2);
  const { origin } = draft;
  return {
    intent,
    // GPS chỉ gửi vị trí đã làm tròn; nơi công khai người dùng chọn thì gửi đúng tọa độ
    ...(origin.fromGps ? { near: coarse(origin) } : { from: `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}` }),
    radius: ['food', 'cafe'].includes(intent) ? Math.min(15, reachKm(draft.vehicle, windowMin)) : reachKm(draft.vehicle, windowMin),
    // Chuyến dài đi qua nhiều buổi nên không lọc theo buổi
    time: windowMin > SHORT_WINDOW_MIN ? undefined : h < 11 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night',
    prefs: filter.prefs,
    budget: filter.budget,
  };
}

/**
 * Tính giờ cho từng cụm, giữ tối đa 3 chuyến điểm cao nhất không Trễ; hòa điểm thì ưu tiên ít thời gian đi đường.
 * Cụm chưa về kịp thì bớt dần điểm cuối trước khi loại.
 */
export function chooseOptions(draft: TripDraft, options: PlanOption[]): { chosen: TripOption[]; earliest: number | null } {
  const make = (places: TripPlace[], score: number): TripOption => {
    const trip = buildTrip(draft, places);
    return { trip, places, score, schedule: schedule(trip, Object.fromEntries(places.map((p) => [p.slug, p]))) };
  };
  let earliest: number | null = null;
  const fit = options.flatMap((o) => {
    const all = o.places.map(toTripPlace);
    let last: TripOption | null = null;
    for (let n = all.length; n > 0; n--) {
      last = make(all.slice(0, n), o.score);
      if (last.schedule.status === 'ok') return [last];
    }
    if (last?.schedule.returnSlow != null) earliest = Math.min(earliest ?? Infinity, last.schedule.returnSlow);
    return last?.schedule.status === 'tight' ? [last] : [];
  });
  const drive = (o: TripOption) => travelTotal(o.schedule)?.slow ?? Infinity;
  return { chosen: fit.sort((a, b) => b.score - a.score || drive(a) - drive(b)).slice(0, 3), earliest };
}
