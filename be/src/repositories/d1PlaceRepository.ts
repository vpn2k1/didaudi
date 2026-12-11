import type { D1Database } from '@cloudflare/workers-types';
import { placeRecordSchema, type PlaceRecord, type Category } from '../domain/schemas.js';
import type { PlaceRepository } from './placeRepository.js';

export interface PlaceScope {
  published?: boolean;
  province?: string;
  categories?: Category[];
  near?: { lat: number; lng: number; radiusKm: number };
}
const decode = (row: { body: string }) => placeRecordSchema.parse(JSON.parse(row.body));
const values = (p: PlaceRecord) => [p.id, p.slug, p.provinceSlug, p.category, p.latitude, p.longitude, p.publicationStatus, JSON.stringify(p)];

export class D1PlaceRepository implements PlaceRepository {
  constructor(private readonly db: D1Database) {}
  async list() { return this.scoped({}); }
  async scoped(scope: PlaceScope): Promise<PlaceRecord[]> {
    const where: string[] = [], args: (string | number)[] = [];
    if (scope.published) where.push("publication_status = 'published'");
    if (scope.province) { where.push('province_slug = ?'); args.push(scope.province); }
    if (scope.categories?.length) {
      where.push('category IN (' + scope.categories.map(() => '?').join(',') + ')');
      args.push(...scope.categories);
    }
    if (scope.near) {
      const { lat, lng, radiusKm } = scope.near;
      // Conservative rectangle: the existing Haversine engine performs the exact radius check.
      const dy = radiusKm / 110;
      const dx = radiusKm / (110 * Math.max(0.01, Math.cos(Math.min(89, Math.abs(lat) + dy) * Math.PI / 180)));
      where.push('latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ?');
      args.push(lat-dy, lat+dy, lng-dx, lng+dx);
    }
    const sql = 'SELECT body FROM places' + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY id';
    const { results } = await this.db.prepare(sql).bind(...args).all<{ body: string }>();
    return results.map(decode);
  }
  async findById(id: string) {
    const row = await this.db.prepare('SELECT body FROM places WHERE id = ?').bind(id).first<{body:string}>();
    return row ? decode(row) : undefined;
  }
  async findBySlug(slug: string) {
    const row = await this.db.prepare('SELECT body FROM places WHERE slug = ?').bind(slug).first<{body:string}>();
    return row ? decode(row) : undefined;
  }
  async create(record: PlaceRecord) {
    const p = placeRecordSchema.parse(record);
    await this.db.prepare('INSERT INTO places(id,slug,province_slug,category,latitude,longitude,publication_status,body) VALUES(?,?,?,?,?,?,?,?)').bind(...values(p)).run();
    return p;
  }
  async update(id: string, record: PlaceRecord) {
    const p = placeRecordSchema.parse(record);
    if (id !== p.id) throw new Error('ID cannot change');
    const result = await this.db.prepare('UPDATE places SET slug=?,province_slug=?,category=?,latitude=?,longitude=?,publication_status=?,body=? WHERE id=?').bind(...values(p).slice(1),id).run();
    if (!result.meta.changes) throw new Error('Place not found');
    return p;
  }
  async delete(id: string) {
    const result = await this.db.prepare('DELETE FROM places WHERE id=?').bind(id).run();
    return result.meta.changes > 0;
  }
  async countByProvince() {
    const { results } = await this.db.prepare("SELECT province_slug,category,COUNT(*) AS n FROM places WHERE publication_status='published' GROUP BY province_slug,category").all<{province_slug:string;category:Category;n:number}>();
    const out: Record<string,Partial<Record<Category,number>>> = {};
    for (const row of results) (out[row.province_slug] ??= {})[row.category] = row.n;
    return out;
  }
}
