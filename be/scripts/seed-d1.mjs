// Sinh SQL đồng bộ D1 theo data/places.json (xóa hết rồi nạp lại; places.json là nguồn duy nhất). Dùng:
//   node scripts/seed-d1.mjs > .seed.sql && npx wrangler d1 execute didaudi --local|--remote --file .seed.sql
import { readFileSync } from 'node:fs';

const q = (v) => `'${String(v).replaceAll("'", "''")}'`;
const places = JSON.parse(readFileSync(new URL('../data/places.json', import.meta.url), 'utf8'));
console.log('DELETE FROM place;');
for (const p of places) {
  console.log(
    `INSERT OR REPLACE INTO place (id, slug, province_slug, category, publication_status, updated_at, data) VALUES (${[p.id, p.slug, p.provinceSlug, p.category, p.publicationStatus, p.updatedAt, JSON.stringify(p)].map(q).join(', ')});`,
  );
}
