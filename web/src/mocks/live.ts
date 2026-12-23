'use client';
import { clientApi } from '@/lib/api';
import { PLACES } from './data';

// id mock → slug thật trong API. Chỉ các điểm có trong be/data/places.json.
const SLUG: Record<string, string> = { 'ban-gioc': 'thac-ban-gioc', 'nguom-ngao': 'dong-nguom-ngao' };

/** Ghi đè tên/toạ độ/giá/xác minh của địa điểm mock bằng dữ liệu thật từ API. Trả true nếu có thay đổi. */
export async function syncPlaces(): Promise<boolean> {
  const { items } = await clientApi.search({ province: 'cao-bang', limit: 50 });
  let changed = false;
  for (const [id, slug] of Object.entries(SLUG)) {
    const r = items.find((p) => p.slug === slug);
    const m = PLACES[id];
    if (!r || !m) continue;
    m.name = r.name;
    if (r.area) m.area = r.area;
    if (r.latitude != null && r.longitude != null) { m.lat = r.latitude; m.lng = r.longitude; }
    m.priceVnd = r.priceMin ?? m.priceVnd;
    m.verified = r.verificationStatus === 'verified' && !r.isDemo;
    changed = true;
  }
  return changed;
}
