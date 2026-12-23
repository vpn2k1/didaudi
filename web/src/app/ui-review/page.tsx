import Link from 'next/link';

// Trang soát giao diện (mock). Mỗi dòng: route ↔ frame .pen. Xoá khi nối API thật.
const ROWS: [string, string, string][] = [
  ['/chuyen-di', '09, 09b, 09c, S1, S2, E1, E3, S4', 'Danh sách chuyến đi + trạng thái (?state=)'],
  ['/chuyen-di/moi', '02, 02a, 02b, 03b, E2, E4', 'Form tạo chuyến'],
  ['/chuyen-di/cao-bang-3n', '05, 05a, S3', 'Lịch trình'],
  ['/chuyen-di/cao-bang-3n/ban-do', '06', 'Bản đồ hành trình'],
  ['/chuyen-di/cao-bang-3n/them-diem', '07, 07a, 07b', 'Thêm / đổi điểm dừng'],
  ['/chuyen-di/cao-bang-3n/chi-phi', '08, 08a, 08b', 'Chi phí'],
  ['/chuyen-di/cao-bang-3n/hom-nay', '10, 10a', 'Hôm nay đi đâu'],
  ['/chuyen-di/cao-bang-3n/chia-se', '11, 11b', 'Chia sẻ'],
  ['/s/demo', '11a', 'Bản xem trước'],
  ['/s/het-han', '11c', 'Liên kết hết hạn'],
  ['/da-luu', '09a, S2', 'Địa điểm đã lưu'],
  ['/dia-diem/pho-thin/gop-y', 'S5', 'Góp ý địa điểm'],
];

export const metadata = { title: 'Soát giao diện (mock)', robots: { index: false } };

export default function UiReview() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="text-2xl font-bold text-ink">Soát giao diện — dữ liệu mock</h1>
      <p className="mt-2 text-muted">Đối chiếu với file .pen. Thêm <code>?state=offline|error|loading|empty|conflict</code> để xem trạng thái khác.</p>
      <ul className="mt-6 divide-y divide-line rounded-[20px] border border-line bg-white">
        {ROWS.map(([href, frames, note]) => (
          <li key={href} className="flex items-center justify-between gap-3 p-4">
            <div><Link href={href} className="font-bold text-brand-700">{href}</Link><p className="text-sm text-muted">{note}</p></div>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{frames}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
