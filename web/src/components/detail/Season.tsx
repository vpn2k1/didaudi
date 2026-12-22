import { formatDate } from '@/lib/format';
import { Icon } from '@/components/Icon';

export function SeasonCallout() {
  return (
    <a href="#theo-mua" className="flex items-start gap-3 rounded-3xl bg-brand-50 p-5 ring-1 ring-brand-100 transition hover:bg-brand-100">
      <Icon name="clock" className="mt-0.5 size-5 shrink-0 text-brand-600" />
      <span>
        <span className="block font-semibold text-brand-700">Thông tin theo mùa</span>
        <span className="mt-0.5 block text-sm text-muted">Mùa đẹp, thời tiết và lưu ý theo thời điểm đi. Xem chi tiết bên dưới.</span>
      </span>
    </a>
  );
}

const ROWS = ['Mùa đẹp nhất', 'Thời tiết điển hình', 'Giờ đông khách', 'Lưu ý theo mùa'];

export function SeasonInfo({ updatedAt }: { updatedAt?: string | null }) {
  return (
    <section id="theo-mua" className="mx-auto mt-8 max-w-7xl scroll-mt-20 px-4">
      <div className="rounded-3xl bg-surface p-5 shadow-xl shadow-ink/5 ring-1 ring-line md:p-7">
        <h2 className="text-xl font-bold tracking-tight">Thông tin theo mùa</h2>
        <dl className="mt-4 divide-y divide-line text-sm">
          {ROWS.map((label) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="text-muted">{label}</dt>
              <dd className="font-semibold">Chưa có ghi nhận</dd>
            </div>
          ))}
        </dl>
        {updatedAt && <p className="mt-3 text-xs text-muted">Ngày rà soát: {formatDate(updatedAt)}</p>}
      </div>
    </section>
  );
}
