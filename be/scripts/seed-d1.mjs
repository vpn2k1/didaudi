import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const mode = process.argv.includes('--remote') ? '--remote' : '--local';
if (mode === '--remote' && !process.argv.includes('--confirm')) throw new Error('Remote seed requires --confirm');
const read = async name => JSON.parse(await readFile(join(root,'data',name),'utf8'));
const places = await read('places.json');
const photos = await read('photos.json');
const sources = await read('place-sources.json');
const quote = v => "'" + String(v).replaceAll("'","''") + "'";
const statements = places.map(p => 'INSERT INTO places(id,slug,province_slug,category,latitude,longitude,publication_status,body) VALUES (' + [p.id,p.slug,p.provinceSlug,p.category,p.latitude,p.longitude,p.publicationStatus,JSON.stringify(p)].map(quote).join(',') + ') ON CONFLICT(id) DO NOTHING;');
for (const p of places) {
  for (const [table, entries] of [['place_photos',photos],['place_sources',sources]]) {
    const entry = entries[p.id];
    if (entry) statements.push('INSERT INTO '+table+'(place_id,body) VALUES ('+quote(p.id)+','+quote(JSON.stringify(entry))+') ON CONFLICT(place_id) DO NOTHING;');
  }
}
const dir = await mkdtemp(join(tmpdir(),'didaudi-seed-'));
try {
  const sql = join(dir,'seed.sql');
  await writeFile(sql,statements.join('\n'));
  const run = spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx',['wrangler','d1','execute','DB',mode,'--file',sql],{cwd:root,stdio:'inherit'});
  if (run.status !== 0) throw new Error('D1 seed failed');
  console.log('Seed complete; existing records were not overwritten.');
} finally { await rm(dir,{recursive:true,force:true}); }
