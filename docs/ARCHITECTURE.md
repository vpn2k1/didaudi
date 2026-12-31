# Kiến trúc dự án

Tài liệu này chỉ đường từ một thay đổi sản phẩm tới các lớp mã nguồn. Cách cài đặt, biến môi trường và các giới hạn khi triển khai nằm ở [README gốc](../README.md).

## Luồng chạy chính

```text
Trình duyệt → web/ (Next.js, cổng 3000)
             ├─ Server Components → BACKEND_URL/api/*
             └─ fetch('/api/*') → Next rewrite → be/ (Cloudflare Worker + Hono; dev cổng 4000)
                                                   ├─ public routes → PlaceProvider
                                                   │                  ├─ LocalPlaceProvider → D1PlaceRepository → D1
                                                   │                  └─ GooglePlacesProvider → Places API (New)
```

`be/src/worker.ts` đọc cấu hình từ bindings, đóng gói `provinces.json`, `taxonomy.json`, đọc địa điểm và ảnh từ D1 rồi lắp app. `be/src/app.ts` lắp middleware và route công khai (chỉ đọc). `web/next.config.ts` rewrite `/api/:path*`; `web/src/lib/api.ts` là client API chung. Server Components dùng `web/src/lib/server.ts` và `BACKEND_URL`, còn thành phần client dùng `/api` cùng origin.

## Bản đồ trách nhiệm

| Muốn thay đổi | Nơi bắt đầu | Nơi cần đối chiếu |
| --- | --- | --- |
| Trường hoặc validation địa điểm | `be/src/domain/schemas.ts` | `be/src/providers/PlaceProvider.ts`, `web/src/lib/types.ts`, dữ liệu JSON |
| Tìm kiếm, lọc và xếp hạng | `be/src/services/search.ts` | `be/src/routes/public.ts`, `web/src/components/ExploreView.tsx`, `be/test/search.test.ts` |
| Chọn cụm điểm cho chuyến | `be/src/services/planner.ts` | `web/src/lib/options.ts`, `web/src/components/trip/TripOptions.tsx`, `be/test/planner.test.ts` |
| Tính giờ về, sửa lịch, chi phí | `web/src/lib/trip.ts` | `docs/didaudi/SPEC-V2.md` mục 6 và 9, `web/test/trip.test.ts` |
| Lưu chuyến và địa điểm đã lưu | `web/src/lib/tripStore.ts` | `web/src/components/trip/`, `web/test/tripStore.test.ts` |
| Dữ liệu local | `be/data/places.json`, `be/scripts/seed-d1.ts`, `be/src/repositories/` (`seedSql.ts`, `d1PlaceRepository.ts`) | `be/migrations/`, `be/test/api.test.ts` |
| Nguồn Google Places | `be/src/providers/googlePlacesProvider.ts` | `PlaceProvider` capabilities, hiển thị bản đồ, `be/test/google.test.ts` |
| Trang, SEO và điều hướng | `web/src/app/` | `web/src/lib/format.ts`, `web/src/app/sitemap.ts`, `web/src/app/robots.ts` |
| Bản đồ và vị trí người dùng | `web/src/components/MapView.tsx`, `useUserLocation.ts` | `web/src/lib/geo.ts`, `be/src/lib/geo.ts` |

## Hợp đồng dữ liệu

`PlaceRepository` lưu bản ghi nội bộ; `D1PlaceRepository` lưu mỗi địa điểm là một dòng JSON trong D1, kèm ảnh và các cột tính sẵn khi seed (chữ tìm kiếm không dấu, thẻ, giá rẻ, thứ hạng). SQL lọc theo tỉnh, danh mục, thẻ, từ khóa và khung tọa độ; không có từ khóa hay vị trí thì SQL cắt trang luôn, còn lại `search.ts` chấm điểm phần rút gọn của các bản ghi khớp rồi mới lấy đầy đủ một trang (hai lượt gọi D1, nhưng không phải tải ảnh và mô tả của mọi nơi khớp). Số lượng theo tỉnh, ảnh bìa và danh sách tên cho ô gợi ý được cache 5 phút/isolate. Sửa cách tính chữ tìm kiếm, giá rẻ hoặc thứ hạng thì phải seed lại. `be/data/places.json` và `photos.json` chỉ là nguồn seed. `PlaceProvider` chuyển nguồn dữ liệu thành `PlaceSummary`/`PlaceDetail` cho API. Route công khai lấy kết quả qua provider, trừ `/plan`, `/suggest` và `/photos` dựa trên dữ liệu nội bộ. `/plan` trả 501 khi provider không phải `local`.

Các endpoint công khai chính ở `be/src/routes/public.ts`: `/api/health`, `/meta`, `/provinces`, `/provinces/:slug`, `/provinces/:slug/places`, `/places/search`, `/google/places/search`, `/google/photo`, `/places/:slug`, `/plan`, `/suggest`, `/photos`, `/media/:key` (ảnh trong R2). Endpoint Google chỉ bật khi server có key, không cache và có rate limit riêng; ảnh được tải qua server theo yêu cầu và không lưu trong `photos.json`. Dữ liệu local vẫn là nguồn mặc định. Schema Zod tại `be/src/domain/schemas.ts` và `be/src/services/planner.ts` là nguồn tham chiếu cho query và dữ liệu ghi.

`be/data/provinces.json` có 34 tỉnh/thành; `places.json` hiện có 6.175 địa điểm chưa kiểm chứng, mỗi tỉnh/thành có ít nhất một địa điểm kèm ảnh. `taxonomy.json` định nghĩa danh mục và tag. `photos.json` chứa URL, tên file trong R2 (`mediaKey`), tác giả, giấy phép và kiểu ảnh (`place` hoặc `topic`); `place-sources.json` lưu nguồn địa danh, tọa độ và ảnh cho 66 điểm mới. Quy trình tìm ứng viên theo tỉnh/tên và giới hạn nguồn nằm tại [DATA_SOURCES.md](DATA_SOURCES.md). Khi sửa dữ liệu, đọc [skill biên tập địa điểm](../skills/curate-places/SKILL.md).

## Ranh giới quan trọng

- Dữ liệu demo và địa điểm chưa xác minh không được index. `NEXT_PUBLIC_ALLOW_INDEXING` chỉ là công tắc toàn site; trang địa điểm còn cần `source=local`, `isDemo=false`, `verificationStatus=verified` theo `web/src/lib/format.ts`.
- Google provider không cho index và yêu cầu bản đồ cùng provider. Giao diện hiện ẩn MapLibre khi dữ liệu yêu cầu bản đồ Google; chưa có adapter Google Maps JS.
- Tọa độ GPS chính xác lưu trong `sessionStorage`; khi chọn làm nơi đi thì nằm cả trong chuyến đi ở `localStorage` (và trong tệp người dùng tự tải về). Backend nhận tọa độ đã làm tròn; middleware log chỉ ghi path, không ghi query string.
- `be/db/schema.sql` chưa được runtime sử dụng. Đừng nhầm nó với đường chạy mặc định `npm run dev`.
