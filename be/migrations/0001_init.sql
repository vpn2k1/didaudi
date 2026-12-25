-- Địa điểm lưu dạng tài liệu JSON (khớp placeRecordSchema) + cột index để truy vấn.
CREATE TABLE place (
  id                 TEXT PRIMARY KEY,
  slug               TEXT NOT NULL UNIQUE,
  province_slug      TEXT NOT NULL,
  category           TEXT NOT NULL,
  publication_status TEXT NOT NULL,
  updated_at         TEXT NOT NULL,
  data               TEXT NOT NULL
);
CREATE INDEX place_province_category_idx ON place (province_slug, category) WHERE publication_status = 'published';
