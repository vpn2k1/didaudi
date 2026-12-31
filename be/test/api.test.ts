import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import type { Photo } from '../src/domain/schemas.js';
import { LocalPlaceProvider } from '../src/providers/localPlaceProvider.js';
import type { PlaceProvider } from '../src/providers/PlaceProvider.js';
import { seededRepo } from './db.js';
import { places, provinces, taxonomy } from './fixtures.js';

// Gọi app Hono như supertest (chỉ GET).
interface Res { status: number; body: any; headers: Headers }
function request(app: ReturnType<typeof createApp>) {
  return {
    async get(path: string): Promise<Res> {
      const res = await app.request(path, { redirect: 'manual' });
      const text = await res.text();
      return { status: res.status, headers: res.headers, body: text && res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text };
    },
  };
}

async function makeApp(photos: Record<string, Photo> = {}, googleProvider?: PlaceProvider & { photoUri(name: string, maxWidthPx?: number): Promise<string> }) {
  const repo = await seededRepo(places, taxonomy, photos);
  const provider = new LocalPlaceProvider(repo, () => ({ provinces, taxonomy }));
  return { app: createApp({ provider, googleProvider, repo, provinces, taxonomy, log: () => {} }), repo };
}

const { app } = await makeApp();

describe('public API', () => {

  it('search + validation', async () => {
    const ok = await request(app).get('/api/places/search?q=pho');
    expect(ok.status).toBe(200);
    expect(ok.body.provider.id).toBe('local');
    const bad = await request(app).get('/api/places/search?radius=999');
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe('VALIDATION');
  });

  it('chi tiết: không lộ trường nội bộ, 404 cho bản nháp', async () => {
    const r = await request(app).get('/api/places/pho-a');
    expect(r.status).toBe(200);
    expect(r.body.place.osmHint).toBeUndefined();
    expect((await request(app).get('/api/places/nhap')).status).toBe(404);
  });

  it('tỉnh/thành có số lượng địa điểm', async () => {
    const r = await request(app).get('/api/provinces');
    expect(r.body.items.find((p: { slug: string }) => p.slug === 'ha-noi').placeCount).toBe(4);
    expect((await request(app).get('/api/provinces/khong-co')).status).toBe(404);
  });

  it('tìm Google chỉ khi cấu hình, không cache và không thay dữ liệu local', async () => {
    expect((await request(app).get('/api/google/places/search?q=pho')).status).toBe(503);
    const googleProvider: PlaceProvider & { photoUri(name: string, maxWidthPx?: number): Promise<string> } = {
      info: { id: 'google', label: 'Google Places', attribution: 'Google Maps', capabilities: { rating: true, openingHours: true, requiresProviderMap: true, indexable: false } },
      search: async () => ({ items: [], total: 0, page: 1, pageSize: 0, facets: { hasPriceData: false, hasOpeningHours: true, hasRating: true } }),
      getBySlug: async () => null,
      countByProvince: async () => ({}),
      photoUri: async () => 'https://lh3.googleusercontent.com/example',
    };
    const { app: withGoogle } = await makeApp({}, googleProvider);
    const r = await request(withGoogle).get('/api/google/places/search?q=pho&province=ha-noi');
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('private, no-store');
    expect(r.body.provider.id).toBe('google');
    expect((await request(withGoogle).get('/api/google/places/search')).status).toBe(400);
    expect((await request(withGoogle).get('/api/meta')).body.googleSearchAvailable).toBe(true);
    expect((await request(withGoogle).get('/api/places/search?q=pho')).body.provider.id).toBe('local');
    const photo = await request(withGoogle).get('/api/google/photo?name=places/ChIJabcdefghijk/photos/abcdefghijk');
    expect(photo.status).toBe(302);
    expect(photo.headers.get('cache-control')).toBe('private, no-store');
    expect(photo.headers.get('location')).toBe('https://lh3.googleusercontent.com/example');
  });

  it('tỉnh/thành trả ảnh bìa kèm nguồn của địa điểm đã công bố', async () => {
    const photo: Photo = {
      file: 'File:Van Mieu.jpg', pageUrl: 'https://commons.wikimedia.org/wiki/File:Van_Mieu.jpg',
      thumbUrl: 'https://upload.wikimedia.org/example.jpg', author: 'Tác giả', license: 'CC BY 4.0', match: 'place', source: 'wikimedia',
    };
    const { app: withPhotos } = await makeApp({ p3: photo, p5: photo });
    const list = await request(withPhotos).get('/api/provinces');
    const hanoi = list.body.items.find((p: { slug: string }) => p.slug === 'ha-noi');
    expect(hanoi.coverPhoto).toMatchObject({ url: photo.thumbUrl, author: photo.author, license: photo.license, pageUrl: photo.pageUrl });
    expect((await request(withPhotos).get('/api/provinces/ha-noi')).body.coverPhoto.url).toBe(photo.thumbUrl);
    expect(list.body.items.find((p: { slug: string }) => p.slug === 'tp-ho-chi-minh').coverPhoto).toBeNull();
    // Bản nháp (p5) có ảnh nhưng không được lộ ra
    expect(Object.keys((await request(withPhotos).get('/api/photos?slugs=van-mieu,nhap')).body.photos)).toEqual(['van-mieu']);
    expect((await request(withPhotos).get('/api/places/van-mieu')).body.place.photo.url).toBe(photo.thumbUrl);
  });

  it('ảnh trong R2: đổi link, cho nhúng từ tên miền khác, cache lâu; tên lạ thì 404', async () => {
    const key = `${'a'.repeat(32)}.png`;
    const photo: Photo = {
      file: 'File:Van Mieu.png', pageUrl: 'https://commons.wikimedia.org/wiki/File:Van_Mieu.png', mediaKey: key,
      thumbUrl: 'https://upload.wikimedia.org/example.png', author: 'Tác giả', license: 'CC BY 4.0', match: 'place', source: 'wikimedia',
    };
    const repo = await seededRepo(places, taxonomy, { p3: photo }, 'https://api.test/api/media');
    const media = { get: async (k: string) => (k === key ? { body: new Response('anh').body, size: 3 } : null) } as unknown as Pick<R2Bucket, 'get'>;
    const withMedia = createApp({ provider: new LocalPlaceProvider(repo, () => ({ provinces, taxonomy })), repo, media, provinces, taxonomy, log: () => {} });
    expect((await request(withMedia).get('/api/places/van-mieu')).body.place.photo.url).toBe(`https://api.test/api/media/${key}`);
    const img = await request(withMedia).get(`/api/media/${key}`);
    expect(img).toMatchObject({ status: 200, body: 'anh' });
    expect(img.headers.get('content-type')).toBe('image/png');
    expect(img.headers.get('cross-origin-resource-policy')).toBe('cross-origin');
    expect(img.headers.get('cache-control')).toContain('immutable');
    expect((await request(withMedia).get('/api/media/khong-hop-le.svg')).status).toBe(404);
    expect((await request(withMedia).get(`/api/media/${'b'.repeat(32)}.jpg`)).status).toBe(404);
    expect((await request(withMedia).get('/api/health')).headers.get('cross-origin-resource-policy')).toBe('same-origin');
  });

  it('không còn API quản trị', async () => {
    expect((await request(app).get('/api/admin/session')).status).toBe(404);
  });

  it('kết quả có tọa độ user thì không cache', async () => {
    const r = await request(app).get('/api/places/search?near=21.03,105.85');
    expect(r.headers.get('cache-control')).toContain('no-store');
  });
});

describe('gợi ý theo nhu cầu', () => {
  it('plan: validate + trả các cụm điểm', async () => {
    expect((await request(app).get('/api/plan?intent=date')).status).toBe(400);
    expect((await request(app).get('/api/plan?intent=date&province=khong-co')).status).toBe(404);
    const r = await request(app).get('/api/plan?intent=food&near=21.03,105.85&radius=5');
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('no-store');
    expect(r.body.plan.options.length).toBeGreaterThan(0);
    expect(r.body.plan.anchor.precision).toBe('coarse');
  });

  it('suggest + photos', async () => {
    const s = await request(app).get('/api/suggest?q=ha%20noi');
    expect(s.body.items[0]).toMatchObject({ type: 'province', provinceSlug: 'ha-noi' });
    expect((await request(app).get('/api/suggest')).status).toBe(400);
    const ph = await request(app).get('/api/photos?slugs=pho-a,nhap');
    expect(ph.status).toBe(200);
    expect(ph.body.photos).toEqual({});
  });
});

