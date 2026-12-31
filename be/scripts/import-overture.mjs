// Nhập địa điểm từ Overture Maps vào be/data, theo từng tỉnh. Chỉ thêm mới, không sửa bản ghi cũ, không nhập giá.
//   1. Tạo <cache>/overture.json bằng overture-export.sql; <cache>/boundaries.json do import-open-data.mjs tạo.
//   2. node be/scripts/import-overture.mjs --cache=<thư mục> --provinces=hue,lao-cai --target=300    -> ghi <cache>/overture-selected.json để duyệt
//   3. Ghi mục sai vào data/import-exclusions.json, chạy lại với --apply.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { assignIds, clean, core, dataUrl, FUN_NAME, km, norm, provinceFor, readData, sameSpot, SIGHT_NAME, SIGHT_TAG, spotOf, TAG_BY_NAME, usableName, VI, writeJson } from './place-import.mjs';

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const cache = arg('cache');
const target = Number(arg('target') ?? 300);
const wanted = new Set(arg('provinces')?.split(','));
if (!cache || !wanted.size) throw new Error('Thiếu --cache=<thư mục> hoặc --provinces=<slug,slug>');
const readCache = async (name) => JSON.parse(await readFile(join(cache, name), 'utf8'));
const [rows, boundaries, places, excluded, { provinces }] = await Promise.all([readCache('overture.json'), readCache('boundaries.json'), readData('places.json'), readData('import-exclusions.json'), readData('provinces.json')]);
const unknown = [...wanted].filter((s) => !provinces.some((p) => p.slug === s));
if (unknown.length) throw new Error(`Không có tỉnh: ${unknown}`);

const STAY = [['hostel', 'hostel'], ['campground', 'cam-trai'], ['service_apartment', 'can-ho'], ['motel', 'nha-nghi'], ['guest_house', 'nha-nghi'], ['holiday_rental_home', 'homestay'], ['bed_and_breakfast', 'homestay']];
const SIGHT_TYPES = /^(historic_site|monument|palace|castle|fort|lighthouse|shrine|buddhist_place_of_worship|roman_catholic_place_of_worship|christian_place_of_worship|beach|mountain|lake|waterfall|cave|hot_springs|nature_reserve|national_park|botanical_garden|forest|geographic_entities|bridge|park|museum|history_museum|art_museum|modern_art_museum|community_museum)$/;
const FUN_TYPES = /^(amusement_park|water_park|movie_theater|theatre_venue|aquarium|zoo|bowling_alley)$/;
// Overture gộp cả trang Facebook của doanh nghiệp khác ngành vào nhóm ăn uống, lưu trú
const NOT_VENUE = /áo cưới|studio|phòng vé|máy bay|xưởng|xuong san xuat|siêu thị|thư viện|karaoke|kraoke|shisha|massage|spa$|wedding|tiệc|sự kiện|event|nội thất|bất động sản|cho thuê|for rent|tuyển dụng|đồ uống nhập|rượu vang|wine store|nguyên liệu|setup|đào tạo|dạy|academy|chuyên sỉ|giá sỉ|cung cấp|đồn biên phòng|group|club|\bship\b|giao hàng|delivery|đặt tiệc|suất ăn|catering|food ?truck|giá rẻ|bãi đỗ xe|tower$|^thành phố|cầu vượt|chung cư|\bshop\b|bakery|tiệm bánh|bánh sinh nhật|hoa quả/iu;
// Chủ trang hay chèn số di động vào tên hoặc địa chỉ: "0905.359.351", "0936 6..."
const PHONE = /(?:\+?84|0)(?:[ .-]?\d){8,}|\d{9}/;

function classify(r) {
  const types = r.types ?? [];
  const type = types.at(-1);
  if (types[0] === 'food_and_drink') {
    if (/coffee|cafe|tea_room|bubble_tea|smoothie|juice/.test(type)) return { category: 'cafe', tags: [] };
    const tags = TAG_BY_NAME.filter(([re]) => re.test(r.name)).map(([, t]) => t);
    if (/^(bar|pub|brewery|cocktail_bar|lounge|sports_bar|beer_bar|beer_garden)$/.test(type)) tags.push('bia');
    if (/seafood/.test(type)) tags.push('hai-san');
    if (/barbecue|hot_pot/.test(type)) tags.push('lau-nuong');
    if (/vegetarian|vegan/.test(type)) tags.push('mon-chay');
    if (/ice_cream/.test(type)) tags.push('kem');
    if (!types.some((t) => /restaurant|eatery|bar|pub|ice_cream|diner/.test(t))) return null;
    return { category: 'food', tags: tags.length ? tags : [/fast_food/.test(type) ? 'an-vat' : 'nha-hang'] };
  }
  if (types[0] === 'lodging') {
    const byName = [[/homestay/i, 'homestay'], [/hostel/i, 'hostel'], [/resort/i, 'resort'], [/nhà nghỉ|nha nghi|motel/i, 'nha-nghi'], [/căn hộ|apartment/i, 'can-ho'], [/camping|glamping/i, 'cam-trai']].find(([re]) => re.test(r.name));
    return { category: 'stay', tags: [byName?.[1] ?? STAY.find(([t]) => t === type)?.[1] ?? 'khach-san'] };
  }
  if (FUN_TYPES.test(type) && FUN_NAME.test(r.name)) return { category: 'fun', tags: type === 'theatre_venue' ? ['nghe-thuat'] : ['giai-tri'] };
  // Điểm tham quan trên Overture lẫn nhiều nơi không liên quan: chỉ nhận khi tên cũng đúng dạng hoặc đã duyệt tay
  if (SIGHT_TYPES.test(type) && (SIGHT_NAME.test(r.name) || r.id in excluded.reviewed)) return { category: 'sight', tags: SIGHT_TAG.filter(([re]) => re.test(r.name)).map(([, t]) => t) };
  return null;
}

