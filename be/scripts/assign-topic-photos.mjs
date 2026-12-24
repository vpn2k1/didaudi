// Gán ảnh MÓN ĂN minh họa (match "topic", giao diện ghi "Ảnh minh họa món") cho quán ăn, quán cà phê chưa có ảnh.
//   node be/scripts/assign-topic-photos.mjs --cache=<thư mục đã dùng cho import-open-data.mjs>           -> xem trước
//   node be/scripts/assign-topic-photos.mjs --cache=<thư mục> --apply                                    -> ghi photos.json
// Bộ ảnh đã duyệt tay nằm ở data/topic-photos.json. Quán không rõ món thì bỏ qua, giữ ảnh vẽ. Không gọi mạng.
import { readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const cache = process.argv.find((a) => a.startsWith('--cache='))?.slice(8);
if (!cache) throw new Error('Thiếu --cache=<thư mục có food.json, cafe.json>');
const dataUrl = (name) => new URL(`../data/${name}`, import.meta.url);
const readData = async (name) => JSON.parse(await readFile(dataUrl(name), 'utf8'));
const [places, photos, topics] = await Promise.all(['places.json', 'photos.json', 'topic-photos.json'].map(readData));
const osm = new Map();
for (const file of ['food.json', 'cafe.json']) {
  for (const e of JSON.parse(await readFile(join(cache, file), 'utf8')).elements) osm.set(`${e.type}/${e.id}`, e.tags);
}

// Tên quán nói rõ món hơn thẻ, nên xét trước. Thứ tự: món cụ thể trước, ẩm thực chung sau.
const BY_NAME = [
  [/chay(\s|$)|vegan|vegetarian/iu, 'mon-chay'],
  [/pizza/iu, 'pizza'], [/sushi|sashimi|japan|nhật bản|izakaya|ramen|udon/iu, 'mon-nhat'], [/mì cay/iu, 'mi-cay'], [/korea|hàn quốc|seoul|kimbap|tokbokki/iu, 'mon-han'],
  [/kfc|lotteria|jollibee|popeyes|texas chicken|mcdonald|burger|gà rán|fried chicken/iu, 'ga-ran'], [/india|ấn độ|tandoor/iu, 'mon-an'],
];
const BY_TAG = ['pho', 'bun-cha', 'bun-dau', 'banh-mi', 'banh-cuon', 'banh-xeo', 'cha-ca', 'kem', 'xoi', 'che', 'mon-chay', 'hai-san', 'lau-nuong', 'bia'];
const BY_CUISINE = [
  [/pizza/, 'pizza'], [/japanese|sushi/, 'mon-nhat'], [/korean/, 'mon-han'], [/indian/, 'mon-an'], [/burger|fried_chicken/, 'ga-ran'], [/vietnamese|regional|local/, 'mon-viet'],
];
function drinkFor(p) {
  if (p.tags.includes('ca-phe-trung') || /trứng|egg coffee/iu.test(p.name)) return 'ca-phe-trung';
  if (/cof+e+|cà ph[êé]|ca ?phe|cafe|café|caffe|cfe|kaf[eé]|starbucks/iu.test(p.name.normalize('NFC'))) return 'ca-phe';
  if (/trà sữa|milk ?tea|bubble tea|ding tea|tocotoco/iu.test(p.name)) return 'tra-sua';
  if (/sinh tố|nước ép|juice|smoothie/iu.test(p.name)) return 'sinh-to';
  if (/(^|\s)trà(\s|$)|(^|\s)tea(?!m)|chè nhài/iu.test(p.name)) return 'tra';
  if (/(^|\s)chè(\s|$)/iu.test(p.name)) return 'che';
  // Tên cho thấy bán món khác hoặc không phải quán nước: giữ ảnh vẽ
  if (/bánh|baker|bingsu|sữa tươi|bò né|ăn vặt|rau má|cam vắt|chay|food|okroshka|resort|farm|milonga|bãi xe|sàn gỗ|cong ty|công ty|^team /iu.test(p.name)) return null;
  const cuisine = osm.get(p.providerRefs[0]?.providerPlaceId)?.cuisine ?? '';
  if (/bubble_tea/.test(cuisine)) return 'tra-sua';
  return !cuisine || /coffee/.test(cuisine) ? 'ca-phe' : null;
}
function topicFor(p) {
  const cuisine = osm.get(p.providerRefs[0]?.providerPlaceId)?.cuisine?.split(/[;,]/)[0].trim() ?? ''; // món chính là giá trị đầu
  if (/bún chả cá|nem nướng|thịt nướng|bánh tráng nướng|cá lóc nướng/iu.test(p.name)) return null; // khác bún chả và lẩu nướng, bộ ảnh chưa có
  const named = BY_NAME.find(([re]) => re.test(p.name))?.[1] ?? BY_TAG.find((t) => p.tags.includes(t));
  if (named) return named;
  // Thẻ "bun" gồm cả bún cá, bún riêu…: chỉ dùng ảnh bún bò khi tên quán là bún bò
  if (/bún bò|bun bo/iu.test(p.name)) return 'bun';
  if (/(^|\s)cơm(\s|$)/iu.test(p.name)) return 'com';
  if (/bánh tráng|ăn vặt/iu.test(p.name)) return 'an-vat';
  // Món cụ thể mà bộ ảnh chưa có: thà giữ ảnh vẽ còn hơn hiện món khác
  if (/(^|\s)(bún|miến|mì|mỳ|hủ tiếu|cháo|xúp|súp|vịt|ốc|lươn|bò né|bò|dê|gà|cá|bánh|nem|gỏi)(\s|$)/iu.test(p.name)) return null;
  const byCuisine = BY_CUISINE.find(([re]) => re.test(cuisine))?.[1];
  if (byCuisine) return byCuisine;
  return !cuisine && /^(quán ăn|nhà hàng|bếp|đặc sản|ẩm thực)\s/iu.test(p.name) ? 'mon-viet' : null;
}

const next = {};
const report = {};
const today = new Date().toISOString().slice(0, 10);
for (const p of places) {
  if (!['food', 'cafe'].includes(p.category) || photos[p.id]) continue;
  const topic = p.category === 'cafe' ? drinkFor(p) : topicFor(p);
  const key = topic ?? '(giữ ảnh vẽ)';
  (report[key] ??= []).push(p.name);
  if (!topic) continue;
  // Chia đều ảnh trong nhóm theo tỉnh để các quán đứng gần nhau ít trùng ảnh
  const slot = `${p.provinceSlug}/${topic}`;
  next[slot] ??= [...p.provinceSlug].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  photos[p.id] = { ...topics[topic][next[slot]++ % topics[topic].length], match: 'topic', via: `topic:${topic}`, source: 'wikimedia', fetchedAt: today };
}
console.table(Object.fromEntries(Object.entries(report).map(([k, names]) => [k, { quán: names.length, 'ví dụ': names.slice(0, 4).join(' | ').slice(0, 90) }])));
if (process.argv.includes('--apply')) {
  await writeFile(new URL('photos.json.tmp', dataUrl('')), `${JSON.stringify(photos, null, 2)}\n`);
  await rename(new URL('photos.json.tmp', dataUrl('')), dataUrl('photos.json'));
  console.log('Đã ghi photos.json.');
} else console.log('Chưa ghi. Thêm --apply để ghi photos.json.');
