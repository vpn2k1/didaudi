'use client';

import { StatusCard } from '@/components/StatusCard';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <StatusCard
      icon="⚠️"
      title="Có lỗi khi tải dữ liệu"
      role="alert"
      actions={
        <button type="button" onClick={reset} className="inline-flex h-[54px] items-center justify-center rounded-[14px] bg-brand-600 px-8 font-bold text-white hover:bg-brand-700">
          Thử lại
        </button>
      }
    >
      <p>Máy chủ dữ liệu đang không phản hồi. Vui lòng thử lại sau ít phút.</p>
      <p className="mt-2 text-xs">Nếu vẫn lỗi, kiểm tra kết nối mạng hoặc quay lại sau.</p>
    </StatusCard>
  );
}
