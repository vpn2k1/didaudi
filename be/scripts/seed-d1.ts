// Sinh SQL đồng bộ D1 theo data/places.json và photos.json (xóa hết rồi nạp lại; file JSON là nguồn duy nhất). Dùng:
//   npm run seed:sql && npx wrangler d1 execute didaudi --local|--remote --file .seed.sql
import { readFileSync } from 'node:fs';
import { seedSql } from '../src/repositories/seedSql.js';

const read = (name: string) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8'));
console.log(seedSql(read('places.json'), read('photos.json'), read('taxonomy.json')).join('\n'));