// Trang Facebook hay điền link rút gọn, bài báo hoặc trang của nơi khác: chỉ giữ tên miền có chữ trong tên quán, hoặc Facebook/Instagram
const ownSite = (u, name) => {
  const host = new URL(u).hostname.replace(/^www\./, '');
  if (/(^|\.)(facebook|instagram)\.com$/.test(host)) return !/\/(share|sharer|login)/.test(u);
  const words = norm(name).split(' ').filter((w) => w.length >= 3 && !/^(hotel|khach|san|nha|hang|restaurant|coffee|cafe|danang|nang|hoi|hoian|resort|bar|quan|dien|bien|bun|com|tra|pho|the|and|spa)$/.test(w));
  return words.some((w) => host.split('.')[0].includes(w));
};
const url = (list, name) => (list ?? []).map((u) => u.trim()).find((u) => /^https?:\/\//i.test(u) && URL.canParse(u) && u.length <= 300 && ownSite(u, name)) ?? null;
/** Chỉ giữ số máy bàn và tổng đài; số di động có thể là số cá nhân của chủ quán. */
const landline = (list) => (list ?? []).map((p) => p.replace(/[^\d+]/g, '').replace(/^\+?84/, '0')).find((p) => /^02\d{9}$|^1[89]00\d{4,6}$/.test(p)) ?? null;

// Facebook chỉ hạ chữ ASCII của tên viết hoa: "PhỞ BÁT ĐÀN" -> "Phở Bát Đàn"
const fixCase = (name) => (name.split(' ').some((w) => /[a-z]/.test(w) && /\p{L}(?=[^\x00-\x7f])\p{Lu}/u.test(w)) ? name.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, (m) => m.toUpperCase()) : name);

function toPlace(r) {
  const name = excluded.reviewed[r.id] ?? fixCase(clean(r.name ?? ''));
  if (!usableName(name) || NOT_VENUE.test(name) || PHONE.test(name)) return null;
  const kind = classify({ ...r, name });
  if (!kind) return null;
  const address = clean(r.address ?? '');
  const okAddress = address.length >= 6 && address.length <= 120 && !/unnamed|https?:/i.test(address) && !PHONE.test(address);
  // Quán và chỗ ở phải có địa chỉ để người dùng tự kiểm tra được
  if (/food|cafe|stay/.test(kind.category) && !(okAddress && /\d/.test(address))) return null;
  const site = url(r.websites, name);
  const website = site ?? url(r.socials, name);
  const phone = landline(r.phones);
  return {
    key: r.id, name, ...kind, tags: [...new Set(kind.tags)].slice(0, 6), lat: r.lat, lon: r.lon, address: okAddress ? address : null, website, phone, dataset: r.dataset,
    score: r.confidence * 10 + (site ? 1.5 : 0) + (phone ? 1 : 0) + (VI.test(name) ? 1 : 0) + (r.id in excluded.reviewed ? 10 : 0),
  };
}

