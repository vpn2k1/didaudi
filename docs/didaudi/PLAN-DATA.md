# Plan dữ liệu: điểm đến 34 tỉnh, thành kèm giá

Lập ngày 24/12/2026. Đây là kế hoạch, chưa thực hiện bước nào.

## 1. Kết luận

- **Không crawl Booking, Agoda, Google Maps, TikTok để chép vào DB.** Điều khoản Booking, Google và TikTok cấm rõ. Mỗi nguồn có đường dùng khác, xem mục 3.
- **Mở rộng danh sách** bằng nguồn được phép lưu: Overture Maps, Foursquare OS Places, OpenStreetMap, Wikidata.
- **Giá lưu trong DB** lấy từ nơi công bố chính thức (biểu phí của tỉnh, ban quản lý, website của chính cơ sở), luôn kèm link nguồn và ngày kiểm tra.
- **Giá phòng** thay đổi theo ngày, nên hiện trực tiếp từ đối tác hoặc dẫn link, không lưu.

## 2. 34 tỉnh, thành và dữ liệu đang có

Từ 20/9/2026 cả nước có **9 thành phố trực thuộc trung ương (in đậm) và 25 tỉnh**. Ba thành phố mới: Đồng Nai (30/4/2026), Quảng Ninh (1/9/2026), Bắc Ninh (20/9/2026). `be/data/provinces.json` còn ghi ba nơi này là tỉnh, cần sửa.

"Mục tiêu" là số điểm tối thiểu đề xuất, không phải số đã khảo sát được.

