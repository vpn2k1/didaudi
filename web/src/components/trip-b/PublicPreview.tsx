import { PLACES } from '@/mocks/data';
import type { Trip } from '@/mocks/types';
import { CARD, fmtDM } from './shared';

/** Bản công khai: chỉ tên điểm, giờ và tiêu đề ngày. Cố ý KHÔNG có ghi chú riêng, tọa độ hay điểm đi chính xác. */
export function PublicPreview({ trip }: { trip: Trip }) {
  return (
    <ol className={`${CARD} divide-y divide-line py-1`}>
      {trip.days.map((d) => {
        const stops = d.visits.filter((v) => PLACES[v.placeId]?.kind !== 'rest' || v.lock === 'must' || v === d.visits[0]);
        const main = d.visits.find((v) => v.lock) ?? d.visits[0];
        return (
          <li key={d.date} className="py-3">
            <p className="font-bold">{fmtDM(d.date)} {PLACES[main!.placeId]?.name} <span className="font-normal text-muted">· {d.title}</span></p>
            <p className="text-sm text-muted">{stops.map((v) => `${v.start} ${PLACES[v.placeId]?.name}`).join(' → ')}</p>
          </li>
        );
      })}
    </ol>
  );
}