// Tọa độ do chủ trang tự ghim nên có nơi sai cả cây số. Đối chiếu với OSM (12/2026): nơi có ít nhất một
// hàng xóm cùng tên đường trong 600 m thì 98% lệch dưới 300 m, nên mọi nơi phải qua được phép thử này,
// trừ điểm tham quan đã đối chiếu tay (import-exclusions.json, mục reviewed).
function streetOf(address) {
  for (const part of (address ?? '').split(/[,\-–|]/)) {
    const s = norm(part).replace(/\b(so nha|so|sn|duong|d|pho|hem|kiet|ngo|ngach|lo|street|st|to|khoi|km|goc|add|\w*\d\w*)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (s.length >= 5 && s.includes(' ') && !/^(phuong|quan|huyen|thanh pho|tp|xa|tinh|thi tran|thi xa|viet nam|tang|toa nha)\b/.test(s)) return s;
  }
  return null;
}
const pin = (r) => `${r.lon.toFixed(5)},${r.lat.toFixed(5)}`;
const pinCount = new Map();
const byStreet = new Map();
for (const r of rows) {
  pinCount.set(pin(r), (pinCount.get(pin(r)) ?? 0) + 1);
  const s = streetOf(r.address);
  if (s) byStreet.has(s) ? byStreet.get(s).push(r) : byStreet.set(s, [r]);
}
function plausiblePin(p) {
  if (pinCount.get(pin(p)) >= 3) return false; // nhiều nơi chung một điểm: ghim mặc định giữa thành phố
  if (p.key in excluded.reviewed) return true;
  return (byStreet.get(streetOf(p.address)) ?? []).some((r) => r.id !== p.key && Math.abs(r.lat - p.lat) < 0.006 && Math.abs(r.lon - p.lon) < 0.006 && km(r, p) < 0.6);
}

// Bù cho đủ --target địa điểm mỗi tỉnh; điểm tham quan đã duyệt được tính trước, phần thiếu chia cho quán ăn, cà phê, chỗ ở.
// Điểm tham quan chưa duyệt chỉ liệt kê tối đa SIGHTS_TO_REVIEW mục mỗi tỉnh để xem.
const SHARE = { food: 0.45, cafe: 0.2, stay: 0.35 };
const SIGHTS_TO_REVIEW = 40;
const reviewedNew = new Set(Object.keys(excluded.reviewed));
for (const p of places) for (const ref of p.providerRefs) reviewedNew.delete(ref.providerPlaceId);
const need = Object.fromEntries([...wanted].map((slug) => [slug, target - places.filter((p) => p.provinceSlug === slug).length]));
for (const r of rows) if (reviewedNew.has(r.id)) need[provinceFor(boundaries, r.lon, r.lat)] -= 1;
const capOf = (p) => (SHARE[p.category] ? Math.max(0, Math.round(need[p.provinceSlug] * SHARE[p.category])) : SIGHTS_TO_REVIEW);
const kept = places.map(spotOf);
const known = new Set(places.flatMap((p) => p.providerRefs.map((r) => r.providerPlaceId)));
const count = {};
const chain = {};
const selected = [];
const seen = new Set(); // Overture có thể lặp một nơi ở hai tọa độ cách xa nhau
for (const p of rows.map(toPlace).filter(Boolean).sort((a, b) => b.score - a.score || (a.key < b.key ? -1 : 1))) {
  if (known.has(p.key) || p.key in excluded.places) continue;
  p.provinceSlug = provinceFor(boundaries, p.lon, p.lat);
  if (!wanted.has(p.provinceSlug) || !plausiblePin(p)) continue;
  const slot = `${p.provinceSlug}/${p.category}`;
  const brand = `${slot}/${core(p.name).split(' ').slice(0, 2).join(' ')}`;
  if (!(p.key in excluded.reviewed) && ((count[slot] ?? 0) >= capOf(p) || (chain[brand] ?? 0) >= 2 || kept.some((k) => sameSpot(k, p)))) continue;
  const same = `${slot}/${core(p.name)}/${norm(p.address ?? '')}`;
  if (seen.has(same)) continue;
  seen.add(same);
  count[slot] = (count[slot] ?? 0) + 1;
  chain[brand] = (chain[brand] ?? 0) + 1;
  kept.push(spotOf(p));
  selected.push(p);
}
console.table(count);
// Điểm tham quan, vui chơi trên Overture lẫn nhiều nơi sai hoặc trùng (khoảng 1/3 ở Đà Nẵng, Điện Biên) nên chỉ nhận mục đã duyệt tay
const accepted = selected.filter((p) => /food|cafe|stay/.test(p.category) || p.key in excluded.reviewed);
assignIds(accepted, places);
console.log(`Chọn ${accepted.length} địa điểm; ${selected.length - accepted.length} điểm tham quan chờ duyệt (không có id).`);

if (!process.argv.includes('--apply')) {
  await writeFile(join(cache, 'overture-selected.json'), JSON.stringify(selected, null, 1));
  console.log(`Chưa ghi. Duyệt ${join(cache, 'overture-selected.json')} rồi chạy lại với --apply.`);
} else {
  const now = new Date().toISOString();
  for (const p of accepted)
    places.push({
      id: p.id, slug: p.id, name: p.name, description: null, mustTry: null, category: p.category, provinceSlug: p.provinceSlug, area: null, address: p.address,
      latitude: +p.lat.toFixed(6), longitude: +p.lon.toFixed(6), priceMin: null, priceMax: null, priceLevel: null, tags: p.tags, website: p.website, phone: p.phone,
      verificationStatus: 'unverified', publicationStatus: 'published', isDemo: true, editorPick: false,
      providerRefs: [{ provider: 'overture', providerPlaceId: p.key, label: p.dataset }], createdAt: now, updatedAt: now,
    });
  await writeJson(dataUrl('places.json'), places);
  console.log('Đã ghi places.json.');
}
