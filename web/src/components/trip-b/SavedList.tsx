'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { PLACES } from '@/mocks/data';
import { toggleSaved, useMockState } from '@/mocks/store';
import { Icon } from '../Icon';
import { PlaceImage } from '../PlaceImage';
import { StatusCard } from '../StatusCard';
import { BTN_CTA, Rows, SUB } from './common';

export function SavedList() {
  const { saved } = useMockState();
  const empty = useSearchParams().get('state') === 'empty';
  const [msg, setMsg] = useState('');
  if (!saved.length || empty)
    return (
      <StatusCard icon={<Icon name="pin" className="size-10" />} title="Chưa có điểm đã lưu" actions={<><Link href="/" className={`${BTN_CTA} w-full`}>Khám phá điểm đến</Link><Link href="/" className="inline-flex h-10 items-center justify-center font-bold text-ink">Về khám phá</Link></>}>
        <Rows rows={[['Lưu địa điểm', 'Chạm vào trái tim']]} />
      </StatusCard>
    );
  return (
    <>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {saved.map((s) => {
          const p = PLACES[s.placeId];
          if (!p) return null;
          const [sub, region] = SUB[p.id] ?? [p.area, '', ''];
          return (
            <li key={s.placeId} className="rounded-[20px] border border-line bg-surface p-5">
              <div className="relative h-56 overflow-hidden rounded-[18px] md:h-[286px]">
                <PlaceImage illustration={p.illustration} className="absolute inset-0" credit="none" />
                <div aria-hidden className="absolute inset-0 bg-brand-900/45" />
                <h3 className="absolute bottom-4 left-5 right-14 text-2xl font-extrabold text-white">{p.name}</h3>
                <button type="button" aria-label={`Bỏ lưu ${p.name}`} onClick={() => toggleSaved(p.id)} className="absolute right-3 top-3 size-10 rounded-full bg-white/90 text-xl text-danger">♥</button>
              </div>
              <p className="mt-3 text-sm">{sub}</p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <b className="text-sm">{region || p.area}</b>
                <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{s.driveHint || 'Chưa tính thời gian đi'}</span>
              </div>
              <p className="mt-2 text-xs text-muted">Ảnh vẽ minh họa · dữ liệu mẫu, chưa xác minh</p>
            </li>
          );
        })}
      </ul>
      {msg && <p role="status" className="mt-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">{msg}</p>}
      <button type="button" className={`${BTN_CTA} mt-4 w-full`} onClick={() => setMsg('Đã thêm các điểm đã lưu vào chuyến nháp (mô phỏng).')}>Thêm vào chuyến</button>
    </>
  );
}

export function ListTabs({ active }: { active: 'all' | 'saved' | 'mine' }) {
  const tabs = [['all', 'Tất cả', '/chuyen-di'], ['saved', 'Đã lưu', '/da-luu'], ['mine', 'Chuyến của tôi', '/chuyen-di?tab=mine']] as const;
  return (
    <nav aria-label="Danh mục" className="mb-5 flex gap-2 overflow-x-auto">
      {tabs.map(([k, label, href]) => (
        <Link key={k} href={href} aria-current={active === k ? 'page' : undefined} className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-bold ${active === k ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700 hover:bg-brand-100'}`}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
