-- Cột để lọc, xếp hạng và lấy ảnh bằng SQL. Giá trị do scripts/seed-d1.ts tính: chạy migration xong phải seed lại, rồi mới deploy Worker.
ALTER TABLE place ADD COLUMN latitude REAL NOT NULL DEFAULT 0;
ALTER TABLE place ADD COLUMN longitude REAL NOT NULL DEFAULT 0;
ALTER TABLE place ADD COLUMN tags TEXT NOT NULL DEFAULT '';
ALTER TABLE place ADD COLUMN search_text TEXT NOT NULL DEFAULT '';
ALTER TABLE place ADD COLUMN cheap INTEGER NOT NULL DEFAULT 0;
ALTER TABLE place ADD COLUMN has_price INTEGER NOT NULL DEFAULT 0;
ALTER TABLE place ADD COLUMN hours_verified_at TEXT;
ALTER TABLE place ADD COLUMN sort_rank INTEGER NOT NULL DEFAULT 0;
ALTER TABLE place ADD COLUMN photo TEXT;
ALTER TABLE place ADD COLUMN photo_match TEXT;
DROP INDEX place_province_category_idx;
CREATE INDEX place_rank_idx ON place (sort_rank);
CREATE INDEX place_province_rank_idx ON place (province_slug, sort_rank);
CREATE INDEX place_latitude_idx ON place (latitude);
