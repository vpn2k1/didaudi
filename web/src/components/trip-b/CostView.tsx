'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { vnd } from '@/mocks/format';
import { updateTrip, useTrip } from '@/mocks/store';
import type { CostItem } from '@/mocks/types';
import { BTN_CTA, BTN_GHOST, CARD, Dialog, NotFoundTrip, PageShell, useStateParam } from './common';

const num = (v: string) => Math.max(0, Math.round(Number(v) || 0));

export function CostView() {
  const { id } = useParams<{ id: string }>();
  const trip = useTrip(id);
  const forceMissing = useStateParam() === 'missing';
  const [edit, setEdit] = useState<CostItem | null>(null);
  if (!trip) return <NotFoundTrip />;

  // ?state=missing mô phỏng thiếu giá xe (08b) mà không sửa dữ liệu gốc
  const costs = trip.costs.map((c) => (forceMissing && c.kind === 'transport' ? { ...c, lowVnd: null, highVnd: null } : c));
  const missing = costs.filter((c) => c.lowVnd == null || c.highVnd == null);
  const known = costs.reduce((s, c) => s + (c.lowVnd ?? 0), 0);
  const cap = trip.budgetPerPersonVnd * trip.people;
  const partial = missing.length > 0;

  const row = 'flex items-center justify-between gap-3 border-b border-line py-3 text-sm last:border-0';
  const max = Math.max(1, ...costs.map((c) => c.lowVnd ?? 0));

  return (
    <PageShell wide back={{ href: `/chuyen-di/${trip.id}`, label: 'Lịch trình' }} crumb={partial ? 'Tạm tính' : 'Dự toán'} title={partial ? 'Còn thiếu giá xe' : 'Chi phí chuyến đi'}>
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[3fr_2fr]">
        <div className={CARD}>
          <section aria-label="Tổng chi phí" className="mb-3 rounded-[20px] bg-brand-600 p-5 text-white">
            <p className="text-xs font-bold tracking-widest opacity-90">{partial ? 'TẠM TÍNH' : 'TỔNG CHI PHÍ NHÓM'}</p>
            <p className="text-3xl font-extrabold">{vnd(known)}</p>
            {costs.length === 0 && <p className="mt-1 text-sm opacity-90">Chưa có khoản chi nào.</p>}
          </section>

          {partial ? (
            <>
              <dl>
                {([['Đã xác định', vnd(known), ''], ['Di chuyển', 'Chưa có giá', ''], ['Trần ngân sách', vnd(cap), ''], ['Kết luận', 'Chưa đủ dữ liệu', 'text-warn']] as const).map(([k, v, c]) => (
                  <div key={k} className={row}><dt>{k}</dt><dd className={`font-bold ${c}`}>{v}</dd></div>
                ))}
              </dl>
              <p className="mt-2 text-xs text-muted">Số trên chỉ gồm khoản đã xác định, chưa đủ để kết luận có vượt ngân sách.</p>
              <button type="button" className={`${BTN_CTA} mt-4 w-full`} onClick={() => setEdit(missing[0]!)}>Bổ sung giá xe</button>
            </>
          ) : (
            <>
              <ul>
                {costs.map((c) => (
                  <li key={c.id} className="border-b border-line py-3">
                    <div className="flex items-center gap-3 text-sm">
                      <div className="min-w-0 flex-1">
                        <p>{c.label}</p>
                        <p className="text-xs text-muted">{c.unit ?? (c.manual ? 'Nhập tay' : 'Ước tính, chưa xác minh')}</p>
                      </div>
                      <p className="font-bold">{vnd(c.lowVnd ?? 0)}</p>
                      <button type="button" onClick={() => setEdit(c)} className="h-10 rounded-full px-3 text-sm font-bold text-brand-700 hover:bg-brand-50" aria-label={`Sửa khoản ${c.label}`}>Sửa</button>
                    </div>
                    <div aria-hidden className="mt-2 h-2 rounded-full bg-brand-50"><div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.round(((c.lowVnd ?? 0) / max) * 100)}%` }} /></div>
                  </li>
                ))}
                <li className={row}><span>Bình quân</span><b>{vnd(Math.round(known / trip.people))}</b></li>
              </ul>
              <button type="button" className={`${BTN_CTA} mt-4 w-full`} onClick={() => document.getElementById('bg')?.focus()}>Sửa dự toán</button>
            </>
          )}
        </div>

        <div className="space-y-4">
          <section className={CARD} aria-labelledby="bg-h">
            <h2 id="bg-h" className="mb-2 text-lg font-bold">Ngân sách {trip.people} người</h2>
            <label className={row}>Trần mỗi người
              <span className="flex items-center gap-1">
                <input id="bg" inputMode="numeric" aria-label="Trần mỗi người (đ)" className="h-10 w-32 rounded-[10px] border border-line px-2 text-right font-bold" value={trip.budgetPerPersonVnd.toLocaleString('vi-VN')} onChange={(e) => updateTrip(trip.id, (t) => ({ ...t, budgetPerPersonVnd: num(e.target.value.replace(/\D/g, '')) }))} /> <b>đ</b>
              </span>
            </label>
            {([['Số phòng', 'rooms', 'phòng'], ['Số đêm', 'nights', 'đêm']] as const).map(([label, key, unit]) => (
              <label key={key} className={row}>{label}
                <span className="flex items-center gap-1">
                  <input inputMode="numeric" aria-label={label} className="h-10 w-16 rounded-[10px] border border-line px-2 text-right font-bold" value={trip[key]} onChange={(e) => updateTrip(trip.id, (t) => ({ ...t, [key]: num(e.target.value) }))} /> <b>{unit}</b>
                </span>
              </label>
            ))}
          </section>
          <div className="rounded-[20px] bg-brand-50 p-4 text-sm"><p className="font-bold">Dự toán theo nhóm</p><p className="text-muted">Giá nhập tay sẽ được giữ. Giá là ước tính mẫu, chưa xác minh.</p></div>
        </div>
      </div>

      {edit && <EditCost key={edit.id} item={edit} tripId={trip.id} rooms={trip.rooms} nights={trip.nights} onClose={() => setEdit(null)} />}
    </PageShell>
  );
}

function Stepper({ label, value, set }: { label: string; value: number; set: (n: number) => void }) {
  const b = 'size-10 rounded-full text-lg font-bold text-brand-700 hover:bg-brand-50';
  return (
    <div className="rounded-[14px] border border-line bg-brand-50/40 px-4 py-3"><p className="text-xs font-semibold text-muted">{label}</p>
      <div className="flex items-center justify-between"><button type="button" aria-label={`Giảm ${label.toLowerCase()}`} className={b} onClick={() => set(Math.max(1, value - 1))}>−</button><b className="text-lg">{value}</b><button type="button" aria-label={`Tăng ${label.toLowerCase()}`} className={b} onClick={() => set(value + 1)}>+</button></div>
    </div>
  );
}

function EditCost({ item, tripId, rooms: r0, nights: n0, onClose }: { item: CostItem; tripId: string; rooms: number; nights: number; onClose: () => void }) {
  const stay = item.kind === 'stay';
  const [rooms, setRooms] = useState(r0);
  const [nights, setNights] = useState(n0);
  const [unit, setUnit] = useState(String(stay ? Math.round((item.lowVnd ?? 0) / Math.max(1, r0 * n0)) : item.lowVnd ?? ''));
  const digits = (v: string) => num(v.replace(/\D/g, ''));
  const total = stay ? digits(unit) * rooms * nights : digits(unit);
  const save = () => {
    const unitLabel = stay ? `${vnd(digits(unit))} × ${rooms} phòng × ${nights} đêm` : undefined;
    updateTrip(tripId, (t) => ({ ...t, ...(stay ? { rooms, nights } : {}), costs: t.costs.map((c) => (c.id === item.id ? { ...c, lowVnd: total, highVnd: total, manual: true, unit: unitLabel ?? c.unit } : c)) }));
    onClose();
  };
  const box = 'rounded-[14px] border border-line bg-brand-50/40 px-4 py-3 text-xs font-semibold text-muted';
  return (
    <Dialog title="Sửa khoản chi" onClose={onClose}>
      <div className="grid gap-3">
        <div className={box}>Khoản chi<p className="text-base font-bold text-ink">{item.label}</p></div>
        <label className={box}>{stay ? 'Đơn giá mỗi phòng' : 'Thành tiền'}
          <input autoFocus inputMode="numeric" className="block w-full bg-transparent text-base font-bold text-ink outline-none" value={digits(unit) ? digits(unit).toLocaleString('vi-VN') + ' đ' : ''} onChange={(e) => setUnit(e.target.value)} />
        </label>
        {stay && (
          <div className="grid grid-cols-2 gap-3">
            <Stepper label="Số phòng" value={rooms} set={setRooms} />
            <Stepper label="Số đêm" value={nights} set={setNights} />
          </div>
        )}
        {stay && <div className={box}>Thành tiền<p className="text-base font-bold text-ink">{vnd(total)}</p></div>}
        <p className="text-xs text-muted">Giá nhập tay được giữ khi lịch tính lại.</p>
        <button type="button" className={BTN_CTA} onClick={save}>Lưu giá cá nhân</button>
        <button type="button" className={BTN_GHOST} onClick={onClose}>Hủy</button>
      </div>
    </Dialog>
  );
}
