-- Tải các điểm ăn uống, lưu trú, tham quan ở Việt Nam từ Overture Maps (CDLA Permissive 2.0 / Apache 2.0 / CC0).
-- Chạy bằng DuckDB trong thư mục cache:  duckdb < be/scripts/overture-export.sql   -> overture.json
-- Overture ra bản mới mỗi tháng: xem https://docs.overturemaps.org/release/latest/ rồi đổi ngày bên dưới.
INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial; SET s3_region = 'us-west-2';
COPY (
  SELECT id, names.primary AS name, ST_X(geometry) AS lon, ST_Y(geometry) AS lat, round(confidence, 3) AS confidence,
    taxonomy.hierarchy AS types, addresses[1].freeform AS address, websites, socials, phones,
    sources[1].dataset AS dataset, sources[1].license AS license
  FROM read_parquet('s3://overturemaps-us-west-2/release/2026-12-16.0/theme=places/type=place/*')
  WHERE bbox.xmin BETWEEN 102 AND 110 AND bbox.ymin BETWEEN 8 AND 23.5 AND addresses[1].country = 'VN'
    AND coalesce(operating_status, 'open') = 'open'
    AND (
      (taxonomy.hierarchy[1] IN ('food_and_drink', 'lodging') AND confidence >= 0.75)
      OR (taxonomy.hierarchy[1] IN ('cultural_and_historic', 'geographic_entities', 'arts_and_entertainment', 'sports_and_recreation') AND confidence >= 0.6)
    )
) TO 'overture.json' (FORMAT json, ARRAY true);