| # | Tỉnh, thành | Gộp từ | Đang có | Du lịch, vui chơi | Ăn uống, cà phê | Lưu trú | Ảnh thật | Đợt | Mục tiêu |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Hà Nội** | giữ nguyên | 267 | 102 | 117 | 48 | 71 | 1 | 300 |
| 2 | **TP. Hồ Chí Minh** | TP.HCM, Bình Dương, Bà Rịa – Vũng Tàu | 213 | 77 | 88 | 48 | 58 | 1 | 300 |
| 3 | **Hải Phòng** | Hải Phòng, Hải Dương | 105 | 37 | 44 | 24 | 7 | 3 | 150 |
| 4 | **Đà Nẵng** | Đà Nẵng, Quảng Nam | 222 | 84 | 90 | 48 | 34 | 1 | 300 |
| 5 | **Cần Thơ** | Cần Thơ, Sóc Trăng, Hậu Giang | 93 | 25 | 44 | 24 | 3 | 3 | 150 |
| 6 | **Huế** | giữ nguyên | 202 | 66 | 88 | 48 | 23 | 1 | 300 |
| 7 | **Đồng Nai** | Đồng Nai, Bình Phước | 92 | 26 | 44 | 22 | 5 | 3 | 150 |
| 8 | **Quảng Ninh** | giữ nguyên | 100 | 36 | 42 | 22 | 7 | 1 | 300 |
| 9 | **Bắc Ninh** | Bắc Ninh, Bắc Giang | 108 | 40 | 44 | 24 | 6 | 3 | 150 |
| 10 | Cao Bằng | giữ nguyên | 76 | 28 | 25 | 23 | 4 | 2 | 100 |
| 11 | Điện Biên | giữ nguyên | 22 | 10 | 9 | 3 | 1 | 2 | 100 |
| 12 | Lai Châu | giữ nguyên | 24 | 19 | 3 | 2 | 3 | 2 | 100 |
| 13 | Sơn La | giữ nguyên | 30 | 10 | 13 | 7 | 1 | 2 | 100 |
| 14 | Lạng Sơn | giữ nguyên | 33 | 10 | 13 | 10 | 3 | 2 | 100 |
| 15 | Thanh Hóa | giữ nguyên | 85 | 35 | 26 | 24 | 4 | 3 | 150 |
| 16 | Nghệ An | giữ nguyên | 47 | 15 | 21 | 11 | 1 | 2 | 100 |
| 17 | Hà Tĩnh | giữ nguyên | 56 | 18 | 28 | 10 | 1 | 2 | 100 |
| 18 | Tuyên Quang | Tuyên Quang, Hà Giang | 97 | 29 | 44 | 24 | 3 | 2 | 200 |
| 19 | Lào Cai | Lào Cai, Yên Bái | 98 | 30 | 44 | 24 | 7 | 1 | 300 |
| 20 | Thái Nguyên | Thái Nguyên, Bắc Kạn | 65 | 19 | 27 | 19 | 2 | 2 | 100 |
| 21 | Phú Thọ | Phú Thọ, Vĩnh Phúc, Hòa Bình | 84 | 31 | 29 | 24 | 3 | 3 | 150 |
| 22 | Hưng Yên | Hưng Yên, Thái Bình | 73 | 24 | 44 | 5 | 3 | 2 | 100 |
| 23 | Ninh Bình | Ninh Bình, Hà Nam, Nam Định | 112 | 44 | 44 | 24 | 19 | 1 | 300 |
| 24 | Quảng Trị | Quảng Trị, Quảng Bình | 107 | 39 | 44 | 24 | 13 | 3 | 150 |
| 25 | Quảng Ngãi | Quảng Ngãi, Kon Tum | 95 | 29 | 44 | 22 | 3 | 3 | 150 |
| 26 | Gia Lai | Gia Lai, Bình Định | 105 | 37 | 44 | 24 | 11 | 3 | 150 |
| 27 | Khánh Hòa | Khánh Hòa, Ninh Thuận | 181 | 45 | 88 | 48 | 15 | 1 | 300 |
| 28 | Lâm Đồng | Lâm Đồng, Đắk Nông, Bình Thuận | 207 | 71 | 88 | 48 | 33 | 1 | 300 |
| 29 | Đắk Lắk | Đắk Lắk, Phú Yên | 108 | 40 | 44 | 24 | 6 | 3 | 150 |
| 30 | Tây Ninh | Tây Ninh, Long An | 85 | 27 | 43 | 15 | 2 | 3 | 150 |
| 31 | Vĩnh Long | Vĩnh Long, Bến Tre, Trà Vinh | 89 | 23 | 44 | 22 | 2 | 3 | 150 |
| 32 | Đồng Tháp | Đồng Tháp, Tiền Giang | 105 | 37 | 44 | 24 | 8 | 3 | 150 |
| 33 | An Giang | An Giang, Kiên Giang | 109 | 41 | 44 | 24 | 12 | 1 | 300 |
| 34 | Cà Mau | Cà Mau, Bạc Liêu | 30 | 14 | 11 | 5 | 4 | 2 | 100 |
| | **Tổng** | | **3.525** | **1.218** | **1.509** | **798** | **378** | | **6.150** |

Khoảng trống lớn nhất:

- **Giá:** 0 điểm có giá cụ thể; 74 điểm chỉ có mức giá ước tính.
- **Giờ mở cửa:** 0 điểm.
- **Chụp ảnh:** 4 điểm có thẻ `song-ao` hoặc `view-ho`.
- **Quá mỏng:** Điện Biên, Lai Châu, Sơn La, Lạng Sơn, Cà Mau đều dưới 35 điểm.

**Thứ tự làm:** đợt 1 là 10 nơi khách đi nhiều; đợt 2 là 11 nơi đang mỏng hoặc có điểm du lịch lớn chưa phủ đủ (như Hà Giang cũ); đợt 3 là 13 nơi còn lại.

## 3. Dùng từng nguồn thế nào

