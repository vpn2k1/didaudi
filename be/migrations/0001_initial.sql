-- Keep original string IDs and the complete validated PlaceRecord.
CREATE TABLE places (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  province_slug TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('food','cafe','sight','fun')),
  latitude REAL NOT NULL CHECK(latitude BETWEEN 8 AND 23.5),
  longitude REAL NOT NULL CHECK(longitude BETWEEN 102 AND 117.5),
  publication_status TEXT NOT NULL CHECK(publication_status IN ('draft','published')),
  body TEXT NOT NULL CHECK(json_valid(body)),
  CHECK(json_extract(body,'$.id') = id AND json_extract(body,'$.slug') = slug)
);
CREATE INDEX places_scope ON places(publication_status, province_slug, category);
CREATE INDEX places_geo ON places(publication_status, latitude, longitude);
CREATE TABLE place_photos (
  place_id TEXT PRIMARY KEY REFERENCES places(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK(json_valid(body))
);
CREATE TABLE place_sources (
  place_id TEXT PRIMARY KEY REFERENCES places(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK(json_valid(body))
);
