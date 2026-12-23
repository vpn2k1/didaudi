export const BTN_PRIMARY = 'inline-flex h-12 items-center justify-center gap-2 rounded-[14px] bg-brand-600 px-5 font-bold text-white transition hover:bg-brand-700 disabled:opacity-50';
export const BTN_CTA = 'inline-flex h-[54px] items-center justify-center gap-2 rounded-[14px] bg-gold-400 px-6 font-bold text-brand-900 transition hover:bg-gold-300 disabled:opacity-50';
export const BTN_GHOST = 'inline-flex h-12 items-center justify-center gap-2 rounded-[14px] border border-line bg-surface px-5 font-bold text-brand-700 transition hover:bg-brand-50';
export const BTN_DANGER = 'inline-flex h-12 items-center justify-center gap-2 rounded-[14px] bg-danger px-5 font-bold text-white transition hover:opacity-90';
export const CARD = 'rounded-[20px] border border-line bg-surface p-5';
export const INPUT = 'h-12 w-full rounded-[14px] border border-line bg-surface px-4 text-ink';
export const fmtDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');
export const fmtDM = (iso: string) => fmtDate(iso).slice(0, 5);
/** Phụ đề + tên vùng theo frame (dữ liệu minh họa). */
export const SUB: Record<string, [string, string, string]> = {
  'ban-gioc': ['Thác nước · Khám phá mùa khô', 'Cao Bằng', '14h50 trên xe'],
  'ba-vi': ['Rừng thông · Chuyến ngắn ngày', 'Ba Vì', '3h20 trên xe'],
};
export const TRIP_SUB: Record<string, string> = { 'cao-bang-3n': 'ban-gioc', 'ba-vi-1n': 'ba-vi' };
