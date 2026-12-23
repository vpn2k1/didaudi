'use client';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { SHARE } from '@/mocks/data';
import { useTrip } from '@/mocks/store';
import { BTN_CTA, CARD, NotFoundTrip, PageShell, ROW, SideImage } from './common';
import { PublicPreview } from './PublicPreview';

const DAY = 86400000;
const ddmm = (ms: number) => new Date(ms).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });

export function ShareView() {
  const { id } = useParams<{ id: string }>();
  const trip = useTrip(id);
  const [days, setDays] = useState(7);
  const [link, setLink] = useState<{ expires: number; revoked: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  if (!trip) return <NotFoundTrip />;
  const url = `didau.di/s/${SHARE.token}`; // mock: chưa có dịch vụ tạo liên kết thật

  const copy = async () => {
    try { await navigator.clipboard.writeText(`https://${url}`); setCopied(true); } catch { setCopied(false); }
  };

  const title = link ? 'Quản lý liên kết' : 'Chia sẻ chuyến đi';
  return (
    <PageShell wide back={{ href: `/chuyen-di/${trip.id}`, label: 'Lịch trình' }} crumb={link ? 'Chia sẻ' : 'Chỉ đọc'} title={title}>
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[3fr_2fr]">
        <section className={CARD} aria-labelledby="qt">
          <h2 id="qt" className="mb-1 text-lg font-bold">Quyền truy cập</h2>
          {link ? (
            <>
              <div className={ROW}><code className="font-bold">{url}</code><button type="button" className="font-bold text-brand-700 underline disabled:opacity-50" disabled={link.revoked} onClick={copy}>{copied ? 'Đã sao chép' : 'Sao chép'}</button></div>
              <div className={ROW}><span>Hết hạn</span><b>{link.revoked ? 'Đã thu hồi' : ddmm(link.expires)}</b></div>
              <div className={ROW}><span>Bản đã tải</span><b>Vẫn tồn tại</b></div>
              <button type="button" className={`${BTN_CTA} mt-4 w-full`} disabled={link.revoked} onClick={() => setLink({ ...link, revoked: true })}>{link.revoked ? 'Đã thu hồi liên kết' : 'Thu hồi liên kết'}</button>
              <p className="mt-3 text-xs text-muted">Liên kết mô phỏng, chưa lưu ở máy chủ. Mở <a className="font-bold underline" href={`/s/${SHARE.token}`}>/s/{SHARE.token}</a> để xem bản công khai mẫu.</p>
            </>
          ) : (
            <>
              <div className={ROW}><span>Điểm đi chính xác</span><b>Đã ẩn</b></div>
              <div className={ROW}><span>Ghi chú riêng</span><b>Đã ẩn</b></div>
              <label className={ROW}>Thời hạn
                <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-10 rounded-[10px] border border-line bg-surface px-2 font-bold">
                  {[1, 7, 30].map((d) => <option key={d} value={d}>{d} ngày</option>)}
                </select>
              </label>
              <div className={ROW}><span>Bản công khai</span><a className="font-bold text-brand-700 underline" href={`/s/${SHARE.token}`}>Xem trước</a></div>
              <div className={ROW}><span>Xuất bản in</span><button type="button" className="font-bold text-brand-700 underline" onClick={() => window.print()}>PDF</button></div>
              <p className="mt-2 text-xs text-muted">Điểm đi chính xác và ghi chú riêng luôn bị ẩn ở bản công khai, không thể bật.</p>
              <button type="button" className={`${BTN_CTA} mt-4 w-full`} onClick={() => { setLink({ expires: Date.now() + days * DAY, revoked: false }); setCopied(false); }}>Tạo liên kết</button>
            </>
          )}
        </section>
        <div className="space-y-4">
          <SideImage illustration="lanterns" title={`${trip.title} · ${trip.days.length} ngày`} />
          <div className="rounded-[20px] bg-brand-50 p-4 text-sm"><p className="font-bold">Xem trước khi gửi</p><p className="text-muted">Đã ẩn ghi chú và địa chỉ riêng.</p></div>
          <PublicPreview trip={trip} />
        </div>
      </div>
    </PageShell>
  );
}
