import { z } from 'zod';
import type { Category, PlaceRecord, Province } from '../domain/schemas.js';
import { boxAround, coarsen, COARSE_PRECISION_KM, haversineKm } from '../lib/geo.js';
import type { PlaceSummary } from '../providers/PlaceProvider.js';
import type { PlaceFilter, StoredPlace } from '../repositories/placeRepository.js';
import { toSummary, type SearchContext } from './search.js';

/**
 * Gợi ý theo nhu cầu (du lịch, hẹn hò, ăn uống, cà phê, gia đình): trả các cụm điểm gần nhau, không tính giờ về.
 * Thuật toán dựa trên luật, giải thích được: khớp nhu cầu + sở thích + thời điểm + ngân sách, trừ điểm theo khoảng cách.
 * Giờ đi và giờ về tính trên máy người dùng (web/src/lib/trip.ts).
 */

export const INTENTS = ['travel', 'date', 'food', 'cafe', 'family'] as const;
export type Intent = (typeof INTENTS)[number];
export const TIMES = ['morning', 'afternoon', 'evening', 'night'] as const;
export type TimeOfDay = (typeof TIMES)[number];

const coord = z
  .string()
  .regex(/^-?\d{1,3}(\.\d+)?,-?\d{1,3}(\.\d+)?$/)
  .transform((s) => {
    const [lat, lng] = s.split(',').map(Number) as [number, number];
    return { lat, lng };
  })
  .pipe(z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }));

const csv = z
  .string()
  .optional()
  .transform((v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : []))
  .pipe(z.array(z.string().regex(/^[a-z0-9-]+$/)).max(12));

export const planQuerySchema = z
  .object({
    intent: z.enum(INTENTS),
    /** Vị trí GPS của người dùng – server làm tròn ~1 km. */
    near: coord.optional(),
    /** Điểm xuất phát công khai (địa điểm/khu vực người dùng chọn) – dùng tọa độ chính xác. */
    from: coord.optional(),
    fromLabel: z.string().trim().max(100).optional(),
    province: z
      .string()
      .regex(/^[a-z0-9-]{2,40}$/)
      .optional(),
    radius: z.coerce.number().min(0.5).max(300).optional(),
    /** Ngân sách: mức giá ước tính tối đa (0–4). */
    budget: z.coerce.number().int().min(0).max(4).optional(),
    time: z.enum(TIMES).optional(),
    prefs: csv,
  })
  .refine((q) => q.near || q.from || q.province, { message: 'Cần vị trí của bạn, điểm xuất phát hoặc tỉnh/thành', path: ['near'] });
export type PlanQuery = z.infer<typeof planQuerySchema>;

interface Slot {
  categories: Category[];
  /** Thẻ phù hợp với mục này (khớp càng nhiều càng tốt). */
  tags: string[];
  /** Bắt buộc phải khớp ít nhất 1 thẻ. */
  requireTag?: boolean;
  /** Không chọn địa điểm có các thẻ này. */
  excludeTags?: string[];
}

/** Một cụm điểm gần nhau, theo thứ tự ghé. */
export interface PlanOption {
  score: number;
  places: PlaceSummary[];
}

export interface PlanResult {
  intent: Intent;
  anchor: { lat: number; lng: number; label: string; precision: 'coarse' | 'exact' | 'province' };
  options: PlanOption[];
}

// ---------- Luật biên tập ----------

const PHOTO_TAGS = ['view-dep', 'song-ao', 'ho', 'bien', 'nui', 'kien-truc', 'di-san', 'lang-co', 'thien-nhien', 'thuyen', 'hang-dong', 'tam-linh', 'pho-di-bo', 'cong-vien'];
/** Điểm trong nhà/giờ hành chính – thường đóng cửa buổi tối. */
const DAYTIME_ONLY = ['bao-tang', 'lich-su', 'tam-linh', 'lang-nghe', 'hang-dong', 'thuyen'];
const NIGHT_FRIENDLY = ['an-vat', 'bia', 'khu-am-thuc', 'pho-di-bo', 'view-dep', 'kien-truc', 'ho', 'che', 'kem', 'nha-hang', 'cho'];

