'use client';
import { useState } from 'react';
import { Notice } from '../ui';
import { BTN_CTA, CARD, INPUT, SideImage } from './common';

const KINDS = ['Giá vé', 'Giờ mở cửa', 'Địa chỉ', 'Đã đóng cửa', 'Khác'];

/** Chỉ là form mock: không gửi dữ liệu đi đâu. */
export function FeedbackForm({ placeName, illustration }: { placeName: string; illustration: Parameters<typeof SideImage>[0]['illustration'] }) {
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  if (sent) return <Notice>Đã ghi nhận góp ý (mô phỏng, chưa gửi đi đâu). Cảm ơn bạn. Dữ liệu theo mùa, hãy kiểm tra lại trước khi đi.</Notice>;
  return (
    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[3fr_2fr]">
    <form
      className={`${CARD} grid gap-4`}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (!String(f.get('content') ?? '').trim()) return setErr('Vui lòng nhập nội dung góp ý.');
        setSent(true);
      }}
    >
      <p><span className="text-sm text-muted">Địa điểm</span><br /><b>{placeName}</b></p>
      <label className="text-sm font-semibold text-muted">Nội dung
        <select name="kind" className={`${INPUT} mt-1`}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
      </label>
      <label className="text-sm font-semibold text-muted">Chi tiết cần sửa
        <textarea name="content" rows={4} aria-invalid={!!err} aria-describedby="e" className={`${INPUT} mt-1 h-auto py-3`} onChange={() => setErr('')} />
      </label>
      <label className="text-sm font-semibold text-muted">Bằng chứng: thêm nguồn (đường dẫn, không bắt buộc)
        <input name="source" type="url" placeholder="https://" className={`${INPUT} mt-1`} />
      </label>
      <p id="e" role="alert" className="text-sm font-semibold text-danger">{err}</p>
      <button type="submit" className={BTN_CTA}>Gửi góp ý</button>
    </form>
    <div className="space-y-4">
      <SideImage illustration={illustration} title={placeName} />
      <div className="rounded-[20px] bg-brand-50 p-4 text-sm"><p className="font-bold">{placeName} · Dữ liệu theo mùa</p><p className="text-muted">Kiểm tra lại trước khi đi.</p></div>
    </div>
    </div>
  );
}
