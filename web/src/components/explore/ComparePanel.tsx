import Link from 'next/link';
import { formatPriceLevel, formatPriceRange } from '@/lib/format';
import { formatDistance } from '@/lib/geo';
import type { Meta, PlaceSummary } from '@/lib/types';
import { Icon } from '../Icon';
import { PlaceImage } from '../PlaceImage';

/** So sánh 2 địa điểm (màn 03a): chỉ dùng dữ liệu có sẵn trong PlaceSummary. */
export function ComparePanel({ places, meta, onBack }: { places: PlaceSummary[]; meta: Pick<Meta, 'categories'>; onBack: () => void }) {
  const rows = (p: PlaceSummary): [string, string][] => [
    ['Loại hình', meta.categories.find((c) => c.id === p.category)?.label ?? '—'],
    ['Giá', formatPriceRange(p.priceMin, p.priceMax) ?? (p.priceLevel != null ? `${formatPriceLevel(p.priceLevel)} · ước tính` : 'Chưa có dữ liệu')],
    ['Khoảng cách', p.distanceKm != null ? formatDistance(p.distanceKm) : '—'],
    ['Dữ liệu', p.isDemo ? 'Minh họa' : 'Đủ để so sánh'],
  ];
  return (
    <section aria-labelledby="compare-heading" className="mt-6">
      <h2 id="compare-heading" className="text-4xl font-extrabold tracking-tight text-ink">So sánh điểm đến</h2>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {places.map((p) => (
          <article key={p.slug} className="rounded-3xl bg-surface p-4 ring-1 ring-line md:p-6">
            <div className="relative h-48 overflow-hidden rounded-2xl md:h-64">
              <PlaceImage place={p} credit="none" className="absolute inset-0" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-brand-900/90 via-transparent to-transparent" />
              <h3 className="absolute inset-x-5 bottom-4 text-2xl font-bold text-white">{p.name}</h3>
            </div>
            <dl className="mt-3">
              {rows(p).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 border-b border-line py-4 text-sm last:border-0">
                  <dt className="text-ink/80">{k}</dt>
                  <dd className="text-right font-bold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <Link href={`/dia-diem/${p.slug}`} className="mt-2 flex h-12 items-center justify-center gap-2 rounded-2xl bg-gold-400 text-sm font-bold text-ink hover:bg-gold-500">
              Chọn {p.name} <Icon name="chevron" className="size-4" />
            </Link>
          </article>
        ))}
      </div>
      <button type="button" onClick={onBack} className="mx-auto mt-5 block text-sm font-bold text-ink hover:underline">
        Về danh sách gợi ý
      </button>
    </section>
  );
}
