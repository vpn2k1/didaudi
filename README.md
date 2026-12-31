# ĐiĐâuĐi – xếp chuyến đi trong ngày về kịp giờ

Cho biết bạn rảnh từ mấy giờ đến mấy giờ, website xếp một chuyến về kịp. Vẫn tìm được quán ăn, cà phê, điểm du lịch, vui chơi theo vị trí người dùng hoặc theo tỉnh/thành.

Cho người bảo trì: [sơ đồ kiến trúc](docs/ARCHITECTURE.md), [hướng dẫn cho agent](AGENTS.md), [skill backend](skills/maintain-be/SKILL.md) và [skill biên tập địa điểm](skills/curate-places/SKILL.md).

> ⚠️ Dữ liệu hiện tại là **dữ liệu minh họa** (140 địa điểm, có ít nhất một địa điểm kèm ảnh ở mỗi tỉnh/thành trong 34 tỉnh/thành). Các địa điểm mới chỉ là điểm khởi đầu cho từng tỉnh, chưa phải danh bạ du lịch đầy đủ. **Không có** rating, giá hay giờ mở cửa bịa đặt. Toàn bộ được gắn nhãn "Dữ liệu minh họa" và **không cho index**.

## Cấu trúc

```
vn-food-travel-map/
├── be/                    Backend API – Cloudflare Workers (Hono) + D1 + R2 (dev: port 4000)
│   ├── data/              provinces.json (34 tỉnh/thành), taxonomy.json, places.json
│   ├── db/schema.sql      Schema PostgreSQL + PostGIS cho giai đoạn sau (chưa dùng)
│   ├── scripts/verify-osm.mjs   Đối chiếu tọa độ với OpenStreetMap
│   ├── src/
│   │   ├── providers/     PlaceProvider interface · LocalPlaceProvider · GooglePlacesProvider
│   │   ├── repositories/  PlaceRepository interface · JSON file repository
│   │   ├── services/      Tìm kiếm, lọc, xếp hạng
│   │   └── routes/        API công khai (chỉ đọc)
│   └── test/              Vitest + Supertest
├── web/                   Frontend – Next.js 15 (App Router) + React 19 + Tailwind 4 (port 3000)
│   ├── src/app/           Trang: / · /goi-y · /chuyen-di · /da-luu · /[tinh] · /dia-diem/[slug] · /tinh-thanh · /mien-phi-1-1 · sitemap · robots
│   ├── src/components/    ExploreView, MapView (MapLibre/Mapbox), PlaceCard, trip/…
│   ├── src/lib/           api, trip (tính giờ), tripStore (lưu trên máy), geo, format, types
│   └── test/              Vitest
└── app/                   App mobile – Expo (React Native) + Expo Router, gọi chung API be/ (`npm run dev:app`)
```

## Chạy local

Yêu cầu Node ≥ 20.12.

```bash
npm run install:all
cp be/.dev.vars.example be/.dev.vars  # tùy chọn: GOOGLE_PLACES_API_KEY
cp web/.env.example web/.env.local  # tùy chọn: mặc định đã chạy được
npm run dev
```

Mở http://localhost:3000. API ở http://localhost:4000/api (`wrangler dev`, D1 local trong `be/.wrangler/`, không cần tài khoản Cloudflare). Mỗi lần `npm run dev`, `be` tự chạy migration và nạp lại `be/data/places.json` vào D1 local (`npm --prefix be run db:local`). Trình duyệt luôn gọi `/api` qua proxy của Next.js, không gọi trực tiếp backend.

| Lệnh (ở thư mục gốc) | Việc |
|---|---|
| `npm run dev` | Chạy backend + web |
| `npm run check` | typecheck → lint → test → build (chạy trước khi deploy) |
| `npm test` | Test backend + web |
| `npm run verify` | Báo cáo đối chiếu tọa độ với OpenStreetMap |
| `node be/scripts/fetch-photos.mjs` | Lấy ảnh Wikimedia Commons (có ghi công) |
| `node be/scripts/import-province-landmarks.mjs` | Xem trước gợi ý địa danh/ảnh cho các tỉnh còn trống; chỉ ghi khi thêm `--apply` sau khi duyệt |
| `node be/scripts/curate-province-landmarks.mjs` | Xem trước ảnh/giấy phép của các địa danh tỉnh đã đối chiếu thủ công; `--apply` mới ghi file |

## Biến môi trường

