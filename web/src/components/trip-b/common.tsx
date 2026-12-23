'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { PlaceImage } from '../PlaceImage';
import { StatusCard } from '../StatusCard';
import { BTN_PRIMARY } from './shared';

export * from './shared';


export const useStateParam = () => useSearchParams().get('state');

export function PageShell({ back, crumb, title, children, wide }: { back: { href: string; label: string }; crumb: string; title: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`mx-auto w-full px-4 py-6 md:py-10 ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <nav aria-label="Điều hướng" className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted">
        <Link href={back.href} className="text-brand-700 hover:underline">‹ {back.label}</Link>
        <span aria-hidden>/</span>
        <span>{crumb}</span>
      </nav>
      <h1 className="mb-5 text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
      {children}
    </div>
  );
}

export function NotFoundTrip() {
  return (
    <StatusCard icon="🧭" title="Không tìm thấy chuyến đi" actions={<Link href="/chuyen-di" className={BTN_PRIMARY}>Về danh sách chuyến đi</Link>}>
      Chuyến đi này không còn trong bản mock hiện tại (có thể đã bị xóa).
    </StatusCard>
  );
}

/** Hộp thoại đơn giản: đóng bằng Esc, tập trung vào hộp khi mở. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid items-end bg-brand-900/50 md:place-items-center" onClick={onClose}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="max-h-[90dvh] w-full overflow-auto rounded-t-[24px] bg-surface p-6 outline-none md:max-w-md md:rounded-[24px]">
        <h2 className="mb-4 text-xl font-bold">{title}</h2>
        {children}
      </div>
    </div>
  );
}


export function exportJson(t: unknown & { id: string }) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(t, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${t.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
}


/** Ảnh minh họa có tên đè ảnh (cột phải ở các frame web). */
export function SideImage({ illustration, title }: { illustration: Parameters<typeof PlaceImage>[0]['illustration']; title: string }) {
  return (
    <div className="relative h-44 overflow-hidden rounded-[20px] md:h-[230px]">
      <PlaceImage illustration={illustration} className="absolute inset-0" credit="none" />
      <div aria-hidden className="absolute inset-0 bg-brand-900/45" />
      <p className="absolute bottom-4 left-5 text-2xl font-extrabold text-white">{title}</p>
    </div>
  );
}
export const ROW = 'flex items-center justify-between gap-3 border-b border-line py-3 text-sm last:border-0';

/** Hàng nhãn / giá trị xanh dùng trong thẻ trạng thái (E1, E3, S1, S2, 11c). */
export function Rows({ rows }: { rows: ReactNode[][] }) {
  return (
    <dl className="w-full text-left text-ink">
      {rows.map(([k, v], i) => <div key={i} className={ROW}><dt>{k}</dt><dd className="font-bold text-brand-700">{v}</dd></div>)}
    </dl>
  );
}
