// Nhập địa điểm (ăn uống, cà phê, lưu trú, tham quan, vui chơi) từ OpenStreetMap (ODbL) và Wikidata (CC0), ảnh từ Wikimedia Commons.
//   node be/scripts/import-open-data.mjs --cache=<thư mục>                 -> tải, chọn lọc, ghi <cache>/selected.json để duyệt
//   node be/scripts/import-open-data.mjs --cache=<thư mục> --apply         -> ghi places.json, photos.json, place-sources.json
// Duyệt ảnh và tên trước khi --apply, ghi mục sai vào data/import-exclusions.json. Chỉ thêm mới, không sửa bản ghi cũ. Tải lại từ đầu: xóa thư mục cache.
// Không nhập giá và giờ mở cửa: hai nguồn này không đủ để coi là đã kiểm chứng.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const cache = arg('cache');
if (!cache) throw new Error('Thiếu --cache=<thư mục>');
const apply = process.argv.includes('--apply');
await mkdir(cache, { recursive: true });

const UA = 'DiDauVietNam/0.5 (open data import)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dataUrl = (name) => new URL(`../data/${name}`, import.meta.url);
const readData = async (name) => JSON.parse(await readFile(dataUrl(name), 'utf8'));
async function writeJson(path, value) {
  const target = path instanceof URL ? path : new URL(`file://${path}`);
  const tmp = new URL(`${target.href}.tmp`);
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`);
  await rename(tmp, target);
}
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

async function getJson(url, init = {}, tries = 4) {
  for (let i = 1; ; i++) {
    const res = await fetch(url, { ...init, headers: { 'User-Agent': UA, ...init.headers }, signal: AbortSignal.timeout(90_000) }).catch((e) => ({ ok: false, status: e.message }));
    if (res.ok) return res.json();
    if (i === tries) throw new Error(`HTTP ${res.status}: ${String(url).slice(0, 120)}`);
    await sleep(Math.min(Number(res.headers?.get('retry-after')) || i * 5, 60) * 1000);
  }
}
async function cached(name, load) {
  const path = join(cache, name);
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    const value = await load();
    await writeFile(path, JSON.stringify(value));
    return value;
  }
}

// ---- Tải nguồn ----
const osmQuery = (body) => `[out:json][timeout:85];area["ISO3166-1"="VN"][admin_level=2]->.a;(${body});out center tags;`;
const OSM = {
  stay: 'nwr[tourism~"^(hotel|guest_house|hostel|motel|resort|chalet|camp_site|apartment)$"][name](area.a);',
  food: 'nwr[amenity~"^(restaurant|fast_food|food_court|ice_cream|pub|bar|biergarten)$"][name](area.a);',
  cafe: 'nwr[amenity=cafe][name](area.a);',
  sight:
    'nwr[tourism~"^(attraction|museum|viewpoint|gallery|zoo|theme_park|aquarium)$"][name](area.a);nwr[historic][name](area.a);nwr[natural~"^(beach|cave_entrance|peak)$"][name][~"^(wikidata|wikipedia)$"~"."](area.a);nwr[waterway=waterfall][name](area.a);nwr[leisure~"^(water_park|nature_reserve|amusement_arcade|bowling_alley)$"][name](area.a);nwr[amenity~"^(cinema|theatre|marketplace)$"][name](area.a);nwr[amenity=place_of_worship][name][wikidata](area.a);',
};
const raw = {};
for (const [name, body] of Object.entries(OSM))
  raw[name] = (await cached(`${name}.json`, () => getJson('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: osmQuery(body) }) }))).elements;

const wdRows = (
  await cached('wd.json', () => {
    const url = new URL('https://query.wikidata.org/sparql');
    url.searchParams.set('query', 'SELECT ?item ?itemLabel ?itemDescription ?coord ?image ?typeLabel WHERE { ?item wdt:P17 wd:Q881; wdt:P625 ?coord; wdt:P18 ?image; wdt:P31 ?type. SERVICE wikibase:label { bd:serviceParam wikibase:language "vi,en". } } LIMIT 8000');
    return getJson(url, { headers: { Accept: 'application/sparql-results+json' } });
  })
).results.bindings;

// Ranh giới 34 tỉnh (MIT), cùng nguồn với discover-wikidata-places.mjs
const provinces = (await readData('provinces.json')).provinces;
const boundaries = await cached('boundaries.json', async () => {
  const repo = 'thanglequoc/vietnamese-provinces-database';
  const dirs = (await getJson(`https://api.github.com/repos/${repo}/contents/json/geojson`)).filter((e) => e.type === 'dir');
  return Promise.all(
    dirs.map(async ({ name }) => {
      const geo = await getJson(`https://raw.githubusercontent.com/${repo}/master/json/geojson/${name}/${name}.geojson`);
      const g = geo.features[0].geometry;
      return { slug: name.replace(/^\d+_/, '').replaceAll('_', '-').replace(/^ho-chi-minh$/, 'tp-ho-chi-minh'), bbox: geo.bbox, polygons: g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates] };
    }),
  );
});
const missing = provinces.filter((p) => !boundaries.some((b) => b.slug === p.slug));
if (missing.length) throw new Error(`Thiếu ranh giới: ${missing.map((p) => p.slug)}`);
function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const provinceFor = (lon, lat) =>
  boundaries.find(
    ({ bbox, polygons }) =>
      !(bbox && (lon < bbox[0] || lat < bbox[1] || lon > bbox[2] || lat > bbox[3])) && polygons.some(([outer, ...holes]) => inRing(lon, lat, outer) && !holes.some((h) => inRing(lon, lat, h))),
  )?.slug;

