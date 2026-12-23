import { z } from 'zod';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { photoSchema, provinceSchema } from './domain/schemas.js';
import { GooglePlacesProvider } from './providers/googlePlacesProvider.js';
import { LocalPlaceProvider } from './providers/localPlaceProvider.js';
import type { PlaceProvider } from './providers/PlaceProvider.js';
import { D1PlaceRepository } from './repositories/d1PlaceRepository.js';
import type { Taxonomy } from './services/search.js';
import photosJson from '../data/photos.json';
import provincesJson from '../data/provinces.json';
import taxonomyJson from '../data/taxonomy.json';

export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  [k: string]: unknown;
}

// Dữ liệu tĩnh (tỉnh, danh mục, ảnh) đóng gói cùng Worker; địa điểm nằm trong D1.
const provinces = z.array(provinceSchema).parse(provincesJson.provinces);
const taxonomy = taxonomyJson as Taxonomy;
const photos = z.record(photoSchema).parse(photosJson);

let cached: { env: Env; app: ReturnType<typeof createApp> } | undefined;
function appFor(env: Env) {
  if (cached?.env === env) return cached.app;
  const config = loadConfig(env);
  const repo = new D1PlaceRepository(env.DB);
  const googleProvider = config.GOOGLE_PLACES_API_KEY
    ? new GooglePlacesProvider({ apiKey: config.GOOGLE_PLACES_API_KEY, provinces: () => provinces, taxonomy: () => taxonomy })
    : undefined;
  const provider: PlaceProvider = config.PLACES_PROVIDER === 'google' ? googleProvider! : new LocalPlaceProvider(repo, () => ({ provinces, taxonomy, photos }));
  const app = createApp({ provider, googleProvider, repo, provinces, taxonomy, photos });
  cached = { env, app };
  return app;
}

export default {
  fetch: (req: Request, env: Env, ctx: ExecutionContext) => appFor(env).fetch(req, env, ctx),
} satisfies ExportedHandler<Env>;
