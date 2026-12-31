import { readdirSync, readFileSync } from 'node:fs';
import { afterAll } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import type { Photo, PlaceRecord } from '../src/domain/schemas.js';
import { D1PlaceRepository } from '../src/repositories/d1PlaceRepository.js';
import { seedSql } from '../src/repositories/seedSql.js';
import type { Taxonomy } from '../src/services/search.js';

const { env, dispose } = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
afterAll(dispose);
const dir = new URL('../migrations/', import.meta.url);
const migrations = readdirSync(dir)
  .sort()
  .flatMap((f) => readFileSync(new URL(f, dir), 'utf8').replace(/^--.*$/gm, '').split(';'))
  .filter((s) => s.trim());
await env.DB.batch(migrations.map((s) => env.DB.prepare(s)));

/** D1 thật chạy trong bộ nhớ, qua đúng migration và câu lệnh seed của bản thật. Mỗi lần gọi thay toàn bộ dữ liệu. */
export async function seededRepo(places: PlaceRecord[], taxonomy: Taxonomy, photos: Record<string, Photo> = {}, mediaBase?: string) {
  await env.DB.batch(seedSql(places, photos, taxonomy).map((s) => env.DB.prepare(s)));
  return new D1PlaceRepository(env.DB, mediaBase);
}
