import type { Context, Next } from 'hono';

// shortcut: đếm theo từng isolate (bộ nhớ), không chia sẻ giữa các isolate; nâng lên Workers Rate Limiting binding khi cần chặn chặt hơn.
const hits = new Map<string, { n: number; reset: number }>();

export function rateLimit(name: string, limit: number, windowMs: number, message: string) {
  return async (c: Context, next: Next) => {
    const ip = c.req.header('cf-connecting-ip') ?? 'local';
    const key = `${name}:${ip}`;
    const now = Date.now();
    let h = hits.get(key);
    if (!h || h.reset <= now) {
      if (hits.size > 5000) hits.clear();
      h = { n: 0, reset: now + windowMs };
      hits.set(key, h);
    }
    if (++h.n > limit) {
      c.header('Retry-After', String(Math.ceil((h.reset - now) / 1000)));
      return c.json({ error: 'RATE_LIMITED', message }, 429);
    }
    await next();
  };
}
