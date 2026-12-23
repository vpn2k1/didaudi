import { z } from 'zod';
import { placeRecordSchema } from '../domain/schemas.js';
import type { PlaceRepository } from './placeRepository.js';

const CACHE_MS = 30_000;

/** Đọc địa điểm từ D1 (migrations/0001_init.sql), cache ngắn theo isolate. Dữ liệu nạp bằng scripts/seed-d1.mjs. */
export class D1PlaceRepository implements PlaceRepository {
  private cache?: { at: number; items: z.infer<typeof placeRecordSchema>[] };

  constructor(private readonly db: D1Database) {}

  async list() {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) return this.cache.items;
    const { results } = await this.db.prepare('SELECT data FROM place').all<{ data: string }>();
    const items = z.array(placeRecordSchema).parse(results.map((r) => JSON.parse(r.data)));
    this.cache = { at: Date.now(), items };
    return items;
  }

  async findBySlug(slug: string) {
    const row = await this.db.prepare('SELECT data FROM place WHERE slug = ?').bind(slug).first<{ data: string }>();
    return row ? placeRecordSchema.parse(JSON.parse(row.data)) : undefined;
  }
}
