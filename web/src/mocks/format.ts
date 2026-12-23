export const vnd = (n: number) => `${n.toLocaleString('vi-VN')} đ`;
export const vndRange = (lo: number | null, hi: number | null) => (lo == null || hi == null ? 'Chưa có giá' : lo === hi ? vnd(lo) : `${vnd(lo)} – ${vnd(hi)}`);
export const hm = (min: number) => `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;
export const addMin = (t: string, m: number) => {
  const [h, mm] = t.split(':').map(Number);
  const x = (h! * 60 + mm! + m) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};
