// Chỉ đặt URL công khai ở đây; không để khóa server trong EXPO_PUBLIC_*.
const API = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export interface PlaceSummary {
  id: string;
  slug: string;
  name: string;
  area: string | null;
  address: string | null;
}

// Hợp đồng đầy đủ: web/src/lib/types.ts (đồng bộ với be/src/domain/schemas.ts).
export async function searchPlaces(q: string): Promise<PlaceSummary[]> {
  const res = await fetch(`${API}/places/search?${new URLSearchParams({ q })}`);
  if (!res.ok) throw new Error(`API ${res.status}`);
  return (await res.json()).items;
}
