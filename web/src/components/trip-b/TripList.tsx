'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { PLACES } from '@/mocks/data';
import { hm } from '@/mocks/format';
import { addTrip, removeTrip, updateTrip, useMockState } from '@/mocks/store';
import type { Trip } from '@/mocks/types';
import { PlaceImage } from '../PlaceImage';
import { Skeleton } from '../ui';
import { StatusCard } from '../StatusCard';
import { Icon } from '../Icon';
import { exportJson, BTN_CTA, BTN_DANGER, BTN_GHOST, BTN_PRIMARY, CARD, Dialog, fmtDM, PageShell, ROW, SideImage, SUB, TRIP_SUB } from './common';
import { ListTabs } from './SavedList';
import { TripStateScreen } from './TripStates';

const STATUS = { draft: 'Bản nháp', ready: 'Sẵn sàng', offline: 'Đã tải' } as const;
const SUB_PLACE = (t: Trip) => TRIP_SUB[t.id] ?? t.days.flatMap((d) => d.visits).find((v) => PLACES[v.placeId]?.kind !== 'rest')?.placeId ?? '';
const driveMin = (t: Trip) => t.days.flatMap((d) => d.legs).reduce((s, l) => s + l.minutes, 0);

export function TripList() {
  const sp = useSearchParams();
  const router = useRouter();
  const state = sp.get('state');
  const tab = sp.get('tab') === 'mine' ? 'mine' : 'all';
  const { trips } = useMockState();
  const [panel, setPanel] = useState<{ id: string; kind: 'manage' | 'delete' } | null>(() => (state === 'manage' || state === 'delete' ? { id: trips[0]?.id ?? '', kind: state } : null));
  const [done, setDone] = useState<string | null>(null);
  const cur = panel && trips.find((t) => t.id === panel.id);

  if (state === 'offline' || state === 'error' || state === 'conflict' || state === 'saved') return <TripStateScreen kind={state} />;
  if (state === 'loading')
    return (
      <PageShell back={{ href: '/', label: 'ĐiĐâuĐi' }} crumb="Chuyến đi" title="Chuyến đi của tôi" wide>
        <div role="status" aria-label="Đang tải" className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-40 rounded-[20px]" />)}</div>
      </PageShell>
    );
  const list = state === 'empty' ? [] : trips;

  if (cur && panel?.kind === 'manage')
    return (
      <PageShell wide back={{ href: '/', label: 'ĐiĐâuĐi' }} crumb="Chuyến đi" title="Quản lý chuyến đi">
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[3fr_2fr]">
          <section className={CARD} aria-label={`Quản lý ${cur.title}`}>
            <dl>
              <div className={ROW}><dt>{cur.title}</dt><dd className="font-bold">Sửa {fmtDM(cur.savedAt)}</dd></div>
              <div className={ROW}><dt>Tải ngoại tuyến</dt><dd><button type="button" className="font-bold underline disabled:no-underline" disabled={cur.status === 'offline'} onClick={() => { updateTrip(cur.id, (t) => ({ ...t, status: 'offline' })); setDone(`Đã tải ${cur.title} để dùng ngoại tuyến.`); }}>Đã lưu</button></dd></div>
              <div className={ROW}><dt>Tạo bản sao</dt><dd><button type="button" className="font-bold underline" onClick={() => { addTrip({ ...structuredClone(cur), id: `${cur.id}-ban-sao-${Date.now().toString(36)}`, title: `${cur.title} (bản sao)`, status: 'draft', revision: 1 }); setDone('Đã tạo bản sao.'); }}>Nhân bản</button></dd></div>
              <div className={ROW}><dt>Xuất dữ liệu</dt><dd><button type="button" className="font-bold underline" onClick={() => exportJson(cur)}>JSON</button></dd></div>
              <div className={ROW}><dt>Xóa khỏi máy</dt><dd><button type="button" className="font-bold text-danger underline" onClick={() => setPanel({ id: cur.id, kind: 'delete' })}>Xóa</button></dd></div>
            </dl>
            {done && <p role="status" className="mt-3 rounded-2xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">{done}</p>}
            <button type="button" className={`${BTN_CTA} mt-4 w-full`} onClick={() => router.push(`/chuyen-di/${cur.id}`)}>Mở lịch trình</button>
            <button type="button" className="mt-3 h-11 rounded-full bg-brand-50 px-5 text-sm font-bold text-brand-700 hover:bg-brand-100" onClick={() => setPanel({ id: cur.id, kind: 'delete' })}>Xóa bản lưu</button>
            <button type="button" className="ml-2 mt-3 h-11 px-3 text-sm font-bold text-muted" onClick={() => setPanel(null)}>Đóng</button>
          </section>
          <div className="space-y-4">
            <SideImage illustration={PLACES[SUB_PLACE(cur)]?.illustration ?? 'lanterns'} title={cur.title} />
            <div className="rounded-[20px] bg-brand-50 p-4 text-sm"><p className="font-bold">Bản lưu trên thiết bị</p><p className="text-muted">Xóa dữ liệu trình duyệt có thể làm mất lịch.</p></div>
          </div>
        </div>
      </PageShell>
    );

  return (
    <PageShell back={{ href: '/', label: 'ĐiĐâuĐi' }} crumb="Chuyến đi" title="Chuyến đi của tôi" wide>
      <ListTabs active={tab} />
      {done && <p role="status" className="mb-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">{done}</p>}
      {list.length === 0 ? (
        <StatusCard icon={<Icon name="map" className="size-10" />} title="Chưa có chuyến đi" actions={<Link href="/chuyen-di/moi" className={BTN_PRIMARY}>Tạo chuyến mới</Link>}>Tạo chuyến đầu tiên, lịch sẽ lưu trên máy của bạn.</StatusCard>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {list.map((t) => {
            const pid = SUB_PLACE(t);
            const sub = SUB[pid];
            return (
              <li key={t.id} className="rounded-[20px] border border-line bg-surface p-5">
                <div className="relative h-56 overflow-hidden rounded-[18px] md:h-[286px]">
                  <Link href={`/chuyen-di/${t.id}`} aria-label={`Mở lịch trình ${t.title}`} className="absolute inset-0 z-10" />
                  <PlaceImage illustration={PLACES[pid]?.illustration ?? 'karst'} className="absolute inset-0" credit="none" />
                  <div aria-hidden className="absolute inset-0 bg-brand-900/45" />
                  <h2 className="absolute bottom-4 left-5 text-2xl font-extrabold text-white">{t.title}</h2>
                  <button type="button" onClick={() => setPanel({ id: t.id, kind: 'manage' })} className="absolute right-3 top-3 z-20 grid size-10 place-items-center rounded-full bg-white/90 text-xl font-bold text-brand-700" aria-label={`Quản lý chuyến ${t.title}`}>…</button>
                </div>
                <p className="mt-3 text-sm">{sub?.[0] ?? `${t.days.length} ngày · ${fmtDM(t.startAt)} – ${fmtDM(t.endAt)}`}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <b className="text-sm">{STATUS[t.status]}</b>
                  <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{sub?.[2] ?? `${hm(driveMin(t))} trên xe`}</span>
                </div>
                <Link href={`/chuyen-di/${t.id}`} className={`${BTN_GHOST} mt-3 w-full`}>Mở lịch trình</Link>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-6"><Link href="/chuyen-di/moi" className="inline-flex h-[54px] w-full items-center justify-center rounded-[14px] bg-gold-400 font-bold text-brand-900 hover:bg-gold-300">Tạo chuyến mới</Link></div>
      <p className="mt-4 text-xs text-muted">Dữ liệu minh họa, lưu trong bộ nhớ trình duyệt của bản mock.</p>

      {cur && panel?.kind === 'delete' && (
        <Dialog title="Xóa chuyến đi?" onClose={() => setPanel(null)}>
          <p className="mb-1 font-bold">{cur.title} · {cur.days.length} ngày</p>
          <p className="mb-4 text-sm text-muted">Bản lưu trên máy sẽ bị xóa và không khôi phục được.</p>
          <div className="grid gap-2">
            <button type="button" className={BTN_GHOST} onClick={() => exportJson(cur)}>Xuất JSON trước khi xóa</button>
            <button type="button" className={BTN_DANGER} onClick={() => { removeTrip(cur.id); setDone(`Đã xóa ${cur.title}.`); setPanel(null); }}>Xác nhận xóa</button>
            <button type="button" className={BTN_PRIMARY} onClick={() => setPanel(null)}>Giữ chuyến đi</button>
          </div>
        </Dialog>
      )}
    </PageShell>
  );
}
