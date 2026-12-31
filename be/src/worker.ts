import { z } from 'zod';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { provinceSchema } from './domain/schemas.js';
import { GooglePlacesProvider } from './providers/googlePlacesProvider.js';
import { LocalPlaceProvider } from './providers/localPlaceProvider.js';
import type { PlaceProvider } from './providers/PlaceProvider.js';
import { D1PlaceRepository } from './repositories/d1PlaceRepository.js';
import type { Taxonomy } from './services/search.js';
import provincesJson from '../data/provinces.json';
import taxonomyJson from '../data/taxonomy.json';

export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  [k: string]: unknown;
}

// Dữ liệu tĩnh (tỉnh, danh mục) đóng gói cùng Worker; địa điểm và ảnh nằm trong D1.
const provinces = z.array(provinceSchema).parse(provincesJson.provinces);
const taxonomy = taxonomyJson as Taxonomy;

let cached: { env: Env; app: ReturnType<typeof createApp> } | undefined;
function appFor(env: Env) {
  if (cached?.env === env) return cached.app;
  const config = loadConfig(env);
  const repo = new D1PlaceRepository(env.DB, config.MEDIA_BASE_URL);
  const googleProvider = config.GOOGLE_PLACES_API_KEY
    ? new GooglePlacesProvider({ apiKey: config.GOOGLE_PLACES_API_KEY, provinces: () => provinces, taxonomy: () => taxonomy })
    : undefined;
  const provider: PlaceProvider = config.PLACES_PROVIDER === 'google' ? googleProvider! : new LocalPlaceProvider(repo, () => ({ provinces, taxonomy }));
  const app = createApp({ provider, googleProvider, repo, media: env.MEDIA, provinces, taxonomy });
  cached = { env, app };
  return app;
}

export default {
  fetch: (req: Request, env: Env, ctx: ExecutionContext) => appFor(env).fetch(req, env, ctx),
} satisfies ExportedHandler<Env>;