**`be/.dev.vars`** (local) hoặc `wrangler secret put` (production); `PLACES_PROVIDER`/`NODE_ENV` đặt trong `be/wrangler.toml`:

| Biến | Bắt buộc | Mô tả |
|---|---|---|
| `PLACES_PROVIDER` | – | `local` (mặc định) hoặc `google` |
| `GOOGLE_PLACES_API_KEY` | khi dùng tìm kiếm Google | Server key của Places API (New) |

Khi đặt `GOOGLE_PLACES_API_KEY` nhưng giữ `PLACES_PROVIDER=local`, trang tìm kiếm vẫn dùng danh bạ minh họa và hiện nút **Xem kết quả Google Maps tại đây**. Nút này chỉ gọi Google Places khi người dùng bấm; mỗi lần tối đa 20 kết quả kèm ảnh đầu tiên nếu có, tác giả và liên kết Google Maps. Ảnh tải theo yêu cầu qua server, không lộ key và không lưu vào `places.json` hay `photos.json`. Không có key, liên kết **Tìm thêm trên Google Maps** vẫn mở đúng truy vấn tên/tỉnh trực tiếp trên Google Maps. Xem [nguồn dữ liệu](docs/DATA_SOURCES.md).

**`web/.env.local`** (biến `NEXT_PUBLIC_*` sẽ lộ ra trình duyệt):

| Biến | Mô tả |
|---|---|
| `BACKEND_URL` | URL backend, chỉ dùng ở server Next.js |
| `NEXT_PUBLIC_SITE_URL` | URL công khai (canonical, sitemap) |
| `NEXT_PUBLIC_ALLOW_INDEXING` | `true` mới cho index. Mặc định `false` |
| `NEXT_PUBLIC_MAP_PROVIDER` | `maplibre` (mặc định) · `mapbox` · `none` (ẩn bản đồ, chỉ dùng danh sách) |
| `NEXT_PUBLIC_MAP_STYLE_URL` | Style MapLibre. Mặc định OpenFreeMap |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Public token `pk.*`, có giới hạn URL |

## Tính năng đã có

### Xếp chuyến trong ngày
Trang chủ hỏi giờ đi và giờ phải về, rồi xếp chuyến kịp giờ. Đặc tả: [SPEC-V2.md](docs/didaudi/SPEC-V2.md); đã làm pha 1, **chưa làm** pha 2 (màn "Đang đi" và chia sẻ).

| Màn | Route | Việc |
|---|---|---|
| Khám phá | `/` | Chọn ngày, giờ đi, giờ phải về, nhu cầu, nơi đi, phương tiện, số người |
| Chọn chuyến | `/goi-y?intent=…` | Tối đa 3 chuyến kèm giờ về; không có thì gợi ý giờ về sớm nhất |
| Lịch | `/chuyen-di/[id]` | Sửa điểm, giờ hẹn, số phút đi đường; gợi ý cách về kịp |
| Thêm điểm | `/chuyen-di/[id]/them-diem` | Xem giờ về mới trước khi xác nhận |
| Bản đồ, Chi phí | `/chuyen-di/[id]/ban-do`, `/chi-phi` | Ghim ghi giờ tới; tiền mỗi người góp theo giá người dùng nhập |
| Miễn phí 1/1/2027 | `/mien-phi-1-1` | 17 điểm miễn vé ở Hà Nội, 5 lộ trình tạo thành chuyến; banner và nút tạo chuyến tự ẩn sau ngày này |
| Chuyến đi, Đã lưu | `/chuyen-di`, `/da-luu` | Chỉ lưu trên máy (`localStorage`), không có tài khoản |

- API (`be/src/services/planner.ts`) chọn các cụm địa điểm; **giờ về tính trên máy** ở `web/src/lib/trip.ts`.
- Thời gian đi là ước tính từ khoảng cách và tốc độ **giả định, chưa đo**. Phải đối chiếu chặng thật trước khi phát hành (mục 6.1 của đặc tả).
- Ô nhập nơi đi gợi ý tỉnh/thành, khu vực và địa điểm có trong dữ liệu. Không gọi dịch vụ geocoding bên ngoài.
- **Mức giá (`priceLevel` 0–4)** là ước lượng cho dữ liệu demo, chỉ dùng để lọc và luôn ghi "ước tính".

