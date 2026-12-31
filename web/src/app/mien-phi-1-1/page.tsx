import type { Metadata } from 'next';
import { FreeDayView } from '@/components/trip/FreeDayView';
import { Notice } from '@/components/ui';
import { FREE_DAY_PATH, FREE_ROUTES, freeDayEnded } from '@/lib/freeDay';
import { memo } from '@/lib/memo';
import { api } from '@/lib/server';
import { toTripPlace } from '@/lib/trip';

const title = '17 điểm miễn phí ở Hà Nội ngày 1/1/2027';
const description = 'Danh sách 17 di tích, bảo tàng ở Hà Nội miễn phí vé vào cổng ngày 1/1/2027 và 5 lộ trình đi trong ngày.';
export const metadata: Metadata = { title, description, alternates: { canonical: FREE_DAY_PATH }, openGraph: { title, description, url: FREE_DAY_PATH } };
export const dynamic = 'force-dynamic';

// Mỗi lượt xem cần 17 điểm mà API giới hạn 120 lượt/phút: nhớ 5 phút. Chỉ giữ dữ liệu nội bộ, không giữ dữ liệu Google.
const loadPlace = memo((slug) => api().place(slug).then((r) => ({ value: toTripPlace(r.place), keep: r.provider.id === 'local' })).catch(() => null), 5 * 60_000);

const SOURCES = [
  ['Danh sách và phạm vi miễn vé (Bnews)', 'https://bnews.vn/tet-duong-lich-2027-17-diem-tham-quan-mien-phi-tai-ha-noi-ngay-1-1/469223.html'],
  ['Danh sách 17 điểm (VnExpress)', 'https://vnexpress.net/17-diem-du-lich-tai-ha-noi-mien-phi-ve-vao-cua-dip-tet-duong-2027-5161567.html'],
  ['Miễn vé xe buýt, metro (Tuổi Trẻ)', 'https://tuoitre.vn/ha-noi-mien-ve-xe-buyt-metro-trong-23-ngay-nam-2027-gom-nhung-ngay-nao-100261226101240304.htm'],
  ['Giờ mở cửa Hoàng thành Thăng Long', 'https://hoangthanhthanglong.vn/'],
  ['Giờ mở cửa Văn Miếu, Hỏa Lò (Bnews)', 'https://bnews.vn/ngay-1-1-2027-di-dau-choi-o-ha-noi-goi-y-lich-trinh-mot-ngay-tiet-kiem/469416.html'],
] as const;

export default async function FreeDayPage() {
  const ended = freeDayEnded();
  // Thiếu địa điểm nào thì trang vẫn hiện tên và địa chỉ của điểm đó
  const places = await Promise.all(FREE_ROUTES.flatMap((r) => r.stops).map((s) => loadPlace(s.slug)));

  return (
    <div className="mx-auto max-w-5xl px-4 pb-10 pt-6 md:pt-8">
      <h1 className="text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">{title}</h1>
      <p className="mt-3 max-w-3xl text-lg text-muted">Một ngày không đi hết 17 điểm, nên chúng mình chia thành 5 lộ trình từ Hồ Hoàn Kiếm. Chọn một lộ trình, rồi sửa giờ và điểm dừng theo ý bạn.</p>
      <div className="mt-5 space-y-3">
        {ended && <Notice tone="warn">Đợt miễn vé ngày 1/1/2027 đã kết thúc. Hãy xem giá vé hiện tại trước khi đi.</Notice>}
        <Notice>
          <ul className="list-disc space-y-1 pl-4">
            <li>Chỉ miễn vé vào cổng, trong ngày 1/1. Vẫn trả tiền gửi xe, đò, cáp treo, xe điện và thuyết minh tự động.</li>
            <li>Xe buýt có trợ giá, metro Cát Linh – Hà Đông và Nhổn – Ga Hà Nội miễn vé từ 1 đến 3/1.</li>
            <li>Giờ thường ngày của Hoàng thành, Văn Miếu và Hỏa Lò là 8:00 – 17:00. Chưa có giờ riêng cho ngày 1/1, hãy hỏi nơi quản lý trước khi đi.</li>
            <li>Quanh Hồ Gươm có thể cấm xe dịp lễ. Hãy xem thông báo của Công an Hà Nội.</li>
          </ul>
        </Notice>
      </div>

      <FreeDayView places={places.filter((p) => p !== null)} ended={ended} />

      <section className="mt-10 border-t border-line pt-5 text-sm text-muted">
        <h2 className="font-bold text-ink">Nguồn</h2>
        <ul className="mt-2 space-y-1">
          {SOURCES.map(([label, href]) => (
            <li key={href}><a href={href} target="_blank" rel="noreferrer" className="inline-block py-1 underline hover:text-brand-600">{label}</a></li>
          ))}
        </ul>
        <p className="mt-2">Kiểm tra ngày 31/12/2026. Giờ đi đường và thời gian ở mỗi điểm là ước tính.</p>
      </section>
    </div>
  );
}