// ---- Phân loại ----
const TAG_BY_NAME = [
  [/\bphở/iu, 'pho'], [/bún chả/iu, 'bun-cha'], [/bún đậu/iu, 'bun-dau'], [/\bbún/iu, 'bun'], [/miến/iu, 'mien'], [/chả cá/iu, 'cha-ca'], [/bánh mì|banh mi/iu, 'banh-mi'],
  [/bánh cuốn/iu, 'banh-cuon'], [/bánh xèo/iu, 'banh-xeo'], [/mì quảng/iu, 'mi-quang'], [/(^|\s)xôi/iu, 'xoi'], [/(^|\s)chè(\s|$)/iu, 'che'], [/(^|\s)kem(\s|$)|ice cream|gelato/iu, 'kem'],
  [/bia hơi|beer|(^|\s)bia(\s|$)/iu, 'bia'], [/hải sản|seafood/iu, 'hai-san'], [/lẩu|nướng|bbq|hotpot/iu, 'lau-nuong'], [/(^|\s)chay(\s|$)|vegan|vegetarian/iu, 'mon-chay'],
];
const SIGHT_TAG = [
  [/^(chùa|đền|miếu|đình|nhà thờ|thánh thất|tịnh xá|thiền viện|giáo xứ|phủ)\s/iu, 'tam-linh'], [/^bảo tàng|museum/iu, 'bao-tang'], [/^(hồ|đầm)\s/iu, 'ho'], [/^(bãi|biển|vịnh|đảo|hòn|mũi)\s|beach/iu, 'bien'],
  [/^(núi|đèo|đỉnh)\s/iu, 'nui'], [/^(hang|động)\s|cave/iu, 'hang-dong'], [/^(thác|suối|vườn quốc gia|khu bảo tồn|rừng)\s|waterfall/iu, 'thien-nhien'], [/^chợ\s|market/iu, 'cho'], [/^(làng|bản)\s/iu, 'van-hoa'],
  [/^công viên|park$/iu, 'cong-vien'], [/di tích|thành cổ|lăng|tháp|địa đạo|tượng đài|khu lưu niệm|nhà tù/iu, 'lich-su'],
];
const STAY_TAG = { hotel: 'khach-san', guest_house: 'nha-nghi', motel: 'nha-nghi', hostel: 'hostel', resort: 'resort', chalet: 'homestay', apartment: 'can-ho', camp_site: 'cam-trai' };
const FUN = /^(zoo|theme_park|aquarium|water_park|amusement_arcade|bowling_alley|cinema|theatre)$/;
const unique = (list) => [...new Set(list)].slice(0, 6);

