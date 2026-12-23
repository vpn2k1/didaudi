'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { illustrationSrc } from '@/lib/images';
import { Notice, Skeleton } from '../ui';
import { StatusCard } from '../StatusCard';
import { useTrip } from '@/mocks/store';
import type { Trip } from '@/mocks/types';

export const card = 'rounded-[20px] border border-line bg-white';
export const btnPrimary = 'inline-flex h-12 items-center justify-center gap-2 rounded-[14px] bg-brand-600 px-5 font-bold text-white transition hover:bg-brand-700 disabled:opacity-50';
export const btnGold = 'inline-flex h-[54px] items-center justify-center gap-2 rounded-[14px] bg-gold-400 px-6 font-bold text-brand-900 transition hover:brightness-95 disabled:opacity-50';
export const btnGhost = 'inline-flex h-12 items-center justify-center gap-2 rounded-[14px] border border-line bg-white px-5 font-bold text-brand-700 transition hover:bg-brand-50';
export const field = 'h-12 w-full rounded-[14px] border border-line bg-white px-4 font-semibold text-ink';
export const pillCls = 'inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700';

export type UiState = 'offline' | 'error' | 'loading' | 'empty' | 'conflict' | null;
export function useUiState(): UiState {
  const s = useSearchParams().get('state');
  return s === 'offline' || s === 'error' || s === 'loading' || s === 'empty' || s === 'conflict' ? s : null;
}

export const dmy = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
export const range = (t: Pick<Trip, 'startAt' | 'endAt'>) => `${t.startAt.slice(8, 10)} – ${dmy(t.endAt)}`;

/** Khung trang chung: đường dẫn, tiêu đề, cột phụ. */
export function TripPage({ crumb, title, children, aside, wide }: { crumb: string; title: string; children: React.ReactNode; aside?: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`mx-auto w-full px-4 py-6 md:px-6 md:py-8 ${wide ? 'max-w-6xl' : 'max-w-5xl'}`}>
      <nav aria-label="Đường dẫn" className="mb-4 text-sm font-semibold text-muted">
        <Link href="/chuyen-di" className="text-brand-700">‹ Chuyến đi</Link> <span aria-hidden>/</span> <span>{crumb}</span>
      </nav>
      <h1 className="mb-5 text-2xl font-extrabold tracking-tight text-ink md:text-3xl">{title}</h1>
      <div className={aside ? 'grid gap-5 lg:grid-cols-[1fr_340px]' : ''}>
        <div className="min-w-0">{children}</div>
        {aside}
      </div>
    </div>
  );
}

export function TripSummary({ title, origin, when, people, cover }: { title: string; origin: string; when: string; people: string; cover?: boolean }) {
  return (
    <aside aria-label="Tóm tắt chuyến đi" className={`${card} h-fit space-y-4 overflow-hidden ${cover ? '' : 'p-5'}`}>
      {cover && (
        <div className="relative h-40 bg-brand-50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={illustrationSrc('mountain')} alt="" className="size-full object-cover" />
          <span className="absolute bottom-2 left-3 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-muted">Ảnh minh họa</span>
        </div>
      )}
      <h2 className={`text-xl font-extrabold text-ink ${cover ? 'px-5' : ''}`}>{title}</h2>
      {[['Khởi hành', origin], ['Thời gian', when], ['Số người', people]].map(([k, v]) => (
        <div key={k} className={cover ? 'px-5 last:pb-5' : ''}>
          <p className="text-xs font-bold uppercase text-muted">{k}</p>
          <p className="font-bold text-ink">{v}</p>
        </div>
      ))}
    </aside>
  );
}

export const tripSummary = (t: Trip) => <TripSummary title={t.title} origin={t.origin} when={range(t)} people={`${t.people} người · ${t.vehicles} xe`} />;

/** Xử lý chuyến không tồn tại + các trạng thái ?state=loading|error|offline cho trang chi tiết chuyến. */
export function TripGate({ id, children }: { id: string; children: (trip: Trip) => React.ReactNode }) {
  const trip = useTrip(id);
  const st = useUiState();
  if (st === 'loading')
    return (
      <div className="mx-auto max-w-5xl space-y-3 px-4 py-8" role="status" aria-label="Đang tải chuyến đi">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    );
  if (st === 'error')
    return (
      <StatusCard role="alert" icon="⚠️" title="Chưa tải được chuyến đi" actions={<Link href="?" className={btnPrimary}>Thử lại</Link>}>
        Kết nối gián đoạn. Lịch đã lưu trên máy vẫn được giữ nguyên.
      </StatusCard>
    );
  if (!trip)
    return (
      <StatusCard icon="🧭" title="Không tìm thấy chuyến đi" actions={<Link href="/chuyen-di" className={btnPrimary}>Về danh sách chuyến đi</Link>}>
        Chuyến đi có thể đã bị xóa.
      </StatusCard>
    );
  return (
    <>
      {st === 'offline' && (
        <div className="mx-auto max-w-5xl px-4 pt-4">
          <Notice tone="warn">Bạn đang ngoại tuyến. Thay đổi được lưu trên máy và đồng bộ khi có mạng.</Notice>
        </div>
      )}
      {children(trip)}
    </>
  );
}

export const DEMO_NOTE = 'Giờ và chi phí minh họa, chưa xác minh.';
