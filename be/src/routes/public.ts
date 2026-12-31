import { Hono } from 'hono';
import { z } from 'zod';
import { MEDIA_KEY, searchQuerySchema, type Province } from '../domain/schemas.js';
import { rateLimit } from '../lib/rateLimit.js';
import type { PlaceProvider } from '../providers/PlaceProvider.js';
import type { PlaceRepository } from '../repositories/placeRepository.js';
import { buildPlan, PlanError, planFilter, planQuerySchema } from '../services/planner.js';
import { CHEAP_MAX_VND, DEFAULT_RADIUS_KM, type Taxonomy } from '../services/search.js';
import { suggestLocations } from '../services/suggest.js';

const placeSlug = z.string().regex(/^[A-Za-z0-9_-]{2,320}$/);
const NOT_FOUND = { error: 'NOT_FOUND', message: 'Không tìm thấy tỉnh/thành' };
const TOO_FAST = 'Bạn thao tác quá nhanh, thử lại sau ít phút.';

export function publicRoutes(deps: { provider: PlaceProvider; googleProvider?: PlaceProvider & { photoUri(name: string, maxWidthPx?: number): Promise<string> }; repo: PlaceRepository; media?: Pick<R2Bucket, 'get'>; provinces: () => Province[]; taxonomy: () => Taxonomy }) {
  const r = new Hono();
  const { provider } = deps;
  // Dữ liệu provider bên ngoài không được cache ở CDN; dữ liệu nội bộ cache ngắn
  const cacheHeader = provider.info.id === 'local' ? 'public, max-age=60' : 'private, no-store';

  r.use('/places/*', rateLimit('places', 120, 60_000, TOO_FAST));
  // Google Places chỉ tải khi người dùng bấm tìm; giới hạn chặt để tránh phát sinh chi phí ngoài ý muốn.
  r.use('/google/places/*', rateLimit('gsearch', 20, 60_000, 'Bạn tìm Google Maps quá nhanh, thử lại sau ít phút.'));
  r.use('/google/photo', rateLimit('gphoto', 100, 60_000, 'Bạn tải ảnh Google Maps quá nhanh, thử lại sau ít phút.'));
  r.use('/plan', rateLimit('plan', 120, 60_000, TOO_FAST));
  r.use('/suggest', rateLimit('suggest', 120, 60_000, TOO_FAST));

  // Gợi ý theo nhu cầu – chạy trên dữ liệu nội bộ (provider Google chưa hỗ trợ)
  r.get('/plan', async (c) => {
    if (provider.info.id !== 'local') return c.json({ error: 'NOT_SUPPORTED', message: 'Gợi ý theo nhu cầu chỉ hỗ trợ dữ liệu nội bộ.' }, 501);
    try {
      const query = planQuerySchema.parse(c.req.query());
      const plan = buildPlan(await deps.repo.find(planFilter(query, deps.provinces())), query, { provinces: deps.provinces(), taxonomy: deps.taxonomy() });
      c.header('Cache-Control', 'private, no-store');
      return c.json({ plan, provider: provider.info });
    } catch (e) {
      if (e instanceof PlanError) return c.json({ error: 'PLAN', message: e.message }, e.status as 400);
      throw e;
    }
  });

  r.get('/suggest', async (c) => {
    const q = z.string().trim().min(1).max(60).parse(c.req.query('q'));
    c.header('Cache-Control', 'public, max-age=60');
    return c.json({ items: suggestLocations(q, await deps.repo.names(), deps.provinces()) });
  });

  // Ảnh đại diện theo slug (dùng cho thẻ lựa chọn ở trang chủ)
  r.get('/photos', async (c) => {
    const slugs = z.string().max(400).parse(c.req.query('slugs') ?? '').split(',').filter(Boolean).slice(0, 20);
    const photos = await deps.repo.photosBySlug(slugs);
    const out: Record<string, { url: string; pageUrl: string; author: string; license: string }> = {};
    for (const slug of slugs) {
      const ph = photos[slug];
      if (ph) out[slug] = { url: ph.thumbUrl, pageUrl: ph.pageUrl, author: ph.author, license: ph.license };
    }
    c.header('Cache-Control', 'public, max-age=300');
    return c.json({ photos: out });
  });

  // Ảnh trong R2
  r.get('/media/:key', async (c) => {
    const key = c.req.param('key');
    const object = MEDIA_KEY.test(key) ? await deps.media?.get(key) : null;
    if (!object) return c.json({ error: 'NOT_FOUND', message: 'Không tìm thấy ảnh' }, 404);
    return c.body(object.body, 200, {
      'Content-Type': `image/${key.endsWith('.jpg') ? 'jpeg' : key.split('.')[1]}`,
      'Content-Length': String(object.size),
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
  });

  r.get('/health', (c) => c.json({ ok: true }));

  r.get('/meta', (c) => {
    c.header('Cache-Control', 'public, max-age=300');
    return c.json({
      categories: deps.taxonomy().categories,
      tags: deps.taxonomy().tags,
      provider: provider.info,
      googleSearchAvailable: !!deps.googleProvider && provider.info.id === 'local',
      cheapMaxVnd: CHEAP_MAX_VND,
      defaultRadiusKm: DEFAULT_RADIUS_KM,
    });
  });

  // Tỉnh/thành kèm số lượng và ảnh bìa
  async function describeProvince(p: Province) {
    const byCategory = (await provider.countByProvince())[p.slug] ?? {};
    const cover = provider.info.id === 'local' ? (await deps.repo.stats()).covers[p.slug] : undefined;
    return {
      ...p,
      placeCount: Object.values(byCategory).reduce((a, b) => a + (b ?? 0), 0),
      byCategory,
      coverPhoto: cover ? { url: cover.thumbUrl, pageUrl: cover.pageUrl, author: cover.author, license: cover.license, licenseUrl: cover.licenseUrl, match: cover.match, source: cover.source } : null,
    };
  }

  r.get('/provinces', async (c) => {
    const items = await Promise.all(deps.provinces().map(describeProvince));
    c.header('Cache-Control', 'public, max-age=300');
    return c.json({ items });
  });

  r.get('/provinces/:slug', async (c) => {
    const p = deps.provinces().find((x) => x.slug === c.req.param('slug'));
    if (!p) return c.json(NOT_FOUND, 404);
    c.header('Cache-Control', 'public, max-age=300');
    return c.json(await describeProvince(p));
  });

  r.get('/provinces/:slug/places', async (c) => {
    const slug = c.req.param('slug');
    if (!deps.provinces().some((x) => x.slug === slug)) return c.json(NOT_FOUND, 404);
    const query = searchQuerySchema.parse({ ...c.req.query(), province: slug });
    c.header('Cache-Control', cacheHeader);
    return c.json({ ...(await provider.search(query)), provider: provider.info });
  });

  r.get('/places/search', async (c) => {
    const query = searchQuerySchema.parse(c.req.query());
    c.header('Cache-Control', query.near ? 'private, no-store' : cacheHeader);
    return c.json({ ...(await provider.search(query)), provider: provider.info });
  });

  r.get('/google/places/search', async (c) => {
    if (!deps.googleProvider) return c.json({ error: 'NOT_CONFIGURED', message: 'Chưa cấu hình Google Places API key.' }, 503);
    const query = searchQuerySchema.parse(c.req.query());
    if (!query.q && !query.province && !query.category?.length) {
      return c.json({ error: 'VALIDATION', message: 'Hãy nhập tên, chọn tỉnh hoặc danh mục để tìm trên Google Maps.' }, 400);
    }
    const result = await deps.googleProvider.search({ ...query, page: 1, limit: Math.min(query.limit, 20) });
    c.header('Cache-Control', 'private, no-store');
    return c.json({ ...result, provider: deps.googleProvider.info });
  });

  r.get('/google/photo', async (c) => {
    if (!deps.googleProvider) return c.json({ error: 'NOT_CONFIGURED', message: 'Chưa cấu hình Google Places API key.' }, 503);
    const name = z.string().max(1500).parse(c.req.query('name'));
    const photoUri = await deps.googleProvider.photoUri(name, 480);
    c.header('Cache-Control', 'private, no-store');
    return c.redirect(photoUri, 302);
  });

  r.get('/places/:slug', async (c) => {
    const place = await provider.getBySlug(placeSlug.parse(c.req.param('slug')));
    if (!place) return c.json({ error: 'NOT_FOUND', message: 'Không tìm thấy địa điểm' }, 404);
    c.header('Cache-Control', cacheHeader);
    return c.json({ place, provider: provider.info });
  });

  return r;
}