function classify(kind, t, name) {
  if (kind === 'food') {
    const c = t.cuisine ?? '';
    const tags = TAG_BY_NAME.filter(([re]) => re.test(name)).map(([, tag]) => tag);
    if (/seafood/.test(c)) tags.push('hai-san');
    if (/hotpot|barbecue|grill/.test(c)) tags.push('lau-nuong');
    if (t.amenity === 'ice_cream') tags.push('kem');
    if (t.amenity === 'food_court') tags.push('khu-am-thuc');
    if (/^(pub|bar|biergarten)$/.test(t.amenity)) tags.push('bia');
    if (t['diet:vegetarian'] === 'only' || t['diet:vegan'] === 'only') tags.push('mon-chay');
    if (!tags.length) tags.push(t.amenity === 'fast_food' ? 'an-vat' : 'nha-hang');
    return { category: 'food', tags };
  }
  if (kind === 'cafe') return { category: 'cafe', tags: /trứng|egg coffee/iu.test(name) ? ['ca-phe-trung'] : [] };
  if (kind === 'stay') return { category: 'stay', tags: [/homestay/i.test(name) ? 'homestay' : /resort/i.test(name) ? 'resort' : STAY_TAG[t.tourism]] };
  const type = t.leisure ?? t.tourism ?? t.amenity;
  if ([t.leisure, t.tourism, t.amenity].some((v) => FUN.test(v ?? ''))) return { category: 'fun', tags: t.amenity === 'theatre' ? ['nghe-thuat'] : ['giai-tri', ...(/zoo|aquarium|theme_park|water_park/.test(type) ? ['gia-dinh'] : [])] };
  const tags = SIGHT_TAG.filter(([re]) => re.test(name)).map(([, tag]) => tag);
  if (t.tourism === 'museum') tags.push('bao-tang');
  if (t.tourism === 'gallery') tags.push('nghe-thuat');
  if (t.tourism === 'viewpoint') tags.push('view-dep');
  if (t.natural === 'beach') tags.push('bien');
  if (t.natural === 'peak') tags.push('nui');
  if (t.natural === 'cave_entrance') tags.push('hang-dong');
  if (t.waterway || t.leisure === 'nature_reserve') tags.push('thien-nhien');
  if (t.amenity === 'marketplace') tags.push('cho');
  if (t.amenity === 'place_of_worship') tags.push('tam-linh');
  if (t.historic) tags.push('lich-su');
  return { category: 'sight', tags };
}

// Tên chung chung ("Nhà nghỉ", "Quán cơm") không giúp người dùng tìm được đúng chỗ
const GENERIC = new Set('nha nghi|khach san|nha hang|quan an|quan com|com|pho|bun|cafe|ca phe|coffee|quan cafe|quan nuoc|restaurant|hotel|guest house|homestay|hostel|motel|resort|bar|com binh dan|com pho|bun pho|an sang|nha khach|cho|chua|den|mieu|dinh|nha tho|tuong dai|dai tuong niem|dai liet si|tuong dai liet si|nghia trang liet si|nghia trang|viewpoint|view point|view|beach|bai bien|cave|waterfall|thac|market|statue|temple|pagoda|museum|bao tang|food|street food|com nha|tra sua|quan nhau|quan oc|lau|banh mi|hai san|com ga|bun cha|bun bo|bun bo hue|pho bo|cong|cong chao|bia hoi|tra da|cong chinh|cua hau|cau treo|bai lua trai|indoor market|camping|bungalow|villa|apartment'.split('|'));
function usableName(name) {
  if (name.length < 3 || name.length > 80 || !/\p{Script=Latin}{2}/u.test(name)) return false;
  if (/[\p{Script=Han}\p{Script=Cyrillic}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Khmer}]/u.test(name)) return false;
  if (/đóng cửa|closed|blocked|sex|massage|\btest\b|công ty|cty|tổ chức sự kiện|tiệc cưới|phòng trọ|liệt s[iĩỹ]|tổ quốc ghi công|nhà bia|nhà riêng|nhà của tôi|siêu thị|department store|clothing|sales office|vòng xoay|ngã tư|ngã rẽ|bến xe|\.com|\.vn|nhà trọ|quán net|tiệm ảnh|văn phòng|\p{Extended_Pictographic}/iu.test(name)) return false;
  return !GENERIC.has(norm(name));
}
const clean = (s) => s.replace(/\s+/g, ' ').trim();
const VI = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/iu;

