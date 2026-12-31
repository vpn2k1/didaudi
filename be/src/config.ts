import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PLACES_PROVIDER: z.enum(['local', 'google']).default('local'),
    GOOGLE_PLACES_API_KEY: z.string().min(10).optional(),
    MEDIA_BASE_URL: z.string().url().optional(),
  })
  .refine((e) => e.PLACES_PROVIDER !== 'google' || e.GOOGLE_PLACES_API_KEY, {
    message: 'PLACES_PROVIDER=google cần GOOGLE_PLACES_API_KEY',
    path: ['GOOGLE_PLACES_API_KEY'],
  });

export type Config = z.infer<typeof envSchema>;

export function loadConfig(env: Record<string, unknown>): Config {
  // Biến rỗng trong .env coi như chưa đặt
  const cleaned = Object.fromEntries(Object.entries(env).filter(([, v]) => typeof v === 'string' && v !== ''));
  const parsed = envSchema.safeParse(cleaned);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Cấu hình môi trường không hợp lệ:\n${msg}`);
  }
  return parsed.data;
}
