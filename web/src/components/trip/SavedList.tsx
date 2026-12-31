'use client';

import Link from 'next/link';
import { duration, range, travel, VEHICLE_LABEL } from '@/lib/trip';
import { toggleSaved, useTripState } from '@/lib/tripStore';
import { Icon } from '../Icon';
import { btnPrimary, Empty, Loading, Thumb } from './ui';

export function SavedList() {
  const { saved, places, draft, ready } = useTripState();
  if (!ready) return <Loading />;
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6">
      <h1 className="text-4xl font-extrabold tracking-tight">Đã lưu</h1>
      {saved.length === 0 ? (
        <Empty title="Chưa lưu địa điểm nào" action={<Link href="/tinh-thanh" className={btnPrimary}>Tìm địa điểm</Link>}>Bấm Lưu ở trang một địa điểm để xem lại tại đây và thêm nhanh vào chuyến.</Empty>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {saved.map((slug) => {
            const p = places[slug];
            if (!p) return null;
            const leg = p.latitude != null && p.longitude != null ? travel(draft.origin, { lat: p.latitude, lng: p.longitude }, draft.vehicle) : null;
            return (
              <li key={slug} className="relative flex items-center gap-4 py-3">
                <Thumb place={p} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[17px] font-bold leading-snug"><Link href={`/dia-diem/${slug}`} className="after:absolute after:inset-0">{p.name}</Link></h2>
                  {leg && <p className="text-muted">{range(leg.fast, leg.slow, duration)} {VEHICLE_LABEL[draft.vehicle]} từ {draft.origin.label}</p>}
                </div>
                <button type="button" aria-label={`Bỏ lưu ${p.name}`} onClick={() => toggleSaved(p)} className="relative z-10 grid size-11 shrink-0 place-items-center text-brand-600">
                  <Icon name="bookmark" className="size-6 fill-current" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-6 text-[15px] text-muted">Danh sách này chỉ lưu trên máy này.</p>
    </div>
  );
}
