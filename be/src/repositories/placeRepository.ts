import type { PlaceRecord } from '../domain/schemas.js';

/** Nguồn địa điểm nội bộ (chỉ đọc). Runtime: D1, seed từ data/places.json. */
export interface PlaceRepository {
  list(): Promise<PlaceRecord[]>;
  findBySlug(slug: string): Promise<PlaceRecord | undefined>;
}

export class InMemoryPlaceRepository implements PlaceRepository {
  constructor(private readonly items: PlaceRecord[] = []) {}

  async list() {
    return this.items;
  }
  async findBySlug(slug: string) {
    return this.items.find((p) => p.slug === slug);
  }
}
