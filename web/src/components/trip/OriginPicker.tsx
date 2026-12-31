'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { clientApi } from '@/lib/api';
import type { Trip } from '@/lib/trip';
import type { LocationSuggestion } from '@/lib/types';
import { Icon } from '../Icon';
import { useUserLocation } from '../useUserLocation';

/** Chọn nơi đi: tìm địa điểm, khu vực, tỉnh; hoặc dùng GPS. */
export function OriginPicker({ value, onChange }: { value: Trip['origin']; onChange: (v: Trip['origin']) => void }) {
  const gps = useUserLocation();
  const asked = useRef(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  // Chỉ đổi nơi đi khi người dùng bấm lấy vị trí, không tự đổi vì còn vị trí cũ trong phiên
  useEffect(() => {
    if (asked.current && gps.status === 'active' && gps.loc) {
      asked.current = false;
      onChangeRef.current({ ...gps.loc, label: 'Vị trí của tôi', fromGps: true });
    }
  }, [gps.status, gps.loc]);
  return (
    <div className="space-y-3">
      <PlaceSearch value={value.fromGps ? null : value} onPick={(s) => onChange({ label: s.label, lat: s.lat, lng: s.lng })} />
      <GpsPanel gps={gps} active={!!value.fromGps} onLocate={() => { asked.current = true; gps.locate(); }} />
    </div>
  );
}

function GpsPanel({ gps, active, onLocate }: { gps: ReturnType<typeof useUserLocation>; active: boolean; onLocate: () => void }) {
  const msg: Record<string, string> = {
    denied: 'Bạn đã từ chối quyền vị trí – hãy nhập nơi đi ở ô trên.',
    unavailable: 'Không xác định được vị trí trên thiết bị này.',
    timeout: 'Lấy vị trí quá lâu, thử lại nhé.',
    insecure: 'Trình duyệt chỉ cho lấy vị trí trên HTTPS hoặc localhost.',
  };
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={onLocate}
        disabled={gps.status === 'locating'}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-surface font-semibold text-brand-700 ring-1 ring-brand-500 transition hover:bg-brand-50 disabled:opacity-60"
      >
        <Icon name="locate" className={`size-5 ${gps.status === 'locating' ? 'animate-spin' : ''}`} />
        {gps.status === 'locating' ? 'Đang xác định vị trí…' : active ? 'Lấy lại vị trí của tôi' : 'Dùng vị trí của tôi'}
      </button>
      {msg[gps.status] && (
        <p role="status" className="text-xs text-warn">
          {msg[gps.status]}
        </p>
      )}
      <p className="text-xs text-muted">Vị trí chính xác chỉ dùng trên máy bạn; máy chủ chỉ nhận vị trí làm tròn ~1 km.</p>
    </div>
  );
}

function PlaceSearch({ value, onPick }: { value: { label: string } | null; onPick: (s: LocationSuggestion) => void }) {
  const [q, setQ] = useState(value?.label ?? '');
  const [items, setItems] = useState<LocationSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const listId = useId();

  useEffect(() => {
    const term = q.trim();
    if (!term || term === value?.label) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      clientApi
        .suggest(term, ctrl.signal)
        .then((r) => {
          setItems(r.items);
          setActive(0);
          setOpen(true);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, value?.label]);

  const pick = (s: LocationSuggestion) => {
    setQ(s.label);
    setOpen(false);
    onPick(s);
  };

  return (
    <div className="relative">
      <label className="relative block">
        <span className="sr-only">Nhập nơi đi: địa điểm, khu vực hoặc tỉnh/thành</span>
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          role="combobox"
          aria-expanded={open && items.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && items[active] ? `${listId}-${active}` : undefined}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => items.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (!open || !items.length) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => (a + 1) % items.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => (a - 1 + items.length) % items.length);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              pick(items[active]!);
            } else if (e.key === 'Escape') setOpen(false);
          }}
          placeholder="VD: Hồ Tây, Phố cổ, Hội An, Văn Miếu…"
          className="h-12 w-full rounded-2xl bg-surface pl-10 pr-3 ring-1 ring-line focus:ring-2 focus:ring-brand-500"
        />
      </label>
      {loading && <p className="mt-1 text-xs text-muted">Đang tìm…</p>}
      {value && !open && (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-brand-700">
          <Icon name="pin" className="size-3.5" /> Xuất phát từ: {value.label}
        </p>
      )}
      {open && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-2xl bg-surface p-1 shadow-xl ring-1 ring-line">
          {items.length === 0 && <li className="px-3 py-2 text-sm text-muted">Không tìm thấy – thử tên khu vực hoặc tỉnh/thành.</li>}
          {items.map((s, i) => (
            <li
              key={`${s.type}-${s.label}-${i}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(s);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${i === active ? 'bg-brand-50' : ''}`}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-canvas text-brand-600">
                <Icon name={s.type === 'province' ? 'map' : s.type === 'area' ? 'pin' : 'sparkles'} className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{s.label}</span>
                <span className="block truncate text-xs text-muted">{s.sublabel}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
