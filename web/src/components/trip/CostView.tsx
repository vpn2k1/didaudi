'use client';

import { useState } from 'react';
import { costSummary, money, newId, type Cost } from '@/lib/trip';
import { updateTrip } from '@/lib/tripStore';
import { Icon } from '../Icon';
import type { TripProps } from './TripScreen';
import { btnGhost, btnPrimary, btnText, inputCls } from './ui';

/** L4: mỗi người góp bao nhiêu. Chỉ nhận giá người dùng nhập; khoản chưa có giá không tính là 0đ. */
export function CostView({ trip, places }: TripProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const { total, perPerson, missing } = costSummary(trip);
  const save = (costs: Cost[]) => updateTrip(trip.id, (t) => ({ ...t, costs }));
  const names = trip.stops.flatMap((s) => (s.kind === 'place' && places[s.slug] ? [['food', 'cafe'].includes(places[s.slug]!.category) ? places[s.slug]!.name : `Vé ${places[s.slug]!.name}`] : []));
  const suggestions = [...names, ...trip.stops.flatMap((s) => (s.kind === 'free' ? [s.label.split(',')[0]!] : [])), ...(trip.vehicle === 'walk' ? [] : ['Xăng xe'])].filter((l) => !trip.costs.some((c) => c.label === l));
  const add = (label: string) => {
    const cost: Cost = { id: newId(), label, vnd: null, per: label === 'Xăng xe' ? 'group' : 'person' };
    save([...trip.costs, cost]);
    setEditing(cost.id);
  };

  return (
    <div className="pt-5 lg:py-6">
      <p className="text-muted">Mỗi người góp</p>
      <p className="text-5xl font-extrabold tabular-nums tracking-tight">{trip.costs.length > missing ? money(perPerson) : 'Chưa có giá'}</p>
      {trip.costs.length > missing && <p className="mt-1 text-muted">Cả nhóm {money(total)}, chia cho {trip.people} người</p>}
      {missing > 0 && (
        <p className="mt-1 flex items-center gap-2 font-semibold text-gold-700">
          <Icon name="warn" className="size-5" /> Chưa gồm {missing} khoản chưa có giá
        </p>
      )}

      <ul className="mt-4 divide-y divide-line border-b border-line">
        {trip.costs.map((c) =>
          editing === c.id ? (
            <li key={c.id} className="py-4">
              <CostForm cost={c} onSave={(next) => { save(trip.costs.map((x) => (x.id === c.id ? next : x))); setEditing(null); }} onRemove={() => { save(trip.costs.filter((x) => x.id !== c.id)); setEditing(null); }} />
            </li>
          ) : (
            <li key={c.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-[17px] font-bold">{c.label}</p>
                <p className="text-muted">{c.per === 'group' ? 'Cả nhóm' : c.vnd == null ? `${trip.people} người` : `${trip.people} người × ${money(c.vnd)}`}</p>
              </div>
              {c.vnd == null ? (
                <button type="button" onClick={() => setEditing(c.id)} aria-label={`Nhập giá ${c.label}`} className={`${btnGhost} shrink-0 whitespace-nowrap`}>Nhập giá</button>
              ) : (
                <button type="button" onClick={() => setEditing(c.id)} aria-label={`Sửa ${c.label}, ${money(c.vnd * (c.per === 'person' ? trip.people : 1))}`} className="min-h-11 text-[17px] font-bold tabular-nums hover:text-brand-600">
                  {money(c.vnd * (c.per === 'person' ? trip.people : 1))}
                </button>
              )}
            </li>
          ),
        )}
      </ul>
      <button type="button" onClick={() => add('Khoản mới')} className={`${btnText} mt-3`}><Icon name="plus" className="size-5" /> Thêm khoản</button>
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {suggestions.map((l) => (
            <button key={l} type="button" onClick={() => add(l)} className="min-h-11 rounded-xl bg-brand-50 px-3 font-semibold text-brand-600 hover:bg-brand-100">+ {l}</button>
          ))}
        </div>
      )}
      <p className="mt-6 flex gap-2 text-sm text-muted">
        <Icon name="info" className="mt-0.5 size-5 shrink-0" /> Tất cả là giá bạn tự nhập. Giá có nguồn, nếu có, nằm ở trang của từng địa điểm.
      </p>
    </div>
  );
}

function CostForm({ cost, onSave, onRemove }: { cost: Cost; onSave: (c: Cost) => void; onRemove: () => void }) {
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const vnd = String(f.get('vnd')).trim();
        onSave({ ...cost, label: String(f.get('label')).trim() || cost.label, vnd: vnd === '' ? null : Number(vnd), per: f.get('per') === 'group' ? 'group' : 'person' });
      }}
    >
      <label className="block text-sm text-muted">
        Tên khoản
        <input name="label" required maxLength={60} defaultValue={cost.label} className={`${inputCls} mt-1`} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm text-muted">
          Số tiền (đồng)
          <input name="vnd" type="number" inputMode="numeric" min={0} max={1_000_000_000} step={1} autoFocus defaultValue={cost.vnd ?? ''} placeholder="Chưa rõ thì để trống" className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm text-muted">
          Tính cho
          <select name="per" defaultValue={cost.per} className={`${inputCls} mt-1`}>
            <option value="person">Mỗi người</option>
            <option value="group">Cả nhóm</option>
          </select>
        </label>
      </div>
      <div className="flex gap-3">
        <button type="submit" className={btnPrimary}>Lưu</button>
        <button type="button" onClick={onRemove} className="min-h-11 px-3 font-semibold text-late">Xóa khoản</button>
      </div>
    </form>
  );
}
