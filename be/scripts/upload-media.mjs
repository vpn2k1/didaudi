// Chép ảnh của photos.json từ Wikimedia sang R2 rồi ghi mediaKey. Chỉ làm với ảnh chưa có mediaKey, chạy lại được khi đứt giữa chừng.
//   node scripts/upload-media.mjs --cache=<thư mục>            -> tải về máy, chưa đụng R2
//   node scripts/upload-media.mjs --cache=<thư mục> --apply    -> đưa lên R2 thật và ghi photos.json (sau đó seed lại D1)
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const cacheArg = process.argv.find((a) => a.startsWith('--cache='))?.slice(8);
if (!cacheArg) throw new Error('Thiếu --cache=<thư mục>');
const cache = resolve(cacheArg);
const PHOTOS = fileURLToPath(new URL('../data/photos.json', import.meta.url));
const MAP = join(cache, 'img.json');
const readPhotos = () => JSON.parse(readFileSync(PHOTOS, 'utf8'));
const source = (p) => p.thumbUrl.split('?')[0];
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

/** Nhận dạng theo nội dung file, không tin content-type. */
function extOf(b) {
  if (b.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg';
  if (b.subarray(0, 4).toString('hex') === '89504e47') return 'png';
  if (b.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

async function download(url) {
  for (let i = 0; i < 5; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'open-place-data-script/1.0' }, signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (res?.ok) {
      const body = Buffer.from(await res.arrayBuffer());
      const ext = extOf(body);
      return ext && { body, key: `${createHash('sha256').update(body).digest('hex').slice(0, 32)}.${ext}` };
    }
    await sleep(Math.min(60, Number(res?.headers.get('retry-after')) || 5 * (i + 1)));
  }
  return null;
}

mkdirSync(join(cache, 'img'), { recursive: true });
const done = existsSync(MAP) ? JSON.parse(readFileSync(MAP, 'utf8')) : {};
const urls = [...new Set(Object.values(readPhotos()).filter((p) => !p.mediaKey).map(source))];
const failed = [];
for (const url of urls.filter((u) => !done[u])) {
  const img = await download(url);
  if (!img) {
    failed.push(url);
    continue;
  }
  writeFileSync(join(cache, 'img', img.key), img.body);
  done[url] = { key: img.key, size: img.body.length };
  writeFileSync(MAP, JSON.stringify(done));
  await sleep(2); // Wikimedia chặn khi nhanh hơn khoảng 1 ảnh/giây
}
console.log(`Có ${urls.length - failed.length}/${urls.length} ảnh trên máy.`);
if (failed.length) console.log(`Không tải được, vẫn dùng link Wikimedia:\n${failed.join('\n')}`);

if (process.argv.includes('--apply') && urls.length > failed.length) {
  const keys = [...new Set(urls.filter((u) => done[u]).map((u) => done[u].key))];
  const list = join(cache, 'bulk.json');
  writeFileSync(list, JSON.stringify(keys.map((key) => ({ key, file: join(cache, 'img', key) }))));
  execFileSync('npx', ['wrangler', 'r2', 'bulk', 'put', 'didaudi-media', '--remote', '--filename', list], { cwd: fileURLToPath(new URL('..', import.meta.url)), stdio: 'inherit' });
  const photos = readPhotos();
  for (const p of Object.values(photos)) if (!p.mediaKey && done[source(p)]) p.mediaKey = done[source(p)].key;
  writeFileSync(PHOTOS, `${JSON.stringify(photos, null, 2)}\n`);
  console.log(`Đã đưa ${keys.length} ảnh lên R2 và ghi photos.json.`);
}
