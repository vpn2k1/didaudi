import Link from 'next/link';
import { StatusCard } from '@/components/StatusCard';

export default function NotFound() {
  return (
    <StatusCard
      icon="🧭"
      title="Không tìm thấy trang"
      actions={
        <>
          <Link href="/" className="inline-flex h-[54px] items-center justify-center rounded-[14px] bg-brand-600 px-6 font-bold text-white hover:bg-brand-700">
            Về trang khám phá
          </Link>
          <Link href="/tinh-thanh" className="inline-flex h-[54px] items-center justify-center rounded-[14px] border border-line bg-surface px-6 font-bold hover:border-brand-500">
            Chọn tỉnh/thành
          </Link>
        </>
      }
    >
      Địa điểm hoặc tỉnh/thành này không tồn tại, hoặc chưa được công bố.
    </StatusCard>
  );
}