| Nguồn | Điều khoản | Cách dùng đề xuất | Lưu vào DB |
| --- | --- | --- | --- |
| Booking.com | [Cấm](https://www.booking.com/content/terms.en-gb.html) thu thập tự động, kể cả phi thương mại | Link tìm kiếm ngay; xin [Demand API](https://developers.booking.com/demand/docs/getting-started/prerequisites) sau (cần hợp đồng Managed Affiliate) | Chỉ link |
| Agoda | Chưa đọc được điều khoản cho khách; [nội dung thuộc Agoda](https://partners.agoda.com/Content/pdf/Agoda_OnlineAffiliateAgreement.pdf), dùng qua chương trình đối tác | Đăng ký affiliate, hiện giá qua API khi được duyệt | Chỉ link hoặc mã khách sạn, theo hợp đồng |
| Google Maps | [Cấm](https://cloud.google.com/maps-platform/terms) chép tên, địa chỉ, đánh giá và cấm lưu đệm; [`place_id` được lưu](https://developers.google.com/maps/documentation/places/web-service/policies) | Nút "Xem trên Google Maps"; hoặc gọi API lúc người dùng xem, có ghi công. Kết quả trên bản đồ phải dùng bản đồ Google | Chỉ `place_id` |
| TikTok | [Cấm](https://www.tiktok.com/legal/page/row/terms-of-service/en) thu thập bằng tay lẫn tự động; [Research API không cho thương mại](https://developers.tiktok.com/docs/en/research-api-faq) | Người biên tập xem để biết nơi đang được chú ý, kiểm chứng ở nguồn khác; nhúng video bằng [oEmbed](https://developers.tiktok.com/doc/embed-videos/) | Link video |
| [Overture Maps](https://docs.overturemaps.org/guides/places) | CDLA Permissive 2.0, Apache 2.0, CC0 theo từng bản ghi | **Nguồn mở rộng chính**: quán, lưu trú, điểm tham quan | Có |
| [Foursquare OS Places](https://docs.foursquare.com/data-products/docs/access-fsq-os-places) | Apache 2.0, cần tạo tài khoản lấy token | Bổ sung khi Overture thiếu (Overture đã gồm một phần Foursquare) | Có |
| OpenStreetMap | ODbL: ghi công, chia sẻ lại cùng giấy phép | Đang dùng; lấy thêm điểm ngắm cảnh, giờ mở cửa | Có |
| Wikidata, Commons | CC0; ảnh theo giấy phép từng file | Đang dùng; ảnh thật của địa điểm | Có |
| Biểu phí của HĐND, UBND tỉnh, ban quản lý | Văn bản công khai | **Nguồn chính cho giá vé** | Có, kèm link và ngày |
| Website của chính cơ sở | Theo `robots.txt` và điều khoản từng trang | Đọc giá, giờ mở cửa công bố; 359 nơi lưu trú đã có website | Có, kèm link và ngày |

Không thu thập tên người đánh giá, bình luận, ảnh đại diện hay số điện thoại cá nhân (Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15).

## 4. Giá: lấy được gì

| Loại | Đơn vị | Nguồn | Khả năng phủ |
| --- | --- | --- | --- |
| Vé tham quan, vui chơi | mỗi vé người lớn | Biểu phí của tỉnh, trang ban quản lý | Cao với di tích, khu du lịch lớn |
| Ăn uống, cà phê | mỗi người | Website, thực đơn quán tự đăng; người dùng góp | Thấp, đa số quán nhỏ không có web |
| Lưu trú | mỗi đêm | Hiện trực tiếp từ Agoda, Booking khi có hợp đồng; trước đó dẫn link | Không lưu trong DB |
| Chụp ảnh | mỗi vé hoặc miễn phí | Như vé tham quan | Trung bình |

Quy tắc:

- Không có nguồn thì hiện "Chưa rõ giá", không đoán.
- Giá quá 180 ngày chưa kiểm tra lại thì hiện "Giá có thể đã đổi".
- Blog du lịch chỉ dùng để dò, không làm nguồn giá.

## 5. Các bước

### Bước 0. Dọn dữ liệu hiện có
- Sửa Đồng Nai, Quảng Ninh, Bắc Ninh thành `city`.
- Gỡ nơi không phải điểm đến ("Sàn gỗ Nguyễn Kim", "Tinh Dầu Lợi An"…) và thêm vào `import-exclusions.json`.
- **Xong khi:** danh sách tỉnh khớp mục 2, test đạt.

### Bước 1. Mở rộng cấu trúc dữ liệu
- `priceMin`, `priceMax` đã có. Thêm `priceUnit` (`person`, `ticket`, `night`), `priceSourceUrl`, `priceCheckedAt`; có giá thì bắt buộc đủ cả ba.
- Thêm nguồn `overture` vào `providerRefs`, thêm `links` (Google Maps, Booking, Agoda, TikTok).
- Dùng lại thẻ `song-ao` ("Chụp ảnh") và thêm bộ lọc, không tạo loại mới.
- Sửa đồng bộ schema API, provider, kiểu dữ liệu web.
- **Xong khi:** web hiện giá kèm nguồn và ngày; bản ghi có giá thiếu nguồn bị test chặn.

### Bước 2. Làm thử 2 nơi: Đà Nẵng và Điện Biên
- Một nơi dày, một nơi mỏng. Tải Overture theo khung tọa độ, ghép với dữ liệu cũ, bỏ trùng theo tên và khoảng cách.
- Soát tay 100 bản ghi mới mỗi nơi (hoặc tất cả nếu ít hơn).
- **Kết quả (24/12/2026):** nhập 165 nơi: Đà Nẵng 222 → 329, Điện Biên 22 → 79. Trước khi soát tay, bộ lọc đúng khoảng 94% với quán và chỗ ở, khoảng 2/3 với điểm tham quan; các mục sai đã bị loại. Vì vậy điểm tham quan nay chỉ nhập khi đã duyệt tay. Soát dựa trên tên, địa chỉ, tọa độ, chưa đi thực tế. Có 16 nơi ở Đà Nẵng có giá vé từ cổng du lịch thành phố; Điện Biên chưa tìm được nguồn giá chính thức.
- **Xong khi:** ít nhất 95% mẫu là nơi có thật, đúng loại, không trùng. Không đạt thì siết bộ lọc rồi thử lại, chưa chạy các tỉnh khác.

### Bước 3. Đổi cách tìm kiếm trước khi tăng dữ liệu
- API đang nạp toàn bộ địa điểm vào bộ nhớ; với 3.525 điểm, vài lần gọi thử đã mất gần 2 giây.
- Lọc tỉnh, loại, từ khóa bằng SQL và chỉ mục trong D1; chuyển ảnh từ `photos.json` trong mã Worker vào D1.
- **Kết quả (25/12/2026):** đã lên bản thật. Với 3.679 điểm, 95% lần gọi dưới 0,35 giây (trước là 0,93), tính cả đường truyền. Mức 6.150 điểm mới đo trên máy (dưới 0,03 giây), cần đo lại trên bản thật khi dữ liệu tăng.
- **Xong khi:** với 6.150 điểm, tìm kiếm dưới 500 ms ở 95% lần gọi.

### Bước 4. Chạy theo đợt 1, 2, 3
Mỗi tỉnh làm đủ bốn việc:
1. Nhập điểm mới, bỏ trùng, soát mẫu.
2. Lập bảng giá vé từ biểu phí chính thức; đọc giá, giờ mở cửa trên website cơ sở.
3. Chọn điểm chụp ảnh: `tourism=viewpoint` trên OSM, nơi có nhiều ảnh Commons, rồi biên tập tay.
4. Tìm ảnh thật có giấy phép; xem từng ảnh trước khi dùng.

**Kết quả đợt 1 (25/12/2026):** thêm 1.212 nơi ở 9 tỉnh, thành; cả 10 nơi của đợt 1 có từ 298 đến 329 điểm.
- **Quán và chỗ ở (1.107 nơi):** đọc hết tên, loại 88 mục sai hoặc trùng. Chưa kiểm tra từng nơi có còn mở cửa không.
- **Điểm tham quan (105 nơi):** duyệt tay từ danh sách ứng viên; chưa xem hết phần còn lại.
- **Giá:** 41 nơi có giá kèm nguồn (25 nơi mới). Chưa đạt mức 60%. Còn thiếu: vé lẻ di tích Huế, Tam Cốc, Fansipan, Cát Cát, các thác ở Đà Lạt, Củ Chi, Bảo tàng Chứng tích Chiến tranh (trang chính thức lỗi hoặc không ghi giá, các nguồn khác không thống nhất).
- **Chụp ảnh:** mỗi tỉnh có ít nhất 8 điểm.
- **Ảnh thật:** mới thêm 5 ảnh đúng địa điểm, đã xem từng ảnh. Wikimedia Commons quá tải nên phần lớn điểm tham quan mới chưa tìm được; cần chạy lại.

**Kết quả đợt 2 (31/12/2026, đã lên bản thật):** thêm 549 nơi ở 11 tỉnh, tổng 5.440.
- **Số điểm:** 8 tỉnh đạt mục tiêu 100; Sơn La 99, Tuyên Quang 199 (mục tiêu 200). Điện Biên 82 và Lai Châu 57 không đạt: đã dùng hết những nơi qua được bộ lọc của cả OSM và Overture.
- **Soát:** đọc hết tên quán, chỗ ở; điểm tham quan từ Overture duyệt tay. Loại các trang Facebook ngành khác (vàng bạc, ngân hàng, trung tâm Anh ngữ…). Chưa kiểm tra từng nơi có còn mở cửa không.
- **Giá:** thêm 5 nơi (hang Lùng Khúy, thác Tiên, Bảo tàng Tân Trào, Bảo tàng Chiến thắng Điện Biên Phủ, rừng Trần Hưng Đạo miễn phí). Còn thiếu: cột cờ Lũng Cú, Dinh Vua Mèo (có trong Nghị quyết 39/2025 của Tuyên Quang nhưng chưa mở được bảng phí gốc); thác Bản Giốc, động Ngườm Ngao (nghị quyết mới năm 2026, chưa tìm được mức); Mũi Cà Mau (chỉ có bản dự thảo); hồ Ba Bể, Tam Thanh, Nhà tù Sơn La (nguồn không thống nhất hoặc không mở được).
- **Giờ mở cửa:** 4 điểm di tích Điện Biên Phủ.
- **Chụp ảnh:** mỗi tỉnh có ít nhất 5 điểm.
- **Ảnh thật:** thêm 8 ảnh đúng địa điểm, đã xem từng ảnh. Đã tìm trên Commons cho mọi điểm tham quan còn thiếu ảnh (trừ chợ) ở 11 tỉnh; 17 ảnh khớp tên nhưng sai nơi đã bỏ. Nên không chạy `fetch-photos.mjs` rồi dùng thẳng kết quả.

**Kết quả đợt 3 (31/12/2026, đã lên bản thật, trừ 51 ảnh mới):** thêm 730 nơi ở 13 tỉnh, thành; mỗi nơi có từ 150 đến 156 điểm.
- **Nguồn:** 101 nơi từ OSM/Wikidata, 629 từ Overture. Quán và chỗ ở lấy từ Overture vì phần còn lại trên OSM phần lớn thiếu địa chỉ.
- **Soát:** đọc hết tên quán, chỗ ở; điểm tham quan duyệt tay. Đã bù các điểm nổi tiếng bộ lọc bỏ sót (Gành Đá Đĩa, Kỳ Co, Eo Gió, Địa đạo Vịnh Mốc, La Vang, Đồ Sơn, Kiếp Bạc…), dùng tọa độ OSM khi Overture ghim lệch. Chưa kiểm tra từng nơi có còn mở cửa không.
- **Chưa thêm vì các nguồn ghim khác nhau:** bãi biển Hải Tiến, Sun World Sầm Sơn, bãi biển Sa Huỳnh, Chùa Chén Kiểu, Đền Cao An Phụ, Thiền viện Trúc Lâm Hàm Rồng, Đền Chúa Thác Bờ.
- **Giá:** thêm 16 nơi (Cát Bà, Côn Sơn – Kiếp Bạc, Phong Nha, Thiên Đường, Thành Nhà Hồ, Lam Kinh, Gành Đá Đĩa…). Còn thiếu: Núi Bà Đen (bảng giá hết hạn 31/12/2026), Yok Đôn, Tràm Chim, Tam Đảo, Đền Hùng, Lý Sơn, Bảo tàng Quang Trung, Tháp Đôi, Tháp Bánh Ít (nguồn không thống nhất, đã cũ hoặc không mở được).
- **Giờ mở cửa:** Bảo tàng Đồng Tháp và Bảo tàng Tiền Giang.
- **Chụp ảnh:** mỗi tỉnh có ít nhất 6 điểm.
- **Ảnh thật:** thêm 57 ảnh đúng địa điểm, đã xem từng ảnh: 6 ảnh nhà thờ chính tòa và 51 ảnh đại diện bài Wikipedia tiếng Việt cùng tên (24 ảnh sai nơi, trùng hoặc không hợp đã bỏ). Máy tìm kiếm của Wikimedia Commons quá tải nên chưa tìm được theo tên; phần lớn điểm tham quan mới vẫn thiếu ảnh.

**Xong mỗi đợt khi:** đạt số điểm mục tiêu, hoặc ghi rõ vì sao nguồn không đủ; ít nhất 60% điểm có bán vé ở đợt 1 có giá kèm nguồn; mỗi tỉnh có ít nhất 5 điểm chụp ảnh.

### Bước 5. Giá phòng qua đối tác (chạy song song)
- Bạn đăng ký Agoda và Booking (cần tài khoản, thông tin pháp nhân, hợp đồng).
- Khi có khóa: gọi API ở server, hiện giá theo ngày khách chọn, tuân theo quy định lưu đệm trong hợp đồng.

### Bước 6. Giữ dữ liệu mới
- Kiểm tra lại link và giá hằng tháng; nút "Báo sai giá" cho người dùng.

Mỗi lần đưa lên bản thật: sao lưu D1, triển khai API, nạp dữ liệu, kiểm tra, và hỏi bạn trước.

## 6. Rủi ro

- **Overture dày nhưng nhiễu:** khoảng 1,77 triệu điểm ở Việt Nam, 99% từ trang Facebook, nhiều nơi ghim sai tọa độ. Tỉnh thưa như Điện Biên khó đạt mục tiêu 100 nếu giữ bộ lọc hiện tại.
- **Giá quán ăn sẽ thiếu nhiều** nếu chỉ dùng nguồn hợp lệ. Muốn nhanh hơn cần người dùng góp hoặc cộng tác viên.
- **Google có phí:** Place Details Enterprise miễn phí 1.000 lượt/tháng, sau đó 20 USD/1.000 lượt ([bảng giá](https://developers.google.com/maps/billing-and-pricing/pricing)). Cần đặt hạn mức trước khi bật.
- **Trộn giấy phép:** phần từ OSM vẫn theo ODbL, nên giữ nguồn trên từng bản ghi.
- Phần điều khoản ở đây là đọc hiểu, không phải tư vấn pháp lý.

## 7. Cần bạn quyết

1. Bước 0 đến 4 đã làm (đủ ba đợt). Có đưa 51 ảnh mới lên bản thật không?
2. Có đăng ký đối tác Agoda, Booking không? Nếu chưa, chỉ dẫn link.
3. Có bật Google Places trả phí không? Đề xuất: chưa, chỉ dùng nút mở Google Maps.

## Nguồn về tỉnh, thành

- [Đồng Nai thành thành phố từ 30/4/2026](https://nhandan.vn/thanh-lap-thanh-pho-dong-nai-tu-3042026-post958064.html)
- [Quốc hội thông qua thành lập TP Quảng Ninh, TP Bắc Ninh](https://moj.gov.vn/portal/tin-tuc/chi-tiet/quoc-hoi-thong-qua-nghi-quyet-ve-viec-thanh-lap-tp-quang-ninh-tp-bac-ninh-tkb05899c4.html)
- [Việt Nam có 9 thành phố trực thuộc trung ương từ 20/9/2026](https://baoquocte.vn/tu-hom-nay-20-9-viet-nam-co-9-thanh-pho-truc-thuoc-trung-uong-446221.html)
- [Danh sách 34 tỉnh, thành và các tỉnh gộp](https://thuvienphapluat.vn/phap-luat/ho-tro-phap-luat/danh-sach-34-tinh-thanh-moi-nhat-2026-sap-nhap-cac-tinh-nao-ban-do-viet-nam-34-tinh-thanh-ra-sao-753206-256724.html)