const MEAL_TAGS = {
  breakfast: ['pho', 'bun', 'banh-cuon', 'xoi', 'banh-mi', 'mien', 'mi-quang'],
  lunch: ['bun-cha', 'cha-ca', 'bun', 'mien', 'pho', 'bun-dau', 'nha-hang', 'banh-xeo', 'mi-quang'],
  dinner: ['nha-hang', 'cha-ca', 'bun-cha', 'bia', 'khu-am-thuc', 'an-vat', 'banh-xeo', 'mi-quang'],
};

/** Sở thích người dùng chọn → các thẻ tương ứng. */
export const PREF_TAGS: Record<string, string[]> = {
  // du lịch
  'thien-nhien': ['thien-nhien', 'nui', 'thuyen', 'hang-dong', 'bien', 'ho', 'cong-vien'],
  'van-hoa': ['lich-su', 'van-hoa', 'di-san', 'bao-tang', 'lang-co', 'lang-nghe'],
  'tam-linh': ['tam-linh'],
  'song-ao': ['view-dep', 'song-ao', 'kien-truc', 'pho-di-bo', 'lang-co'],
  bien: ['bien'],
  'lang-co': ['lang-co', 'lang-nghe', 'di-san'],
  // hẹn hò
  'lang-man': ['view-ho', 'view-dep', 'ho', 'che', 'kem', 'ca-phe-co', 'nha-hang', 'bien'],
  'soi-dong': ['bia', 'an-vat', 'khu-am-thuc', 'pho-di-bo', 'giai-tri', 'cho'],
  'am-thuc': ['nha-hang', 'cha-ca', 'bun-cha', 'an-vat', 'che', 'pho'],
  // cà phê
  'view-dep': ['view-ho', 'view-dep'],
  'dac-san': ['ca-phe-trung'],
  'co-kinh': ['ca-phe-co'],
  'yen-tinh': ['ca-phe-co', 'view-ho'],
};

function slotsFor(q: PlanQuery): Slot[] {
  const cafe: Slot = { categories: ['cafe'], tags: ['view-ho', 'ca-phe-trung', 'ca-phe-co'] };
  const dessert: Slot = { categories: ['food', 'cafe'], tags: ['che', 'kem', 'view-ho', 'ca-phe-trung'], requireTag: true };
  const walk: Slot = { categories: ['sight', 'fun'], tags: ['ho', 'view-dep', 'pho-di-bo', 'kien-truc', 'cong-vien', 'bien'], requireTag: true };
  // Bữa ăn phải khớp món của bữa đó (không chọn quán chè làm bữa tối)
  const meal = (tags: string[]): Slot => ({ categories: ['food'], tags, requireTag: true, excludeTags: ['che', 'kem'] });
  const photo: Slot = { categories: ['sight', 'fun'], tags: PHOTO_TAGS, requireTag: true };
  const evening = q.time === 'evening' || q.time === 'night';

  switch (q.intent) {
    case 'travel':
      return [photo, photo, photo];
    case 'date':
      return evening ? [meal(MEAL_TAGS.dinner), walk, dessert] : [walk, cafe, photo];
    case 'family':
      return [
        { categories: ['fun', 'sight'], tags: ['giai-tri', 'gia-dinh', 'cong-vien', 'thien-nhien'], requireTag: true },
        meal(evening ? MEAL_TAGS.dinner : MEAL_TAGS.lunch),
        { categories: ['sight'], tags: ['bao-tang', 'ho', 'cong-vien', 'van-hoa', 'lang-nghe'] },
      ];
    case 'food':
      return [{ categories: ['food'], tags: evening ? MEAL_TAGS.dinner : q.time === 'morning' ? MEAL_TAGS.breakfast : MEAL_TAGS.lunch }, cafe];
    case 'cafe':
      return [cafe, walk];
  }
}

const DEFAULT_RADIUS: Record<Intent, number> = { travel: 150, date: 50, food: 15, cafe: 15, family: 50 };

/** Vòng cách nơi đi (km chim bay) và độ rộng một cụm trong vòng đó. */
const RINGS = [
  { from: 0, to: 15, spread: 3 },
  { from: 15, to: 50, spread: 8 },
  { from: 50, to: Infinity, spread: 12 },
];
/** Số điểm của 4 cụm trong mỗi vòng: có cụm ngắn để người ít thời gian vẫn đi được. */
const SIZES = [3, 2, 2, 1];