### Ảnh địa điểm
- Ảnh thật lấy từ **Wikimedia Commons** (giấy phép tự do) qua API chính thức, bằng script `be/scripts/fetch-photos.mjs`. Kết quả lưu ở `be/data/photos.json` kèm **tác giả + giấy phép**, hiển thị ghi công trên từng ảnh.
- Hiện có 2.669/6.175 địa điểm có ảnh: 448 ảnh đúng địa điểm, 2.221 ảnh **món ăn/chủ đề**, được ghi rõ "ảnh minh họa" và không trình bày như ảnh của quán. Các điểm chưa có ảnh (nơi lưu trú, quán không rõ món) dùng ảnh vẽ dự phòng (`web/public/illustrations`), có ghi "Ảnh vẽ". Trang tỉnh/thành và các thẻ địa điểm hiển thị tác giả, giấy phép, liên kết nguồn ngay dưới ảnh.
- Nguồn địa danh, tọa độ và ảnh của 66 điểm mới được lưu riêng tại `be/data/place-sources.json`. Ảnh dùng URL thumbnail của Commons, không tải về kho dữ liệu. Một số tọa độ là tâm địa danh rộng (đảo, hồ, vườn quốc gia), cần kiểm tra lối vào trước khi đi. Xem [quy trình mở rộng dữ liệu](docs/DATA_SOURCES.md) để tìm theo tên/tỉnh và rà ảnh/giấy phép trước khi thêm.
- **Không** lấy ảnh từ Google Maps bằng cách tải/cào (vi phạm điều khoản, ảnh thuộc bản quyền người đăng). Muốn dùng ảnh Google: tích hợp **Places API (New) – Place Photos** ở server (cần key, tính phí theo lượt, phải hiển thị tên tác giả theo `authorAttributions`, không lưu ảnh), và lưu ý điều khoản không cho hiển thị nội dung Places cạnh bản đồ không phải Google.
- Duyệt ảnh: chạy `node be/scripts/fetch-photos.mjs`, xem bảng báo cáo, sửa hoặc xóa mục sai trong `photos.json`. Đặt `"locked": true` để giữ ảnh đã duyệt. `--force` lấy lại tất cả, `--only=id1,id2` chỉ lấy các điểm chỉ định.

### Khám phá

- **Tìm kiếm cả nước (`/tinh-thanh`):**
  - Tìm theo tên, món, thẻ, tỉnh/thành, gõ không dấu được ("bien da nang" ra "Bãi biển Mỹ Khê"). Có debounce, từ khóa giữ trên URL.
  - 5 danh mục: Ăn uống, Cà phê, Du lịch, Vui chơi, Lưu trú.
  - Bộ lọc nhanh "Gần tôi". Các chip "Đánh giá cao", "Giá rẻ", "Đang mở cửa" **chỉ hiện khi dữ liệu có**.
  - Sắp xếp theo phù hợp nhất, gần nhất, đánh giá cao (khi provider hỗ trợ).
  - Phân trang "Xem thêm", mục "Được biên tập chọn".
  - Đủ các trạng thái: skeleton, lỗi kèm nút thử lại, kết quả rỗng kèm gợi ý hành động.
- **Vị trí:**
  - Chỉ xin quyền khi bấm "Tìm quanh tôi". Bán kính mặc định 5 km, đổi được 1–20 km.
  - Xử lý đủ các trường hợp: từ chối quyền (chuyển focus sang ô chọn tỉnh), timeout, không hỗ trợ, không phải HTTPS.
  - **Vị trí chính xác chỉ ở trên máy người dùng.** Server chỉ nhận tọa độ làm tròn khoảng 1 km. Khoảng cách tính ở client, backend không ghi query string vào log.
- **Bản đồ:**
  - Marker theo danh mục, đồng bộ hai chiều với danh sách (hover, chọn).
  - Chọn marker hiện thẻ tóm tắt với nút Chi tiết, Google Maps, Chỉ đường.
  - Desktop xem song song danh sách và bản đồ. Mobile có thanh chuyển Danh sách/Bản đồ.
  - Có fallback khi chưa cấu hình, khi lỗi WebGL/style, hoặc khi dữ liệu Google bắt buộc phải hiển thị trên bản đồ Google.
  - Nhãn bản đồ hiển thị tên tiếng Việt.
