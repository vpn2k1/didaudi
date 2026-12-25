import type { Photo, PlaceRecord } from '../domain/schemas.js';
import { compareRelevance, isCheap, placeText, type Taxonomy } from '../services/search.js';

/** normalize() gộp mọi khoảng trắng nên xuống dòng không thể có trong từng phần. */
export const joinText = (t: { name: string; label: string; other: string }) => [t.name, t.label, t.other].join('\n');

const sql = (v: string | number | null | undefined) => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replaceAll("'", "''")}'`);

/** Câu lệnh nạp lại bảng place, gồm các cột tính sẵn mà D1PlaceRepository dùng để lọc và xếp hạng. */
export function seedSql(places: PlaceRecord[], photos: Record<string, Photo>, taxonomy: Taxonomy): string[] {
  const rank = new Map([...places].sort(compareRelevance).map((p, i) => [p.id, i]));
  return [
    'DELETE FROM place;',
    ...places.map((p) => {
      const photo = photos[p.id];
      const row = {
        id: p.id,
        slug: p.slug,
        province_slug: p.provinceSlug,
        category: p.category,
        publication_status: p.publicationStatus,
        updated_at: p.updatedAt,
        data: JSON.stringify(p),
        latitude: p.latitude,
        longitude: p.longitude,
        tags: `|${p.tags.join('|')}|`,
        search_text: joinText(placeText(p, taxonomy)),
        cheap: Number(isCheap(p)),
        has_price: Number(p.priceMax != null || p.priceLevel != null),
        hours_verified_at: p.openingHours?.verifiedAt,
        sort_rank: rank.get(p.id),
        photo: photo && JSON.stringify(photo),
        photo_match: photo?.match,
      };
      return `INSERT INTO place (${Object.keys(row).join(', ')}) VALUES (${Object.values(row).map(sql).join(', ')});`;
    }),
  ];
}
