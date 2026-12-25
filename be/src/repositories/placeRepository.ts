import type { Category, Photo, PlaceRecord } from '../domain/schemas.js';
import type { Box } from '../lib/geo.js';

export type StoredPlace = PlaceRecord & { photo?: Photo };

/** Mọi điều kiện đều phải khớp; riêng tags chỉ cần khớp một thẻ. */
export interface PlaceFilter {
  province?: string;
  category?: Category[];
  tags?: string[];
  /** Từ khóa đã chuẩn hóa không dấu; mỗi từ phải có trong tên, thẻ, địa chỉ hoặc mô tả. */
  words?: string[];
  cheap?: boolean;
  hasHours?: boolean;
  box?: Box;
}

/** Phần đủ để chấm điểm một địa điểm, nhẹ hơn nhiều so với bản ghi đầy đủ kèm ảnh. */
export type Candidate = Pick<PlaceRecord, 'id' | 'name' | 'tags' | 'latitude' | 'longitude' | 'verificationStatus' | 'editorPick' | 'openingHours'> & {
  text: { name: string; label: string; other: string };
};

export interface ScopeStats {
  provinceSlug: string;
  category: Category;
  count: number;
  hasPrice: boolean;
  hoursVerifiedAt: string | null;
}

export type PlaceName = Pick<PlaceRecord, 'name' | 'area' | 'provinceSlug' | 'latitude' | 'longitude'>;

/** Nguồn địa điểm nội bộ (chỉ đọc, chỉ bản đã công bố). Runtime: D1, seed từ data/places.json. */
export interface PlaceRepository {
  /** Có page: một trang theo thứ tự phù hợp nhất. Không có: mọi bản ghi khớp. */
  find(filter: PlaceFilter, page?: { limit: number; offset: number }): Promise<StoredPlace[]>;
  /** Mọi bản ghi khớp, chỉ gồm phần để chấm điểm; lấy đầy đủ bằng findByIds. */
  candidates(filter: PlaceFilter): Promise<Candidate[]>;
  /** Trả theo đúng thứ tự ids. */
  findByIds(ids: string[]): Promise<StoredPlace[]>;
  count(filter: PlaceFilter): Promise<number>;
  findBySlug(slug: string): Promise<StoredPlace | undefined>;
  photosBySlug(slugs: string[]): Promise<Record<string, Photo>>;
  /** Số lượng theo tỉnh và danh mục, ảnh bìa mỗi tỉnh. */
  stats(): Promise<{ scopes: ScopeStats[]; covers: Record<string, Photo> }>;
  names(): Promise<PlaceName[]>;
}