- **Trang chi tiết:** danh mục, địa chỉ, tọa độ, mô tả. Giá, giờ mở cửa, website, điện thoại và rating chỉ hiện khi có dữ liệu. Có trạng thái xác minh, nguồn/attribution, link tới đối tượng OSM, nút "Mở trên Google Maps" và "Chỉ đường", cùng mục địa điểm gần đó.
- **Trang tỉnh/thành:** `/ha-noi`, `/da-nang`, `/ninh-binh`… cho cả 34 đơn vị, lấy từ `data/provinces.json`. Có metadata và canonical riêng. Cả 34 trang hiện có ít nhất một địa điểm kèm ảnh; dữ liệu minh họa vẫn `noindex`.
- **SEO:**
  - Metadata theo trang, canonical, `sitemap.xml`, `robots.txt`.
  - Chỉ index trang địa điểm `verified` và không phải demo. Trang tỉnh cần ít nhất 3 địa điểm như vậy.
  - Khi `NEXT_PUBLIC_ALLOW_INDEXING=false`, chặn toàn bộ.
- **Bảo mật:**
  - Helmet, security headers (`X-Frame-Options`, `Permissions-Policy: geolocation=(self)`…).
  - Rate limit API tìm kiếm 120/phút/IP. Giới hạn bán kính tối đa 50 km và page size tối đa 50.
  - Link website chỉ chấp nhận `http(s)` để chặn XSS qua `javascript:`.

## Kiến trúc dữ liệu

- `PlaceProvider` (`be/src/providers/PlaceProvider.ts`) là interface để UI không phụ thuộc nguồn dữ liệu.
  - `LocalPlaceProvider`: dữ liệu nội bộ, biên tập trong `be/data/places.json`. Ở local chạy với dữ liệu minh họa nên không cần API key; đây chính là "MockPlaceProvider" trong đặc tả.
  - `GooglePlacesProvider`: Places API (New), **chỉ chạy ở server**. Lấy thông tin và ảnh đầu tiên khi tìm; ảnh đi qua endpoint server để giữ kín key, hiển thị tác giả và nguồn Google Maps. Không lấy reviews, không cache hay lưu nội dung Google. Timeout 8 giây, retry 1 lần cho tìm kiếm; báo `requiresProviderMap` và `indexable: false`. Có unit test với fetch giả lập; **chưa chạy với key thật**.
- `PlaceRepository` (chỉ đọc): `D1PlaceRepository` đọc D1, nạp từ `be/data/places.json` và `photos.json` bằng `scripts/seed-d1.ts`. Không có API ghi; sửa dữ liệu bằng cách sửa JSON rồi seed lại.
- **Xếp hạng giải thích được:**
  - Khớp từ khóa: tên > thẻ/danh mục > địa chỉ/mô tả. Có ưu tiên khớp đúng thẻ và đúng dấu để phân biệt "phở" với "phố".
  - Cộng thêm điểm khoảng cách, trạng thái xác minh, "biên tập chọn".
  - Rating của Google được làm mượt theo kiểu Bayesian để tránh thiên lệch, không dùng rating đơn lẻ.
  - Nhãn "Gần bạn" (≤ 1 km), "Khớp tìm kiếm", "Được biên tập chọn" đều dựa trên tiêu chí thật.
- **Giờ mở cửa:** tính theo `Asia/Ho_Chi_Minh`, hỗ trợ mở qua đêm. Dữ liệu xác minh quá 180 ngày sẽ bị coi là "không rõ", không báo "đang mở".

### Độ chính xác tọa độ

52/140 địa điểm đã đối chiếu với OpenStreetMap (`verificationStatus: coordinates_checked`). 88 điểm còn lại là `unverified`, marker viền nét đứt. Các điểm mới có liên kết nguồn tọa độ nhưng vẫn giữ `unverified` cho đến khi được kiểm tra theo quy trình xác minh.

Quy trình bổ sung:

1. Chạy `npm --prefix be run verify -- --province=<slug>` để xem báo cáo.
2. **Đọc từng dòng.** Có những khớp nhầm như "Tam Cốc Mart" hay chùa Mỹ Khê.
3. Chạy `npm --prefix be run verify:apply -- --ids=a,b,c` để chỉ ghi các điểm đã duyệt.

## Deploy (chưa thực hiện)