// ---------- Engine ----------

interface Candidate {
  p: StoredPlace;
  dist: number;
  /** Điểm chung, đã trừ theo khoảng cách. */
  base: number;
  prefHits: number;
  reasons: string[];
}

function timeFit(p: PlaceRecord, time?: TimeOfDay): number | null {
  if (!time) return 0;
  const evening = time === 'evening' || time === 'night';
  const nightOk = p.tags.some((t) => NIGHT_FRIENDLY.includes(t));
  // Điểm trong nhà/giờ hành chính thường đã đóng cửa; điểm ngoài trời (hồ, phố đi bộ…) vẫn giữ
  if (evening && p.category === 'sight' && !nightOk && p.tags.some((t) => DAYTIME_ONLY.includes(t))) return null;
  if (time === 'night' && p.category === 'sight' && !nightOk) return null;
  if (evening && nightOk) return 1;
  if (time === 'morning' && (p.category === 'cafe' || p.tags.some((t) => MEAL_TAGS.breakfast.includes(t)))) return 1;
  return 0;
}

const tagMatches = (p: PlaceRecord, tags: string[]) => p.tags.filter((t) => tags.includes(t)).length;

function planArea(q: PlanQuery, provinces: Province[]) {
  const province = q.province ? provinces.find((p) => p.slug === q.province) : undefined;
  if (q.province && !province) throw new PlanError('Không tìm thấy tỉnh/thành', 404);

  // Điểm xuất phát: điểm người dùng chọn > GPS (làm tròn) > trung tâm tỉnh
  let anchor: PlanResult['anchor'];
  if (q.from) anchor = { ...q.from, label: q.fromLabel || 'Điểm bạn chọn', precision: 'exact' };
  else if (q.near) anchor = { ...coarsen(q.near.lat, q.near.lng), label: 'Vị trí của bạn', precision: 'coarse' };
  else if (province?.centerLatitude != null) anchor = { lat: province.centerLatitude, lng: province.centerLongitude!, label: `Trung tâm ${province.name}`, precision: 'province' };
  else throw new PlanError('Tỉnh/thành này chưa có tọa độ trung tâm', 400);

  // Chọn tỉnh mà không có vị trí → tìm trong cả tỉnh, không giới hạn bán kính. GPS đã làm tròn → nới bán kính cho đủ
  const radius = anchor.precision === 'province' && !q.radius ? null : (q.radius ?? DEFAULT_RADIUS[q.intent]) + (anchor.precision === 'coarse' ? COARSE_PRECISION_KM : 0);
  return { province, anchor, radius };
}

/** Phạm vi cần đọc từ kho dữ liệu; buildPlan tự lọc chính xác lại. */
export function planFilter(q: PlanQuery, provinces: Province[]): PlaceFilter {
  const { province, anchor, radius } = planArea(q, provinces);
  return {
    province: anchor.precision === 'province' ? province!.slug : undefined,
    box: radius == null ? undefined : boxAround(anchor.lat, anchor.lng, radius),
    category: [...new Set(slotsFor(q).flatMap((s) => s.categories))],
  };
}

