import { openingHoursSchema, photoSchema, placeRecordSchema, type Category, type Photo } from '../domain/schemas.js';
import type { Candidate, PlaceFilter, PlaceName, PlaceRepository, StoredPlace } from './placeRepository.js';

const CACHE_MS = 5 * 60_000;

/** Giữ kết quả trong isolate; cache cả lần đọc đang chạy để nhiều lời gọi cùng lúc chỉ đọc D1 một lần. */
function cached<T>(load: () => Promise<T>): () => Promise<T> {
  let entry: { at: number; value: Promise<T> } | undefined;
  return () => {
    if (entry && Date.now() - entry.at < CACHE_MS) return entry.value;
    const next = { at: Date.now(), value: load() };
    entry = next;
    next.value.catch(() => {
      if (entry === next) entry = undefined;
    });
    return next.value;
  };
}

interface Row {
  data: string;
  photo: string | null;
}
// shortcut: tìm từ khóa trên cả nước quét hết bảng (D1 tính lượt đọc theo dòng); chuyển sang FTS5 khi vượt vài chục nghìn điểm.
function where(f: PlaceFilter) {
  const sql = ["publication_status = 'published'"];
  const args: (string | number)[] = [];
  const add = (condition: string, ...values: (string | number)[]) => {
    sql.push(condition);
    args.push(...values);
  };
  if (f.province) add('province_slug = ?', f.province);
  if (f.category) add(`category IN (${f.category.map(() => '?').join(', ')})`, ...f.category);
  if (f.tags) add(`(${f.tags.map(() => 'instr(tags, ?) > 0').join(' OR ')})`, ...f.tags.map((t) => `|${t}|`));
  for (const w of f.words ?? []) add('instr(search_text, ?) > 0', w);
  if (f.cheap) add('cheap = 1');
  if (f.hasHours) add('hours_verified_at IS NOT NULL');
  if (f.box) add('latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ?', f.box.south, f.box.north, f.box.west, f.box.east);
  return { sql: sql.join(' AND '), args };
}

/** Đọc địa điểm từ D1 (migrations/). Dữ liệu và các cột tính sẵn nạp bằng scripts/seed-d1.ts. */
export class D1PlaceRepository implements PlaceRepository {
  constructor(
    private readonly db: D1Database,
    private readonly mediaBase?: string,
  ) {}

  /** Ảnh đã có trong R2 thì trỏ sang đó, không thì dùng link Wikimedia. */
  private toPhoto(json: string): Photo {
    const photo = photoSchema.parse(JSON.parse(json));
    return this.mediaBase && photo.mediaKey ? { ...photo, thumbUrl: `${this.mediaBase}/${photo.mediaKey}` } : photo;
  }

  private toPlace(r: Row): StoredPlace {
    return { ...placeRecordSchema.parse(JSON.parse(r.data)), photo: r.photo ? this.toPhoto(r.photo) : undefined };
  }

  async find(filter: PlaceFilter, page?: { limit: number; offset: number }) {
    const w = where(filter);
    const order = page ? 'sort_rank LIMIT ? OFFSET ?' : 'rowid';
    const { results } = await this.db
      .prepare(`SELECT data, photo FROM place WHERE ${w.sql} ORDER BY ${order}`)
      .bind(...w.args, ...(page ? [page.limit, page.offset] : []))
      .all<Row>();
    return results.map((r) => this.toPlace(r));
  }

  async candidates(filter: PlaceFilter): Promise<Candidate[]> {
    const w = where(filter);
    const { results } = await this.db
      .prepare(
        `SELECT id, data ->> '$.name' AS name, tags, search_text, latitude, longitude, data ->> '$.verificationStatus' AS status, data ->> '$.editorPick' AS pick, data -> '$.openingHours' AS hours
         FROM place WHERE ${w.sql} ORDER BY rowid`,
      )
      .bind(...w.args)
      .all<{ id: string; name: string; tags: string; search_text: string; latitude: number; longitude: number; status: Candidate['verificationStatus']; pick: number; hours: string | null }>();
    return results.map((r) => {
      const [name = '', label = '', other = ''] = r.search_text.split('\n');
      return {
        id: r.id,
        name: r.name,
        tags: r.tags.split('|').filter(Boolean),
        latitude: r.latitude,
        longitude: r.longitude,
        verificationStatus: r.status,
        editorPick: r.pick === 1,
        openingHours: openingHoursSchema.nullable().parse(JSON.parse(r.hours ?? 'null')),
        text: { name, label, other },
      };
    });
  }

  async findByIds(ids: string[]) {
    if (!ids.length) return [];
    const { results } = await this.db.prepare(`SELECT data, photo FROM place WHERE id IN (${ids.map(() => '?').join(', ')})`).bind(...ids).all<Row>();
    const byId = new Map(results.map((r) => this.toPlace(r)).map((p) => [p.id, p]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  }

  async count(filter: PlaceFilter) {
    const w = where(filter);
    return (await this.db.prepare(`SELECT COUNT(*) AS n FROM place WHERE ${w.sql}`).bind(...w.args).first<number>('n')) ?? 0;
  }

  async findBySlug(slug: string) {
    const row = await this.db.prepare("SELECT data, photo FROM place WHERE slug = ? AND publication_status = 'published'").bind(slug).first<Row>();
    return row ? this.toPlace(row) : undefined;
  }

  async photosBySlug(slugs: string[]) {
    if (!slugs.length) return {};
    const { results } = await this.db
      .prepare(`SELECT slug, photo FROM place WHERE slug IN (${slugs.map(() => '?').join(', ')}) AND publication_status = 'published' AND photo IS NOT NULL`)
      .bind(...slugs)
      .all<{ slug: string; photo: string }>();
    return Object.fromEntries(results.map((r) => [r.slug, this.toPhoto(r.photo)]));
  }

  readonly stats = cached(async () => {
    const [scopes, covers] = await Promise.all([
      this.db
        .prepare("SELECT province_slug, category, COUNT(*) AS n, MAX(has_price) AS has_price, MAX(hours_verified_at) AS hours FROM place WHERE publication_status = 'published' GROUP BY province_slug, category")
        .all<{ province_slug: string; category: Category; n: number; has_price: number; hours: string | null }>(),
      // SQLite lấy photo từ đúng dòng có MIN(rowid): địa điểm đầu tiên của tỉnh có ảnh thật
      this.db
        .prepare("SELECT province_slug, photo, MIN(rowid) FROM place WHERE publication_status = 'published' AND photo_match = 'place' GROUP BY province_slug")
        .all<{ province_slug: string; photo: string }>(),
    ]);
    return {
      scopes: scopes.results.map((r) => ({ provinceSlug: r.province_slug, category: r.category, count: r.n, hasPrice: r.has_price === 1, hoursVerifiedAt: r.hours })),
      covers: Object.fromEntries(covers.results.map((r): [string, Photo] => [r.province_slug, this.toPhoto(r.photo)])),
    };
  });

  readonly names = cached(async () => {
    const { results } = await this.db
      .prepare("SELECT data ->> '$.name' AS name, data ->> '$.area' AS area, province_slug AS provinceSlug, latitude, longitude FROM place WHERE publication_status = 'published' ORDER BY rowid")
      .all<PlaceName>();
    return results;
  });
}
