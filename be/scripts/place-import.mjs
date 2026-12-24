// Phần dùng chung của các script nhập địa điểm: đọc/ghi be/data, ranh giới tỉnh, lọc tên, đoán thẻ, bỏ trùng.
import { readFile, rename, writeFile } from 'node:fs/promises';

export const dataUrl = (name) => new URL(`../data/${name}`, import.meta.url);
export const readData = async (name) => JSON.parse(await readFile(dataUrl(name), 'utf8'));
export async function writeJson(path, value) {
  const target = path instanceof URL ? path : new URL(`file://${path}`);
  const tmp = new URL(`${target.href}.tmp`);
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`);
  await rename(tmp, target);
}
export const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** boundaries: [{ slug, bbox, polygons }] do import-open-data.mjs lưu ở <cache>/boundaries.json */
export const provinceFor = (boundaries, lon, lat) =>
  boundaries.find(
    ({ bbox, polygons }) =>
      !(bbox && (lon < bbox[0] || lat < bbox[1] || lon > bbox[2] || lat > bbox[3])) && polygons.some(([outer, ...holes]) => inRing(lon, lat, outer) && !holes.some((h) => inRing(lon, lat, h))),
  )?.slug;

export const TAG_BY_NAME = [
  [/\bphở/iu, 'pho'], [/bún chả/iu, 'bun-cha'], [/bún đậu/iu, 'bun-dau'], [/\bbún/iu, 'bun'], [/miến/iu, 'mien'], [/chả cá/iu, 'cha-ca'], [/bánh mì|banh mi/iu, 'banh-mi'],
  [/bánh cuốn/iu, 'banh-cuon'], [/bánh xèo/iu, 'banh-xeo'], [/m[iìyỳ] quảng/iu, 'mi-quang'], [/(^|\s)xôi/iu, 'xoi'], [/(^|\s)chè(\s|$)/iu, 'che'], [/(^|\s)kem(\s|$)|ice cream|gelato/iu, 'kem'],
  [/bia hơi|beer|(^|\s)bia(\s|$)/iu, 'bia'], [/hải sản|seafood/iu, 'hai-san'], [/lẩu|nướng|bbq|hotpot/iu, 'lau-nuong'], [/(^|\s)chay(\s|$)|vegan|vegetarian/iu, 'mon-chay'],
];
export const SIGHT_TAG = [
  [/^(chùa|đền|miếu|đình|nhà thờ|thánh thất|tịnh xá|thiền viện|giáo xứ|phủ)\s/iu, 'tam-linh'], [/^bảo tàng|museum/iu, 'bao-tang'], [/^(hồ|đầm)\s/iu, 'ho'], [/^(bãi|biển|vịnh|đảo|hòn|mũi)\s|beach/iu, 'bien'],
  [/^(núi|đèo|đỉnh)\s/iu, 'nui'], [/^(hang|động)\s|cave/iu, 'hang-dong'], [/^(thác|suối|vườn quốc gia|khu bảo tồn|rừng)\s|waterfall/iu, 'thien-nhien'], [/^chợ\s|market/iu, 'cho'], [/^(làng|bản)\s/iu, 'van-hoa'],
  [/^công viên|park$/iu, 'cong-vien'], [/di tích|thành cổ|lăng|tháp|địa đạo|tượng đài|khu lưu niệm|nhà tù/iu, 'lich-su'],
];
// Tên chung chung ("Nhà nghỉ", "Quán cơm") không giúp người dùng tìm được đúng chỗ
export const GENERIC = new Set('nha nghi|khach san|nha hang|quan an|quan com|com|pho|bun|cafe|ca phe|coffee|quan cafe|quan nuoc|restaurant|hotel|guest house|homestay|hostel|motel|resort|bar|com binh dan|com pho|bun pho|an sang|nha khach|cho|chua|den|mieu|dinh|nha tho|tuong dai|dai tuong niem|dai liet si|tuong dai liet si|nghia trang liet si|nghia trang|viewpoint|view point|view|beach|bai bien|cave|waterfall|thac|market|statue|temple|pagoda|museum|bao tang|food|street food|com nha|tra sua|quan nhau|quan oc|lau|banh mi|hai san|com ga|bun cha|bun bo|bun bo hue|pho bo|cong|cong chao|bia hoi|tra da|cong chinh|cua hau|cau treo|bai lua trai|indoor market|camping|bungalow|villa|apartment'.split('|'));
export function usableName(name) {
  if (name.length < 3 || name.length > 80 || !/\p{Script=Latin}{2}/u.test(name)) return false;
  if (/[\p{Script=Han}\p{Script=Cyrillic}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Khmer}]/u.test(name)) return false;
  if (/đóng cửa|closed|blocked|sex|massage|\btest\b|công ty|cty|tổ chức sự kiện|tiệc cưới|phòng trọ|liệt s[iĩỹ]|tổ quốc ghi công|nhà bia|nhà riêng|nhà của tôi|siêu thị|department store|clothing|sales office|vòng xoay|ngã tư|ngã rẽ|bến xe|\.com|\.vn|nhà trọ|quán net|tiệm ảnh|văn phòng|\p{Extended_Pictographic}/iu.test(name)) return false;
  return !GENERIC.has(norm(name));
}
export const clean = (s) => s.replace(/\s+/g, ' ').trim();
export const VI = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/iu;

export const FUN_NAME = /rạp|cine|cgv|lotte|galaxy|nhà hát|theat|water|nước|park|công viên|world|land|vinwonders|zoo|safari|thảo cầm viên|aquarium|thủy cung|bowling|sân khấu|show|puppet|múa rối|khu du lịch|khu vui chơi|cáp treo/iu;
export const SIGHT_NAME = /^(chùa|đền|miếu|đình|nhà thờ|thánh thất|tu viện|thiền viện|tòa thánh|bảo tàng|hồ|đầm|bãi|biển|vịnh|đảo|hòn|mũi|cù lao|núi|đèo|đỉnh|đồi|hang|động|thác|suối|vườn|khu|rừng|chợ|làng|bản|công viên|di tích|thành|lăng|tháp|địa đạo|tượng|cột cờ|cổng|cửa|cầu|nhà cổ|nhà tù|dinh|phủ|hội quán|quảng trường|phố|đồng|đập|ghềnh|gành|cánh đồng|ruộng|sân chim|địa điểm \S+|mộ|đàn)\s\S{2}|(museum|falls|waterfall|cave|beach|village|garden|market|temple|pagoda|church|cathedral|lighthouse|park|lake|island|mountain|pass|tower|bridge|citadel|palace)$/iu;
export const km = (a, b) => {
  const r = Math.PI / 180;
  const x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};
export const PREFIX = /^(khach san|nha nghi|nha hang|quan|cafe|ca phe|hotel|restaurant|homestay|khu du lich|danh thang|quan the danh thang|chua|den|bao tang|nui|ho|thac|hang|dong) /;
export const core = (name) => {
  const n = norm(name.replace(/\(.*?\)/g, ''));
  return n.replace(PREFIX, '') || n;
};
const SIGHT = /sight|fun/;
/** Cùng tên lõi: trùng trong 400 m (quán) hoặc 3 km (điểm tham quan lớn, tọa độ hai nguồn có thể lệch). */
export const sameSpot = (k, p) => {
  if (Math.abs(k.lat - p.lat) > 0.03 || Math.abs(k.lon - p.lon) > 0.03) return false;
  const c = core(p.name);
  const same = k.core === c || (Math.min(k.core.length, c.length) >= 6 && (` ${k.core} `.includes(` ${c} `) || ` ${c} `.includes(` ${k.core} `)));
  return same && km(k, p) < (SIGHT.test(p.category) && SIGHT.test(k.category) ? 3 : 0.4);
};
export const spotOf = (p) => ({ name: p.name, core: core(p.name), lat: p.lat ?? p.latitude, lon: p.lon ?? p.longitude, category: p.category });

/** Gán id/slug không đụng bản ghi cũ. */
export function assignIds(selected, places) {
  const ids = new Set(places.flatMap((p) => [p.id, p.slug]));
  for (const p of selected) {
    const base = norm(p.name).replaceAll(' ', '-').slice(0, 60).replace(/-+$/, '');
    p.id = [base, `${base}-${p.provinceSlug}`.slice(0, 80), `${base}-${p.key.replace('/', '-').toLowerCase()}`.slice(0, 80)].find((id) => id.length >= 2 && !ids.has(id));
    ids.add(p.id);
  }
}