export function buildPlan(records: StoredPlace[], q: PlanQuery, ctx: SearchContext): PlanResult {
  const { province, anchor, radius } = planArea(q, ctx.provinces);
  const prefTags = [...new Set(q.prefs.flatMap((p) => PREF_TAGS[p] ?? [p]))];

  const candidates: Candidate[] = [];
  for (const p of records) {
    if (p.publicationStatus !== 'published') continue;
    if (province && anchor.precision === 'province' && p.provinceSlug !== province.slug) continue;
    const dist = haversineKm(anchor.lat, anchor.lng, p.latitude, p.longitude);
    if (radius != null && dist > radius) continue;
    if (anchor.precision === 'exact' && dist < 0.1) continue; // chính là nơi xuất phát
    const tf = timeFit(p, q.time);
    if (tf == null) continue;
    if (q.budget != null && p.priceLevel != null && p.priceLevel > q.budget) continue;

    const reasons: string[] = [];
    let base = 0;
    const prefHits = tagMatches(p, prefTags);
    if (prefHits) {
      base += 1.5 * Math.min(prefHits, 2);
      reasons.push('Khớp sở thích');
    }
    if (tf > 0) {
      base += 1;
      reasons.push(q.time === 'morning' ? 'Hợp buổi sáng' : 'Hợp buổi tối');
    }
    if (q.budget != null) {
      if (p.priceLevel == null) base -= 0.5;
      else reasons.push('Trong ngân sách');
    }
    if (p.editorPick) {
      base += 0.5;
      reasons.push('Được biên tập chọn');
    }
    if (p.verificationStatus === 'verified') base += 0.5;
    else if (p.verificationStatus === 'coordinates_checked') base += 0.25;
    candidates.push({ p, dist, base, prefHits, reasons });
  }

  // Xa hơn thì trừ tối đa 1 điểm: đủ để ưu tiên gần, không đủ để loại hết nơi đáng đi xa
  const scale = radius ?? Math.max(10, ...candidates.map((c) => c.dist));
  for (const c of candidates) c.base -= c.dist / scale;

  const slots = slotsFor(q);
  const slotScore = (c: Candidate, slot: Slot): number | null => {
    if (!slot.categories.includes(c.p.category)) return null;
    const hits = tagMatches(c.p, slot.tags);
    if (slot.requireTag && !hits) return null;
    if (slot.excludeTags && tagMatches(c.p, slot.excludeTags)) return null;
    return c.base + Math.min(hits, 3);
  };

  const used = new Set<string>();
  const options: PlanOption[] = [];
  for (const ring of RINGS) {
    // Điểm chính của cụm phải khớp sở thích đã chọn
    const seeds = candidates
      .filter((c) => c.dist >= ring.from && c.dist < ring.to && (!prefTags.length || c.prefHits > 0))
      .flatMap((c) => {
        const score = slotScore(c, slots[0]!);
        return score == null ? [] : [{ c, score }];
      })
      .sort((a, b) => b.score - a.score || a.c.dist - b.c.dist);
    let made = 0;
    for (const seed of seeds) {
      if (made === SIZES.length) break;
      if (used.has(seed.c.p.id)) continue;
      const picked = [seed];
      used.add(seed.c.p.id);
      for (const slot of slots.slice(1, SIZES[made])) {
        let best: { c: Candidate; score: number } | undefined;
        for (const c of candidates) {
          if (used.has(c.p.id)) continue;
          const own = slotScore(c, slot);
          if (own == null) continue;
          const gap = Math.min(...picked.map((x) => km(x.c.p, c.p)));
          if (gap > ring.spread) continue;
          const score = own - gap / ring.spread;
          if (!best || score > best.score) best = { c, score };
        }
        if (!best) continue;
        used.add(best.c.p.id);
        picked.push(best);
      }
      made++;
      options.push({
        score: round(picked.reduce((sum, x) => sum + x.score, 0) / picked.length),
        places: (q.intent === 'travel' ? byNearest(anchor, picked) : picked).map(({ c }) => toSummary(c.p, ctx, c.base, c.reasons)),
      });
    }
  }
  return { intent: q.intent, anchor, options: options.sort((a, b) => b.score - a.score) };
}

const km = (a: PlaceRecord, b: PlaceRecord) => haversineKm(a.latitude, a.longitude, b.latitude, b.longitude);

/** Từ nơi đi, mỗi lần ghé điểm gần nhất tiếp theo. */
function byNearest<T extends { c: Candidate }>(from: { lat: number; lng: number }, items: T[]): T[] {
  const left = [...items];
  const out: T[] = [];
  let at = { latitude: from.lat, longitude: from.lng };
  while (left.length) {
    left.sort((a, b) => haversineKm(at.latitude, at.longitude, a.c.p.latitude, a.c.p.longitude) - haversineKm(at.latitude, at.longitude, b.c.p.latitude, b.c.p.longitude));
    const next = left.shift()!;
    out.push(next);
    at = next.c.p;
  }
  return out;
}

const round = (n: number) => Math.round(n * 100) / 100;

export class PlanError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
