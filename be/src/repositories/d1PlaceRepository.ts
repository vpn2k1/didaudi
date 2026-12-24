import { z } from 'zod';
import { placeRecordSchema } from '../domain/schemas.js';
import type { PlaceRepository } from './placeRepository.js';

const CACHE_MS = 30_000;

/** Đọc địa điểm từ D1 (migrations/0001_init.sql), cache ngắn theo isolate. Dữ liệu nạp bằng scripts/seed-d1.mjs. */
export class D1PlaceRepository implements PlaceRepository {
  private cache?: { at: number; items: Promise<z.infer<typeof placeRecordSchema>[]> };

  constructor(private readonly db: D1Database) {}

  /** Cache cả lần đọc đang chạy, để nhiều lời gọi cùng lúc (/api/provinces gọi mỗi tỉnh một lần) chỉ đọc D1 một lần. */
  list() {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) return this.cache.items;
    const cache = { at: Date.now(), items: this.load() };
    this.cache = cache;
    cache.items.catch(() => {
      if (this.cache === cache) this.cache = undefined;
    });
    return cache.items;
  }

  private async load() {
    const { results } = await this.db.prepare('SELECT data FROM place').all<{ data: string }>();
    return z.array(placeRecordSchema).parse(results.map((r) => JSON.parse(r.data)));
  }

  async findBySlug(slug: string) {
    const row = await this.db.prepare('SELECT data FROM place WHERE slug = ?').bind(slug).first<{ data: string }>();
    return row ? placeRecordSchema.parse(JSON.parse(row.data)) : undefined;
  }
}
