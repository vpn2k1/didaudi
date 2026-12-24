import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { photoSchema, placeRecordSchema } from '../src/domain/schemas.js';

const read = (name: string) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));

// Một bản ghi hỏng làm cả API tìm kiếm báo lỗi, nên chặn ngay từ file dữ liệu.
describe('be/data', () => {
  const places = z.array(placeRecordSchema).parse(read('places.json'));
  const taxonomy = read('taxonomy.json');
  const provinces = new Set(read('provinces.json').provinces.map((p: { slug: string }) => p.slug));

  it('id và slug không trùng, tỉnh và thẻ có trong danh mục', () => {
    expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
    expect(new Set(places.map((p) => p.slug)).size).toBe(places.length);
    expect(places.filter((p) => !provinces.has(p.provinceSlug)).map((p) => p.id)).toEqual([]);
    expect([...new Set(places.flatMap((p) => p.tags))].filter((t) => !taxonomy.tags[t])).toEqual([]);
  });

  it('có giá thì phải có đơn vị, nguồn và ngày kiểm tra', () => {
    expect(places.filter((p) => (p.priceMin != null || p.priceMax != null) && !p.priceInfo).map((p) => p.id)).toEqual([]);
  });

  it('website chỉ là http(s)', () => {
    expect(places.filter((p) => p.website && !/^https?:\/\//i.test(p.website)).map((p) => p.id)).toEqual([]);
  });

  it('ảnh đúng cấu trúc và gắn với địa điểm có thật', () => {
    const photos = z.record(photoSchema).parse(read('photos.json'));
    const ids = new Set(places.map((p) => p.id));
    expect(Object.keys(photos).filter((id) => !ids.has(id))).toEqual([]);
  });
});