function fromOsm(kind, e) {
  const t = e.tags;
  const name = clean(t['name:vi'] ?? t.name);
  const lat = e.lat ?? e.center?.lat;
  const lon = e.lon ?? e.center?.lon;
  if (lat == null || !usableName(name)) return null;
  if (Object.keys(t).some((k) => /^(disused|abandoned|demolished|was|removed)(:|$)/.test(k))) return null;
  // Bia, mộ, đài nhỏ chỉ nhận khi có trên Wikidata; cây, tàu, súng trưng bày thì bỏ
  if (kind === 'sight' && t.historic && !t.tourism && !t.wikidata && !/^(monument|castle|ruins|archaeological_site|fort|citywalls|city_gate|pagoda|temple|building|heritage)$/.test(t.historic)) return null;
  const phone = clean((t.phone ?? t['contact:phone'] ?? '').split(/[;,/]/)[0]);
  const site = clean(t.website ?? t['contact:website'] ?? '');
  const street = t['addr:street'] && clean([t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '));
  const p = {
    key: `${e.type}/${e.id}`,
    name,
    ...classify(kind, t, name),
    lat,
    lon,
    address: street ? street.slice(0, 300) : null,
    phone: /^[0-9 +().-]{6,20}$/.test(phone) ? phone : null,
    website: /^https?:\/\//i.test(site) && URL.canParse(site) && site.length <= 300 ? site : null,
    description: null, // mô tả trên OSM hay là lời quảng cáo kèm giá, chỉ dùng mô tả Wikidata
    wikidata: /^Q\d+$/.test(t.wikidata ?? '') ? t.wikidata : null,
    commons: t.wikimedia_commons ?? (t.image?.includes('commons.wikimedia.org/wiki/File:') ? decodeURIComponent(t.image.split('/wiki/')[1]) : null),
  };
  p.tags = unique(p.tags);
  // Điểm đầy đủ: ưu tiên nơi có địa chỉ, liên hệ, được người dùng OSM kiểm tra gần đây
  p.score =
    (t['addr:housenumber'] ? 2 : 0) + (street ? 1 : 0) + (p.phone ? 2 : 0) + (p.website ? 1.5 : 0) + (t.opening_hours ? 1 : 0) + (t.cuisine || t.stars ? 1 : 0) + ((t.check_date ?? t['check_date:opening_hours'] ?? '') >= '2025' ? 1.5 : 0) + (VI.test(name) ? 1 : 0) +
    (p.wikidata ? 5 : 0) + (p.commons ? 4 : 0) + (t.wikipedia ? 2 : 0) + (kind === 'sight' && t.tourism ? 1 : 0);
  return p;
}

const FUN_NAME = /rạp|cine|cgv|lotte|galaxy|nhà hát|theat|water|nước|park|công viên|world|land|vinwonders|zoo|safari|thảo cầm viên|aquarium|thủy cung|bowling|sân khấu|show|puppet|múa rối|khu du lịch|khu vui chơi|cáp treo/iu;
const SIGHT_NAME = /^(chùa|đền|miếu|đình|nhà thờ|thánh thất|tu viện|thiền viện|tòa thánh|bảo tàng|hồ|đầm|bãi|biển|vịnh|đảo|hòn|mũi|cù lao|núi|đèo|đỉnh|đồi|hang|động|thác|suối|vườn|khu|rừng|chợ|làng|bản|công viên|di tích|thành|lăng|tháp|địa đạo|tượng|cột cờ|cổng|cửa|cầu|nhà cổ|nhà tù|dinh|phủ|hội quán|quảng trường|phố|đồng|đập|ghềnh|gành|cánh đồng|ruộng|sân chim|địa điểm \S+|mộ|đàn)\s\S{2}|(museum|falls|waterfall|cave|beach|village|garden|market|temple|pagoda|church|cathedral|lighthouse|park|lake|island|mountain|pass|tower|bridge|citadel|palace)$/iu;
/** Loại nơi quá ít thông tin để người dùng nhận ra và kiểm tra lại được. */
function worthKeeping(p) {
  if (p.category === 'fun') return FUN_NAME.test(p.name);
  if (p.category === 'sight') return !!(p.wikidata || p.commons) || (p.score >= 1 && SIGHT_NAME.test(p.name));
  return p.score >= 2;
}
const TOURIST = /^(vườn quốc gia|bảo tàng.*|núi|đảo|chùa.*|đền.*|nhà thờ.*|mũi đất|hồ|bãi biển|tượng đài|di chỉ.*|đình|hang.*|tháp|đèo|công viên.*|thác|vịnh|thành|bán đảo|nhà hát|khu dự trữ.*|văn miếu|cung điện|show cave|làng cổ|khu bảo tồn.*|danh lam.*|di tích.*|chợ|lăng.*|tourist attraction|museum|.* museum|mountain|island|temple|buddhist temple|beach|waterfall|cave|palace|national park|lake|church building|cathedral|market|lighthouse|tower)$/iu;
// Phần lớn cầu trên Wikidata là cầu giao thông, chỉ giữ cầu là điểm ngắm cảnh
const SCENIC_BRIDGE = /^cầu (trường tiền|sông hàn|mống|ánh sao|hàm rồng|trần thị lý|thuận phước|nhật tân|bãi cháy)$/iu;
const wd = new Map();
for (const r of wdRows) {
  const id = r.item.value.split('/').at(-1);
  const point = /^Point\(([-\d.]+) ([-\d.]+)\)$/.exec(r.coord.value);
  const image = decodeURIComponent(r.image.value.split('/').at(-1)).replaceAll('_', ' ');
  if (!point || /\b(logo|seal|flag|map|banner|locator|location|coat of arms|bản đồ)\b/iu.test(image)) continue;
  const cur = wd.get(id) ?? { key: id, id, name: clean(r.itemLabel.value), lon: +point[1], lat: +point[2], image, types: [], description: r.itemDescription?.['xml:lang'] === 'vi' ? r.itemDescription.value : null };
  cur.types.push(r.typeLabel.value);
  wd.set(id, cur);
}

// ---- Gộp, bỏ trùng ----
const km = (a, b) => {
  const r = Math.PI / 180;
  const x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};
const places = await readData('places.json');
const photos = await readData('photos.json');
const sources = await readData('place-sources.json');
const excluded = await readData('import-exclusions.json');
const PREFIX = /^(khach san|nha nghi|nha hang|quan|cafe|ca phe|hotel|restaurant|homestay|khu du lich|danh thang|quan the danh thang|chua|den|bao tang|nui|ho|thac|hang|dong) /;
const core = (name) => {
  const n = norm(name.replace(/\(.*?\)/g, ''));
  return n.replace(PREFIX, '') || n;
};
const kept = places.map((p) => ({ name: p.name, core: core(p.name), lat: p.latitude, lon: p.longitude, category: p.category }));
const known = new Set([...places.flatMap((p) => p.providerRefs.map((r) => r.providerPlaceId)), ...Object.values(sources).map((s) => s.place?.split('/').at(-1))]);
// Cùng tên lõi: trùng trong 400 m (quán) hoặc 3 km (điểm tham quan lớn, tọa độ hai nguồn có thể lệch)
const isDuplicate = (p) =>
  known.has(p.key) ||
  (p.wikidata && known.has(p.wikidata)) ||
  kept.some((k) => {
    if (Math.abs(k.lat - p.lat) > 0.03 || Math.abs(k.lon - p.lon) > 0.03) return false;
    const c = core(p.name);
    const same = k.core === c || (Math.min(k.core.length, c.length) >= 6 && (` ${k.core} `.includes(` ${c} `) || ` ${c} `.includes(` ${k.core} `)));
    return same && km(k, p) < (/sight|fun/.test(p.category) && /sight|fun/.test(k.category) ? 3 : 0.4);
  });

const osmAll = Object.entries(raw).flatMap(([kind, list]) => list.map((e) => fromOsm(kind, e)).filter(Boolean));
for (const p of osmAll) if (p.wikidata && wd.has(p.wikidata)) (p.commons ??= `File:${wd.get(p.wikidata).image}`), (p.description ??= wd.get(p.wikidata).description);
const inOsm = new Set(osmAll.map((p) => p.wikidata));
const wdAll = [...wd.values()]
  .filter((w) => !inOsm.has(w.id) && !/^Q\d+$/.test(w.name) && usableName(w.name) && (SCENIC_BRIDGE.test(w.name) || (!/^cầu /iu.test(w.name) && w.types.some((t) => TOURIST.test(t)))))
  .map((w) => ({
    key: w.id, name: w.name, category: 'sight', tags: unique(SIGHT_TAG.filter(([re]) => re.test(w.name)).map(([, t]) => t)), lat: w.lat, lon: w.lon, address: null, phone: null, website: null,
    description: w.description, wikidata: w.id, commons: `File:${w.image}`, score: 9 + (VI.test(w.name) ? 1 : 0),
  }));

// shortcut: API nạp mọi địa điểm vào bộ nhớ nên chỉ lấy vài nghìn nơi đầy đủ nhất; bỏ giới hạn khi chuyển sang truy vấn SQL.
const CAP = { food: 30, cafe: 14, stay: 24, sight: 32, fun: 6 };
const BIG = new Set(['ha-noi', 'tp-ho-chi-minh', 'da-nang', 'khanh-hoa', 'hue', 'lam-dong', 'quang-ninh']);
const count = {};
const chain = {};
const selected = [];
for (const p of [...osmAll, ...wdAll].sort((a, b) => b.score - a.score || (a.key < b.key ? -1 : 1))) {
  p.provinceSlug = provinceFor(p.lon, p.lat);
  // Đảo và bãi đá xa bờ (Hoàng Sa, Trường Sa): chưa có thông tin để người dùng tự đi
  if (!p.provinceSlug || p.key in excluded.places || p.lon > 110 || !worthKeeping(p)) continue;
  const slot = `${p.provinceSlug}/${p.category}`;
  const brand = `${p.provinceSlug}/${core(p.name).split(' ').slice(0, 2).join(' ')}/${p.category}`;
  if ((count[slot] ?? 0) >= CAP[p.category] * (BIG.has(p.provinceSlug) ? 2 : 1)) continue;
  if (/food|cafe|stay/.test(p.category) && (chain[brand] ?? 0) >= 2) continue;
  // Chợ xã rất nhiều trên OSM, giữ vài chợ mỗi tỉnh để còn chỗ cho điểm tham quan
  const localMarket = p.tags.includes('cho') && !p.wikidata && `${p.provinceSlug}/cho`;
  if (localMarket && (count[localMarket] ?? 0) >= 4) continue;
  if (isDuplicate(p)) continue;
  if (localMarket) count[localMarket] = (count[localMarket] ?? 0) + 1;
  count[slot] = (count[slot] ?? 0) + 1;
  chain[brand] = (chain[brand] ?? 0) + 1;
  kept.push({ name: p.name, core: core(p.name), lat: p.lat, lon: p.lon, category: p.category });
  known.add(p.key).add(p.wikidata ?? p.key);
  selected.push(p);
}

// ---- Mã định danh ----
const ids = new Set(places.flatMap((p) => [p.id, p.slug]));
for (const p of selected) {
  const base = norm(p.name).replaceAll(' ', '-').slice(0, 60).replace(/-+$/, '');
  p.id = [base, `${base}-${p.provinceSlug}`.slice(0, 80), `${base}-${p.key.replace('/', '-').toLowerCase()}`].find((id) => id.length >= 2 && !ids.has(id));
  ids.add(p.id);
}

// ---- Ảnh Commons ----
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const commons = (params) => getJson(COMMONS, { method: 'POST', body: new URLSearchParams({ format: 'json', formatversion: '2', action: 'query', ...params }) });
const INFO = { prop: 'imageinfo', iiprop: 'url|extmetadata|mime|size', iiurlwidth: '1000', iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl' };
const strip = (h) => clean((h ?? '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;|&#160;/g, ' '));
function toPhoto(page) {
  const ii = page.imageinfo?.[0];
  const license = strip(ii?.extmetadata?.LicenseShortName?.value);
  if (!ii || !license || !/^image\/(jpeg|png|webp)$/.test(ii.mime) || ii.width < 500) return null;
  return {
    file: page.title, pageUrl: ii.descriptionurl, thumbUrl: ii.thumburl ?? ii.url, width: ii.thumbwidth ?? ii.width, height: ii.thumbheight ?? ii.height,
    author: strip(ii.extmetadata.Artist?.value).slice(0, 120) || 'Không rõ tác giả', license, licenseUrl: ii.extmetadata.LicenseUrl?.value ?? null,
  };
}
const found = await cached('photos-found.json', async () => {
  const title = (f) => clean(f.replace(/^File:/i, 'File:').replaceAll('_', ' '));
  const wanted = new Map(); // key địa điểm -> { file, via }
  for (const p of selected) if (/^File:/i.test(p.commons ?? '')) wanted.set(p.key, { file: title(p.commons), via: p.wikidata ? `wikidata:${p.wikidata}` : 'osm:wikimedia_commons' });
  // Có mã Wikidata nhưng ảnh chưa nằm trong truy vấn đầu: hỏi P18 theo lô 50 mã
  const linked = selected.filter((p) => !wanted.has(p.key) && p.wikidata);
  for (let i = 0; i < linked.length; i += 50) {
    const batch = linked.slice(i, i + 50);
    const d = await getJson(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ format: 'json', action: 'wbgetentities', props: 'claims', ids: [...new Set(batch.map((p) => p.wikidata))].join('|') })}`);
    for (const p of batch) {
      const image = d.entities?.[p.wikidata]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
      if (image) wanted.set(p.key, { file: title(`File:${image}`), via: `wikidata:${p.wikidata}` });
    }
  }
  // OSM gắn cả danh mục Commons của địa điểm: lấy ảnh đầu tiên
  for (const p of selected.filter((x) => !wanted.has(x.key) && /^Category:/i.test(x.commons ?? ''))) {
    const d = await commons({ list: 'categorymembers', cmtype: 'file', cmlimit: '20', cmtitle: p.commons });
    const file = d.query?.categorymembers.find((x) => /\.(jpe?g|png|webp)$/i.test(x.title) && !/\b(map|logo|plan|sign)\b/i.test(x.title))?.title;
    if (file) wanted.set(p.key, { file, via: 'osm:commons-category' });
    await sleep(200);
  }
  const out = {};
  const entries = [...wanted];
  for (let i = 0; i < entries.length; i += 40) {
    const batch = entries.slice(i, i + 40);
    const d = await commons({ ...INFO, titles: batch.map(([, w]) => w.file).join('|') });
    const alias = new Map((d.query.normalized ?? []).map((n) => [n.from, n.to]));
    for (const [key, w] of batch) {
      const page = d.query.pages.find((x) => x.title === (alias.get(w.file) ?? w.file));
      const photo = page && toPhoto(page);
      if (photo) out[key] = { ...photo, via: w.via };
    }
    await sleep(1000);
  }
  return out;
});

const table = {};
for (const p of selected) {
  p.photo = p.key in excluded.photos ? null : (found[p.key] ?? null);
  const row = (table[p.provinceSlug] ??= { food: 0, cafe: 0, stay: 0, sight: 0, fun: 0, ảnh: 0 });
  row[p.category]++;
  if (p.photo) row.ảnh++;
}
console.table(table);
console.log(`Chọn ${selected.length} địa điểm, ${selected.filter((p) => p.photo).length} có ảnh.`);

if (!apply) {
  await writeFile(join(cache, 'selected.json'), JSON.stringify(selected, null, 1));
  console.log(`Chưa ghi dữ liệu. Duyệt ${join(cache, 'selected.json')} rồi chạy lại với --apply.`);
} else {
  const now = new Date().toISOString();
  for (const p of selected) {
    const isOsm = p.key.includes('/');
    places.push({
      id: p.id, slug: p.id, name: p.name, description: p.description, mustTry: null, category: p.category, provinceSlug: p.provinceSlug, area: null, address: p.address,
      latitude: +p.lat.toFixed(6), longitude: +p.lon.toFixed(6), priceMin: null, priceMax: null, priceLevel: null, tags: p.tags, website: p.website, phone: p.phone,
      verificationStatus: 'unverified', publicationStatus: 'published', isDemo: true, editorPick: false,
      providerRefs: isOsm ? [{ provider: 'osm', providerPlaceId: p.key, label: p.name }] : [], createdAt: now, updatedAt: now,
    });
    if (p.photo) photos[p.id] = { ...p.photo, match: 'place', source: 'wikimedia', fetchedAt: now.slice(0, 10) };
    if (!isOsm) sources[p.id] = { place: `https://www.wikidata.org/wiki/${p.key}`, coordinates: `https://www.wikidata.org/wiki/${p.key}#P625`, photo: photos[p.id]?.pageUrl ?? null, reviewedAt: null };
  }
  await writeJson(dataUrl('places.json'), places);
  await writeJson(dataUrl('photos.json'), photos);
  await writeJson(dataUrl('place-sources.json'), sources);
  console.log('Đã ghi places.json, photos.json, place-sources.json.');
}
