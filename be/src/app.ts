import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import { ZodError } from 'zod';
import type { Photo, Province } from './domain/schemas.js';
import { ProviderError, type PlaceProvider } from './providers/PlaceProvider.js';
import type { PlaceRepository } from './repositories/placeRepository.js';
import { publicRoutes } from './routes/public.js';
import type { Taxonomy } from './services/search.js';

export interface AppDeps {
  provider: PlaceProvider;
  googleProvider?: PlaceProvider & { photoUri(name: string, maxWidthPx?: number): Promise<string> };
  repo: PlaceRepository;
  provinces: Province[];
  taxonomy: Taxonomy;
  photos?: Record<string, Photo>;
  log?: (line: string) => void;
}

export function createApp(deps: AppDeps) {
  const app = new Hono();
  app.use(secureHeaders());

  // Log tối giản: KHÔNG ghi query string để không lưu tọa độ người dùng
  const log = deps.log ?? ((line: string) => console.log(line));
  app.use(async (c, next) => {
    const start = Date.now();
    await next();
    log(`${c.req.method} ${new URL(c.req.url).pathname} ${c.res.status} ${Date.now() - start}ms`);
  });

  const provinces = () => deps.provinces;
  const taxonomy = () => deps.taxonomy;
  const pub = publicRoutes({ provider: deps.provider, googleProvider: deps.googleProvider, repo: deps.repo, provinces, taxonomy, photos: deps.photos ?? {} });
  // /v1 là bí danh cho client mới (app)
  app.route('/api', pub);
  app.route('/v1', pub);

  app.notFound((c) => c.json({ error: 'NOT_FOUND', message: 'Không có endpoint này' }, 404));

  app.onError((err, c) => {
    if (err instanceof ZodError) {
      return c.json({ error: 'VALIDATION', message: 'Dữ liệu không hợp lệ', issues: err.issues.map((i) => ({ path: i.path, message: i.message })) }, 400);
    }
    if (err instanceof ProviderError) return c.json({ error: 'PROVIDER', message: err.message }, err.status as 502);
    console.error(err);
    return c.json({ error: 'INTERNAL', message: 'Lỗi máy chủ, vui lòng thử lại.' }, 500);
  });

  return app;
}
