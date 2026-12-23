import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicPreview } from '@/components/trip-b/PublicPreview';
import { PageShell, Rows, SideImage } from '@/components/trip-b/common';
import { BTN_CTA } from '@/components/trip-b/shared';
import { Icon } from '@/components/Icon';
import { StatusCard } from '@/components/StatusCard';
import { SHARE, SHARE_EXPIRED, TRIP_CAO_BANG } from '@/mocks/data';

export const metadata: Metadata = { title: 'Bản chia sẻ chuyến đi', robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (token === SHARE_EXPIRED.token)
    return (
      <StatusCard icon={<Icon name="clock" className="size-10" />} title="Liên kết hết hạn" actions={<Link href="/" className={`${BTN_CTA} w-full`}>Về khám phá</Link>}>
        <Rows rows={[['Nội dung', 'Đã ngừng chia sẻ'], ['Xin liên kết mới', 'Liên hệ chủ lịch']]} />
      </StatusCard>
    );
  if (token !== SHARE.token) notFound();
  const t = TRIP_CAO_BANG;
  return (
    <PageShell wide back={{ href: '/', label: 'ĐiĐâuĐi' }} crumb="Bản xem trước" title={`${t.title} ${t.days.length} ngày`}>
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[3fr_2fr]">
        <div>
          <p className="mb-3 text-lg font-bold">Chỉ đọc</p>
          <PublicPreview trip={t} />
          <p className="mt-3 text-sm text-muted">Đã ẩn ghi chú và địa chỉ riêng. Dữ liệu minh họa, chưa xác minh.</p>
          <Link href="/chuyen-di/moi" className={`${BTN_CTA} mt-4 w-full`}>Lưu bản sao</Link>
        </div>
        <div className="space-y-4">
          <SideImage illustration="lanterns" title={`${t.title} · ${t.days.length} ngày`} />
          <div className="rounded-[20px] bg-brand-50 p-4 text-sm"><p className="font-bold">Xem trước khi gửi</p><p className="text-muted">Đã ẩn ghi chú và địa chỉ riêng.</p></div>
        </div>
      </div>
    </PageShell>
  );
}