- **web/** lên Vercel (hoặc Node host bất kỳ): `npm run build`, rồi `npm start`. Đặt `BACKEND_URL`, `NEXT_PUBLIC_SITE_URL`. Gói Hobby của Vercel không cho dùng thương mại.
- **be/** cần host Node chạy liên tục **có ổ đĩa bền vững**, vì đang lưu file JSON (Render, Fly.io, Railway, VPS…). Không dùng được serverless cho tới khi chuyển sang Postgres.
- Bật HTTPS (bắt buộc cho định vị), đặt `NODE_ENV=production` (để cookie có cờ `Secure`), và .

## Trước khi public: API key và chi phí ước tính

Giá tham khảo tại thời điểm viết; **kiểm tra lại bảng giá hiện hành** trước khi quyết định.

| Hạng mục | Cần gì | Chi phí ước tính |
|---|---|---|
| Tên miền | – | ~300k–800k đ/năm |
| Hosting web | Vercel Pro hoặc tương đương | ~20 USD/tháng (Hobby không cho thương mại) |
| Hosting backend | Node chạy liên tục + ổ đĩa (sau này + Postgres) | ~5–25 USD/tháng |
| Tile bản đồ | OpenFreeMap: miễn phí, không có SLA. Production nên dùng **MapTiler** (key giới hạn domain), Mapbox, hoặc tự host | 0 → ~25 USD+/tháng tùy lưu lượng |
| Google Places (tùy chọn) | Google Cloud project, bật Places API (New), **server key** giới hạn API + IP, bật billing + **budget alert + quota** | Có hạn mức miễn phí theo từng SKU mỗi tháng. Rating/giờ mở cửa thuộc SKU Enterprise, khoảng 20–40 USD / 1.000 request sau hạn mức. 10.000 lượt tìm kiếm/tháng có thể tốn vài trăm USD |

## Còn thiếu và bước tiếp theo

1. **Dữ liệu thật:** xác minh thực địa, đổi `isDemo=false`, `verificationStatus=verified`, bổ sung giá/giờ mở cửa đã kiểm chứng và ảnh có quyền sử dụng. Khi đó mới bật `NEXT_PUBLIC_ALLOW_INDEXING=true`.
2. **PostgreSQL + PostGIS:** viết `PostgresPlaceRepository` theo `db/schema.sql`, dùng `ST_DWithin`. Cần thiết trước khi dữ liệu lớn.
3. **Google:** nếu bật provider Google cần adapter bản đồ Google Maps JS (vì điều khoản cấm hiển thị dữ liệu Places trên bản đồ khác) và rà lại điều khoản mới nhất.
5. **E2E test** (Playwright) và kiểm tra a11y tự động (axe). Hiện mới kiểm tra thủ công trên trình duyệt.
6. Thể hiện Hoàng Sa, Trường Sa: style bản đồ tự host hoặc Mapbox Studio để kiểm soát nhãn.
7. Mã tỉnh trong `provinces.json` là mã nội bộ. Cần đối chiếu mã hành chính chính thức nếu tích hợp hệ thống khác.


## Cloudflare (be/)

Đã tạo trên account `didaudi`: Worker `didaudi-api`, D1 `didaudi`, R2 `didaudi-media` (binding `MEDIA`), chứa bản sao ảnh Wikimedia, phục vụ qua `/api/media/<tên file>`. `be/wrangler.toml` chứa `account_id` và `database_id`.

```bash
cd be
npx wrangler d1 migrations apply didaudi --remote   # migration; chạy trước seed, deploy Worker sau cùng
node scripts/upload-media.mjs --cache=<thư mục> --apply   # khi có ảnh mới: chép sang R2, ghi mediaKey vào photos.json
npm run seed:sql && npx wrangler d1 execute didaudi --remote --file .seed.sql   # đồng bộ D1 theo places.json và photos.json (xóa rồi nạp lại)
npx wrangler secret put GOOGLE_PLACES_API_KEY       # tùy chọn
npm run deploy
```
Web trỏ `BACKEND_URL` tới URL Worker (`https://didaudi-api.<subdomain>.workers.dev`). `/v1/*` là bí danh của `/api/*` cho app mobile.
Ảnh có `mediaKey` lấy từ `MEDIA_BASE_URL` (`be/wrangler.toml`); ảnh chưa có thì dùng link Wikimedia. Mỗi ảnh tải lần đầu tính một lượt gọi Worker.
Giới hạn: rate limit đếm theo từng isolate (không chia sẻ toàn cầu); tìm từ khóa trên cả nước quét hết bảng trong D1 (tính vào hạn mức số dòng đọc); đổi sang FTS5 khi vượt vài chục nghìn điểm.
