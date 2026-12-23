'use client';
import Link from 'next/link';
import { useState } from 'react';
import { PLACES } from '@/mocks/data';
import { useMockState } from '@/mocks/store';
import { Icon } from '../Icon';
import { StatusCard } from '../StatusCard';
import { exportJson, BTN_CTA, CARD, fmtDate, PageShell, ROW, Rows, SideImage } from './common';

const home = { href: '/chuyen-di', label: 'Chuyến đi' };
const LINK = 'inline-flex h-10 items-center justify-center font-bold text-ink';
const TXT = 'font-bold text-brand-700 underline';

/** E1 ngoại tuyến, E3 chưa lưu được, S4 khôi phục bản trước, S1 đã lưu trên máy. */
export function TripStateScreen({ kind }: { kind: 'offline' | 'error' | 'conflict' | 'saved' }) {
  const trip = useMockState().trips[0];
  const [msg, setMsg] = useState('');
  const [fixed, setFixed] = useState(false);
  const [gone, setGone] = useState(false);
  if (!trip) return null;
  const visits = (trip.days[1]?.visits ?? trip.days[0]!.visits).filter((v) => !v.done && v.durationMin > 0).slice(0, 2);
  const explore = <Link href="/" className={LINK}>Về khám phá</Link>;
  const status = msg && <p role="status" className="w-full rounded-2xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">{msg}</p>;
  const ver = (n: number) => `Phiên bản ${String(n).padStart(2, '0')}`;

  if (kind === 'saved')
    return (
      <StatusCard icon={<Icon name="shield" className="size-10" />} title="Lịch đã lưu trên máy" actions={<><Link href={`/chuyen-di/${trip.id}`} className={`${BTN_CTA} w-full`}>Xem chuyến đi</Link>{explore}</>}>
        <Rows rows={[[trip.title, `${trip.days.length} ngày`], ['Ngoại tuyến', 'Sẵn sàng']]} />
      </StatusCard>
    );

  if (kind === 'error')
    return (
      <StatusCard icon={<Icon name="info" className="size-10" />} title="Chưa lưu được lịch" role="alert" actions={<><button type="button" className={`${BTN_CTA} w-full`} onClick={() => exportJson(trip)}>Xuất bản JSON</button>{explore}</>}>
        <Rows rows={[
          ['Bản trước', 'Đã giữ lại'],
          ['Bản vừa sửa', fixed ? 'Đã lưu' : 'Chưa lưu'],
          [<button key="c" type="button" className="text-left" onClick={() => setMsg('Đã dọn bộ nhớ mẫu (mô phỏng, không xóa dữ liệu thật).')}>Dọn bộ nhớ</button>, <button key="r" type="button" className={TXT} onClick={() => { setFixed(true); setMsg('Đã lưu lại thành công (mô phỏng).'); }}>Thử lại</button>],
        ]} />
        {status}
      </StatusCard>
    );

  if (kind === 'conflict')
    return (
      <PageShell wide back={home} crumb="Hoàn tác" title="Khôi phục bản trước">
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[3fr_2fr]">
          <section className={CARD}>
            <dl>
              <div className={ROW}><dt>Lịch hiện tại</dt><dd className="font-bold">{ver(trip.revision)}</dd></div>
              <div className={ROW}><dt>Lịch đã lưu</dt><dd className="font-bold">{ver(trip.revision - 1)}</dd></div>
            </dl>
            {msg && <p role="status" className="mt-3 rounded-2xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">{msg}</p>}
            <button type="button" disabled={gone} className={`${BTN_CTA} mt-4 w-full`} onClick={() => setMsg(`Đã khôi phục ${ver(trip.revision - 1)} (mô phỏng).`)}>Khôi phục</button>
            <button type="button" disabled={gone} className="mt-3 h-11 rounded-full bg-brand-50 px-5 text-sm font-bold text-brand-700 hover:bg-brand-100 disabled:opacity-50" onClick={() => { setGone(true); setMsg('Đã xóa bản lưu (mô phỏng).'); }}>Xóa bản lưu</button>
          </section>
          <div className="space-y-4">
            <SideImage illustration="lanterns" title="Khuổi Ky" />
            <div className="rounded-[20px] bg-brand-50 p-4 text-sm"><p className="font-bold">Bản lưu trên thiết bị</p><p className="text-muted">Xóa dữ liệu trình duyệt có thể làm mất lịch.</p></div>
          </div>
        </div>
      </PageShell>
    );

  return (
    <StatusCard icon={<Icon name="navigation" className="size-10" />} title="Bạn đang ngoại tuyến" actions={<><button type="button" className={`${BTN_CTA} w-full`} onClick={() => window.location.reload()}>Thử kết nối lại</button>{explore}</>}>
      <Rows rows={[
        ['Đồng bộ lần cuối', `${fmtDate(trip.savedAt).slice(0, 5)} · ${trip.savedAt.slice(11, 16)}`],
        ...visits.map((v) => [`${v.start} ${PLACES[v.placeId]?.name}`, `${v.durationMin} phút`]),
        ['Tính lại tuyến', 'Tạm khóa'],
      ]} />
    </StatusCard>
  );
}
