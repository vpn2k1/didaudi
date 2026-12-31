/** Nhớ kết quả theo khóa trong bộ nhớ; load trả null thì không nhớ, lần sau gọi lại. */
// shortcut: mỗi isolate nhớ riêng; chuyển sang KV hoặc Cache API khi số lượt gọi API vẫn quá cao.
export function memo<T>(load: (key: string) => Promise<{ value: T; keep: boolean } | null>, ttlMs: number, now = Date.now) {
  const kept = new Map<string, { value: T; until: number }>();
  return async (key: string): Promise<T | null> => {
    const hit = kept.get(key);
    if (hit && hit.until > now()) return hit.value;
    const r = await load(key);
    if (r?.keep) kept.set(key, { value: r.value, until: now() + ttlMs });
    return r && r.value;
  };
}
