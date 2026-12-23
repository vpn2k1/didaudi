import { addMin } from '@/mocks/format';
import { PLACES } from '@/mocks/data';
import type { Leg, Trip, TripDay, Visit } from '@/mocks/types';

export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h! * 60 + m!;
};
export const fromMin = (m: number) => addMin('00:00', m);

/** Dựng lại các chặng đi giữa các lần ghé liên tiếp; giữ số phút cũ nếu cặp điểm không đổi. */
export function relink(day: TripDay, visits: Visit[]): TripDay {
  const legs: Leg[] = visits.slice(1).map((v, i) => {
    const prev = visits[i]!;
    return day.legs.find((l) => l.fromVisitId === prev.id && l.toVisitId === v.id) ?? { fromVisitId: prev.id, toVisitId: v.id, minutes: 15, meters: 6000 };
  });
  const last = visits[visits.length - 1];
  return { ...day, visits, legs, endAt: last ? addMin(last.start, last.durationMin) : day.endAt };
}

/** Hai lần ghé bị khóa giờ trùng nhau trong cùng một ngày. */
export function findConflict(day: TripDay): [Visit, Visit] | null {
  const locked = day.visits.filter((v) => v.lock === 'time');
  for (let i = 0; i < locked.length; i++) for (let j = i + 1; j < locked.length; j++) if (locked[i]!.start === locked[j]!.start) return [locked[i]!, locked[j]!];
  return null;
}

export const lastDay = (t: Trip) => t.days[t.days.length - 1]!;
/** Số phút còn lại trước giờ về (âm = trễ). */
export const slackMin = (t: Trip, endAt = lastDay(t).endAt) => toMin(t.returnDeadline) - toMin(endAt);

/** Chiếu các điểm tham quan của ngày lên khung W×H (số ghim = thứ tự trong lịch). */
export function projectPins(day: TripDay, W: number, H: number, PAD: number) {
  const pins = day.visits.map((v, i) => ({ v, n: i + 1, p: PLACES[v.placeId]! })).filter((x) => x.p.kind === 'sight');
  const lats = pins.map((x) => x.p.lat), lngs = pins.map((x) => x.p.lng);
  const [la0, la1, ln0, ln1] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  return pins.map((x) => ({
    ...x,
    x: PAD + (ln1 === ln0 ? 0.5 : (x.p.lng - ln0) / (ln1 - ln0)) * (W - 2 * PAD),
    y: H - PAD - (la1 === la0 ? 0.5 : (x.p.lat - la0) / (la1 - la0)) * (H - 2 * PAD),
  }));
}
