-- Địa điểm lưu dạng tài liệu JSON (khớp placeRecordSchema) + cột index để truy vấn.
-- shortcut: service lọc/xếp hạng chạy trong bộ nhớ trên toàn bộ bản ghi; nâng lên truy vấn SQL khi vượt vài nghìn điểm.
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
