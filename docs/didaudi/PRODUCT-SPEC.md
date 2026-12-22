# ĐiĐâuĐi • Đặc tả sản phẩm và kế hoạch triển khai v1.0

VPN Digital · 22/12/2026 · Việt Nam · Đề xuất để ước lượng và phát triển

## 01. Phạm vi và quyết định sản phẩm

**Lời hứa với người dùng** — Chọn một chuyến đi vừa thời gian, vừa túi tiền, biết điều gì còn thiếu trước khi lên đường. Khi đổi ý, xem ngay mình về muộn bao lâu và tốn thêm bao nhiêu.

Bản thử nghiệm dành cho người đi tự túc 1–6 người, 1–3 ngày, xuất phát từ Hà Nội. Thử hai tuyến Hà Nội – Cao Bằng và Hà Nội – Ba Vì để có cả chuyến dài và ngắn. Mọi giới hạn là giả định cần kiểm chứng. Mở Hưng Yên khi đã có dữ liệu chặng đi và về. Web responsive trước, có thể cài dạng PWA. Mobile native dùng chung API sau khi kiểm chứng nhu cầu offline.

| Công việc người dùng | Đầu vào tối thiểu | Kết quả chấp nhận |
|---|---|---|
| Chưa biết đi đâu | Nơi đi, khoảng ngày, phương tiện, giờ về | Tối đa 3 lựa chọn, giải thích vì sao phù hợp và vì sao ít hơn 3 |
| Đã chọn Cao Bằng | Thêm vùng và điểm bắt buộc | Lịch từng ngày có cả chặng về, chỗ ngủ và điểm chưa xác minh |
| Đi phượt | Xe máy, giờ chạy tối đa, quãng nghỉ | Chỉ tính bằng hồ sơ xe tương ứng, không có dữ liệu thì trả bản nháp |
| Đi nhóm | Số người, số xe, số phòng, ngân sách | Chi phí cả nhóm và bình quân, tách khoản chưa biết |
| Đang đi | Điểm đã xong, giờ hiện tại, lý do đổi | Giữ quá khứ và điểm khóa, cho xem thay đổi rồi xác nhận |

**Thứ tự ưu tiên** — P0 gồm khám phá, lịch, sửa, dự toán, lưu cục bộ và quản trị nguồn. P1 gồm dự báo, dọc đường, chia sẻ, bản in và cập nhật chuyến đi. P2 gồm GPX, cộng tác, chi tiêu thực tế, nhận yêu cầu bằng hội thoại. Đặt dịch vụ, thu tiền, tìm người lạ, dẫn đường từng ngã rẽ và theo dõi GPS liên tục nằm ngoài bản đầu. Mỗi tính năng mới phải giúp chọn điểm, kiểm tra tính khả thi hoặc xử lý thay đổi.

## 02. Đối chiếu 14 sản phẩm

Rà soát trang công khai tại ngày lập tài liệu. Nhấn tên để mở nguồn. Cột thứ hai là tín hiệu công khai, hai cột cuối là thiết kế đề xuất độc lập. Không có quyền truy cập mã nguồn, thuật toán, dữ liệu riêng hoặc kết quả kiểm thử sau đăng nhập. Không dùng mô tả tiếp thị để kết luận chất lượng thực tế.

| Nguồn | Giao diện hoặc chức năng quan sát được | Quyết định UI và logic cho ĐiĐâuĐi | Dữ liệu cần quản lý |
|---|---|---|---|
|[Visit Vietnam](https://www.visitvietnam.net/vi/)|Gợi ý theo sở thích, thời gian, ngân sách|Xem thẻ gợi ý trước khi mở biểu mẫu nâng cao|Nhãn sở thích, khoảng giá, lý do|
|[ĐangĐiĐâu](https://dangdidau.io.vn)|Ô điểm đến và nút tạo lịch|Cho đi thẳng từ tìm kiếm vào lịch, không ép đăng ký|Bí danh điểm, bản nháp cục bộ|
|[iTrip Travel](https://itrip.travel/lap-lich-trinh)|Chọn mùa, mẫu nhập nhanh, giá theo đêm|Mỗi mẫu điền form để sửa, tách trần phòng khỏi trần chuyến|Đơn vị tiền, nhóm, tháng|
|[WanderGo](https://wandergo.vn)|Tìm kèo, sự kiện và chuyến đi theo tab|P1 mời xem bằng link, hoãn bảng tin công khai vì cần kiểm duyệt|Quyền xem, hạn link|
|[Tripmap](https://tripmap.vn)|Phân nhóm ăn, ở, tham quan, tour|Dùng loại điểm để lấp khoảng trống trong ngày|Danh mục, giờ, thời lượng|
|[MeTravel](https://metravel.app)|Lịch từng ngày, tải và in|Bản in gọn theo ngày, ẩn ghi chú riêng|Phiên bản, locale, ngày xuất|
|[MeTrip](https://www.thegioididong.com/game-app/metrip-len-ke-hoach-du-lich-kham-pha-dia-diem-du-lich-223872)|Chỉ xác minh được tiêu đề bài giới thiệu bên thứ ba về lập kế hoạch, khám phá|Kiểm thử luồng từ khám phá tới lịch, chưa dùng làm chuẩn tính phí|Mã điểm và nguồn thêm|
|[HueTripo](https://huetripo.hue.gov.vn/trip-planner?tab=planner-trip-tab)|Chỉ mục tìm kiếm nêu danh mục địa phương, lễ hội và trợ lý|Lọc sự kiện theo ngày thực tế và tỉnh|Ngày hiệu lực, nguồn địa phương|
|[Wanderlog](https://wanderlog.com)|Bản đồ và lịch trình cùng màn hình|Chọn dòng làm nổi ghim và ngược lại, một trạng thái chọn chung|ID lần ghé, thứ tự, màu ngày|
|[Roadtrippers](https://roadtrippers.com)|Tìm điểm dừng trên đường và tạo hành trình|Xếp theo phút đi vòng thực, tính lại giờ về|Hình tuyến, chặng có hướng, thời lượng|
|[Mindtrip](https://mindtrip.ai)|Gom ý tưởng, lịch và đặt chỗ|Khay muốn đi, chỉ đưa vào lịch sau kiểm tra, khóa đặt chỗ thủ công|Ý tưởng, điểm khóa, khung giờ|
|[Calimoto](https://calimoto.com/en)|Tạo tuyến xe máy theo điểm đi và độ dài|P2 vòng về điểm đầu, giới hạn cả thời gian lẫn km|Hồ sơ xe, giới hạn, hướng tuyến|
|[Kurviger](https://kurviger.com)|Chọn kiểu tuyến đường xe máy|So sánh nhanh và ngắm cảnh khi có dữ liệu, giữ giới hạn phương tiện|Chính sách tuyến, đoạn tránh, phiên bản|
|[Layla](https://layla.ai)|Thẻ hành trình kèm giá mỗi người, tác giả|Cho xem giả định chi phí trước khi sao chép lịch mẫu|Số khách, tiền tệ, ngày giá, tác giả|

**Ba lựa chọn cần thử nghiệm** — Biểu mẫu ngắn giúp sửa ngày và tiền chính xác hơn câu chat tự do theo giả thuyết ban đầu. Bản đồ song song hữu ích trên desktop, còn điện thoại cần chuyển chế độ để đọc đủ nội dung. Gợi ý theo mùa cần gắn từng hiện tượng với từng điểm, ví dụ cỏ cháy và băng giá có độ chắc chắn khác nhau. Kiểm tra cả ba giả thuyết ở pha 0. Chỉ tham khảo cách tương tác, tự viết nội dung và dùng ảnh có quyền sử dụng.

## 03. UI và luồng thao tác

Thanh điều hướng mobile gồm Khám phá, Đã lưu, Chuyến đi. Trong chuyến đi dùng Lịch, Bản đồ, Chi phí. Nút quay lại giữ bộ lọc và vị trí cuộn. Desktop từ 1024px dùng cột lịch 400px và bản đồ co giãn, dưới ngưỡng này chuyển tab, giữ ngày và điểm đã chọn. Đường dẫn chia sẻ chỉ dùng mã ngẫu nhiên.

| Mã · pha | Màn hình và thứ tự nội dung | Hành động và điều kiện nghiệm thu |
|---|---|---|
| U01 · F1 | Trang chủ — nơi đi, ngày, hai nút “Gợi ý cho tôi” và “Tôi đã biết nơi đến”, chuyến gần nhất | Từ chối GPS vẫn nhập tay được. Không hỏi đăng nhập |
| U02 · F1 | Form — đi/về lúc nào, xe, số khách, ngân sách theo người hoặc nhóm. Mở rộng cho sở thích, giờ chạy, số phòng | Không cho ngày về trước ngày đi. Đổi đơn vị phải hiển thị số sau quy đổi |
| U03 · F1 | Kết quả — ảnh, tên, lý do, tổng giờ xe, khoảng giá, tình trạng dữ liệu | Chọn hai thẻ so sánh cùng đơn vị. Không có kết quả thì chỉ rõ ràng buộc và gợi ý sửa từng mục |
| U04 · F1 | Chi tiết — mùa thường gặp, ghi nhận gần nhất, lối vào, thời lượng, giá, nguồn, điểm gần | Lưu vào danh sách hoặc thêm vào ngày cụ thể. Chưa có ghi nhận thì không ghi “đang đẹp” |
| U05 · F2 | Lịch — tóm tắt về lúc nào, chọn ngày, điểm xuất phát, chặng, lần ghé, nơi ngủ, chặng về | Đổi thứ tự bằng kéo hoặc nút lên/xuống. Có khóa giờ, bỏ điểm, đổi ngày, hoàn tác |
| U06 · F2 | Bản đồ — ghim đánh số, đường theo ngày, bảng thông tin ở dưới | Ghim và lịch đồng bộ theo lần ghé. Chặng chưa rõ hiện trong danh sách, không vẽ đường giả |
| U07 · F2 | Thêm điểm — khay đã lưu, tìm, chọn khoảng trống, so sánh trước/sau | Hiện phút đi vòng, thời lượng ghé, chênh tiền, giờ về. Vô hiệu áp dụng nếu vi phạm khóa |
| U08 · F2 | Chi phí — cả nhóm, mỗi người, từng khoản, giả định, khoản thiếu | Sửa số phòng cập nhật tổng ngay, giữ giá nhập tay khi tính lại đường |
| U09 · F3 | Chuyến đã lưu — ngày sửa, trạng thái tải, mở, nhân bản, xóa | Tải xong mới báo đã lưu offline. Xóa cần xác nhận. Nêu rủi ro mất dữ liệu khi xóa bộ nhớ web |
| U10 · F4 | Hôm nay — điểm tiếp theo, nguồn thời tiết, đánh dấu xong, đổi kế hoạch | Trễ 45 phút chỉ tính lại phần còn lại. Lịch gốc giữ nguyên đến khi đồng ý |
| U11 · F4 | Chia sẻ — xem trước nội dung công khai, thời hạn, thu hồi, in | Link chỉ đọc ẩn nơi ở riêng, ghi chú, tọa độ xuất phát chính xác. Hết hạn trả trang giải thích |
| U12 · F1 | Quản trị — nhập CSV, hàng chờ, so sánh thay đổi, duyệt, gỡ | Lỗi nêu dòng và cột. Bản nháp không xuất hiện trên web. Có khôi phục phiên bản |

### Bố cục mẫu U05 và U07

**Cao Bằng · Ngày 2/3** — Đầu trang hiển thị giờ về hoặc giờ tới nơi nghỉ và thời gian chạy còn lại. Tiếp theo là nút chọn ngày, thẻ cảnh báo có thể mở, rồi các dòng thời gian. Dòng chặng ghi “45 phút đi xe · ước tính”, dòng điểm ghi “09:15–10:00 · tham quan”. Cuối danh sách luôn có điểm kết ngày. Nút cố định “Thêm điểm” không che dòng cuối.

Khi chọn điểm X, bảng dưới màn hình hiện “Đi vòng 25 phút · Ghé 40 phút · Đến muộn 65 phút”. Nếu vượt giờ về 35 phút, ưu tiên “Xem điểm có thể bỏ” rồi “Hủy”. Sau khi bỏ phải tính lại toàn tuyến vì khoảng cách cũng đổi. Số liệu minh họa cho QA.

### Thành phần dùng chung

- PointCard nhận tên, ảnh, chú thích ảnh, trạng thái mùa, giá kèm đơn vị và ngày kiểm tra. Thiếu ảnh dùng biểu tượng danh mục. Nút lưu có nhãn đọc màn hình.
- LegRow nhận phút, km, phương tiện và mức tin cậy. Unknown hiển thị “Chưa tính được đường”. CostRange nhận min/max và số khoản thiếu. Không rút gọn số tiền khi sửa.
- SourceBadge mở nguồn, ngày ghi nhận và thời hạn. ChangePreview nhận phiên bản gốc, danh sách thêm/bớt, chênh lệch và vi phạm.
- Nền #F8FAFC, chữ #142B32, nút #086653 chữ trắng, cảnh báo #854D0E trên #FEF3C7. Cỡ chữ thân 16px, tiêu đề 24px, khoảng cách theo bội 4, vùng chạm 48px. Dùng chữ và biểu tượng cùng màu trạng thái. Kiểm tra bàn phím, focus, phóng to 200%, tên có dấu dài.
- Tải lần đầu hiện khung nội dung. Tính lại giữ lịch cũ và nhãn đang cập nhật. Lỗi từng dịch vụ có nút thử lại riêng. Chỉ phản hồi khớp bản sửa mới nhất được thay UI.

## 04. Logic lập lịch, chi phí và tái lập kế hoạch

### L01 • Tìm điểm đến và mùa

Chuẩn hóa Unicode, bỏ dấu khi tìm, đổi đ thành d, giữ tên chính thức để hiển thị. Ưu tiên khớp tên rồi bí danh, thêm tỉnh để phân biệt trùng tên. Ghép ngày đi với khoảng mùa lặp theo năm, hỗ trợ tháng 11 đến tháng 2 qua giao thừa. Lễ hội dùng ngày cụ thể. Phân biệt “thường gặp”, “đã ghi nhận ngày …”, “dự báo” và “chưa đủ dữ liệu”. Ghi nhận hết hạn quay về lịch mùa. Không suy ra băng giá từ riêng tháng đi.

Lọc điểm đóng cửa đã xác minh, phương tiện bị cấm và ngày không phù hợp sự kiện. Với phần còn lại, điểm đề xuất = 30 × sở thích + 25 × mùa + 20 × phù hợp thời gian + 15 × phù hợp tiền + 10 × độ mới. Mỗi hệ số trong [0,1]. Sở thích là tỷ lệ nhãn yêu cầu khớp. Mùa khớp 1, trái mùa 0. Thời gian và tiền là min(1, trần / ước lượng cao) khi mẫu số dương. Độ mới là tỷ lệ trường còn hiệu lực. Thiếu đầu vào tùy chọn thì bỏ trọng số tương ứng rồi quy về 100. Thiếu bằng chứng bắt buộc gắn nháp, xếp sau lịch đủ dữ liệu. Hòa điểm chọn ít giờ chạy hơn rồi ID tăng dần. Hiện hai lý do lớn nhất có chứng cứ. Trọng số là giả thuyết để hiệu chỉnh.

### L02 • Lập tuyến khả thi

1. Chuyển ngày sang giờ Việt Nam. Cố định nơi đi, điểm ngủ, giờ về, giờ đặt chỗ và điểm phải ghé. Khi chưa có chỗ ngủ dùng mốc khu vực có nhãn ước tính. Ngày sau bắt đầu đúng điểm kết ngày trước.
2. Chọn tối đa 12 ứng viên tự động mỗi ngày theo cụm địa lý, giữ mọi điểm bắt buộc. Dùng khoảng cách thẳng để lọc sơ bộ. Lấy thời gian có hướng từ dịch vụ định tuyến đúng phương tiện. Không thay xe máy bằng ô tô.
3. Đặt các mốc khóa trước. Thử chèn từng ứng viên vào từng khe. Đến = giờ rời trước + thời gian chặng + nghỉ cần thiết. Bắt đầu = max(giờ đến, giờ mở). Kết thúc = bắt đầu + thời lượng ghé. Phải nằm trọn trong một khung mở, kể cả khi có nghỉ trưa. Giờ ngoại lệ theo ngày ưu tiên hơn tuần.
4. Kiểm tra giờ chạy tối đa, nghỉ định kỳ theo tùy chọn, ăn, giờ nhận phòng, chặng về, đóng đường và ngân sách cứng. Nếu một chặng quá dài cần nghỉ nhưng chưa có điểm nghỉ khả dụng, yêu cầu bổ sung. Không tự bịa trạm xăng. Nếu vượt trần cứng trả lý do, nếu là mong muốn mềm thì cảnh báo.
5. Chọn điểm có điểm đề xuất / (1 + số phút tăng không âm) cao nhất trong các cách chèn hợp lệ. Thử đổi cặp điểm chưa khóa để giảm thời gian chạy, tối đa hai vòng. Đánh giá lại lịch đầy đủ. Đây là heuristic có giới hạn, không đảm bảo tối ưu toàn cục.
6. Trả feasible khi đủ dữ liệu và đạt mọi ràng buộc, draft khi thiếu dữ liệu thiết yếu, conflict khi đã biết có vi phạm. Conflict ưu tiên hơn draft. Không tìm được phương án thì nêu “Chưa tìm thấy lịch phù hợp”, cho xem điểm bị loại và cách nới điều kiện.

### L03 • Thay đổi và dọc đường

Phút đi vòng = t(A,X) + t(X,B) − t(A,B). Tổng thời gian thay đổi tính từ hai bản lịch đầy đủ, kể cả chờ mở cửa và nghỉ. Chỉ giữ gợi ý dưới trần đi vòng người dùng chọn. Khi trễ hoặc mưa, đóng băng các lần ghé đã xong và giờ khóa. Thử đổi thứ tự, thay hoạt động tương đương rồi đề nghị bỏ điểm tùy chọn. Thời tiết chỉ kích hoạt đề xuất. Đường đóng đã xác minh loại chặng. Nếu không có tuyến thay thế, dừng tính chặng và hiển thị nguồn. Mọi thay đổi cần xem trước và xác nhận.

### L04 • Dự toán

Tổng = vé mỗi người × số người + giá phòng × số phòng × đêm + thuê xe × số xe × ngày tính phí + km × lít/100 km × giá/lít × số xe / 100 + ăn theo người theo ngày + khoản chung + dự phòng. Mỗi khoản có đơn vị, khoảng thấp/cao và nguồn. Dùng số nguyên VND, làm tròn từng dòng một lần. Hỗ trợ số phòng từng đêm. Không tính xăng cho vé xe khách trọn gói. Giá thiếu không bằng 0. Nếu tổng thấp đã vượt trần thì conflict, khoảng giá cắt trần thì draft khi trần cứng, có khoản thiếu thì chỉ báo tạm tính.

### L05 • AI tùy chọn

Tách câu nhập thành trường có cấu trúc, xác nhận ngày, đơn vị tiền và điểm trùng tên. AI chỉ được tham chiếu ID đã truy xuất. Máy chủ xác thực lại mọi ràng buộc. Lỗi mô hình trở về biểu mẫu, không tự sinh tọa độ, giá hay giờ. Không gửi ghi chú cá nhân và lịch sử GPS.

## 05. Dữ liệu và vận hành nội dung

Khóa chính id dạng chuỗi trừ khi ghi khác. Hậu tố _id tham chiếu bảng tương ứng. Giờ máy chủ UTC, ngày địa phương YYYY-MM-DD, múi giờ Asia/Ho_Chi_Minh, phút và mét nguyên, tọa độ WGS84. Đây là mô hình logic để viết migration.

| Bảng | Trường chính ngoài id | Quy tắc |
|---|---|---|
| region, place | region.parent_id, place.region_id, name, slug, kind, lat, lon, entrance_note, visit_min, indoor, status, version | Unique(region_id,slug), kiểm tra phạm vi tọa độ, tách cổng vào khỏi tâm vùng |
| alias, place_tag | place_id, normalized_name hoặc tag | Index tên chuẩn hóa và tag, chống trùng theo điểm |
| source, evidence | source.url, publisher, rights, evidence.source_id, entity_type, entity_id, field, observed_at, valid_until, reviewer, state | Mỗi trường biến động có nguồn riêng. Index state, valid_until |
| media | place_id, object_key, alt, creator, license, attribution, evidence_id | Chặn xuất bản nếu quyền chưa rõ |
| season, observation | place_id, phenomenon, start_mmdd, end_mmdd hoặc observed_at, evidence_id | Tách chu kỳ và ghi nhận thực địa |
| hours | place_id, weekday, local_date, open_min, close_min, closed, evidence_id | Nhiều khoảng/ngày, qua đêm tách hai dòng |
| price | place_id, unit, low_vnd, high_vnd, from_date, to_date, evidence_id | 0 ≤ thấp ≤ cao, thiếu dùng null |
| leg_cache | from_id, to_id, profile, avoid_hash, depart_bucket, provider_version, meters, minutes, expires_at | Unique theo 6 trường đầu, tính riêng chiều về, chỉ lưu khi được phép |
| forecast, restriction | area_key, issued_at, valid_from, valid_to, kind, severity, evidence_id | Hạn chế gắn thêm đoạn đường, chiều và xe |
| trip, day | trip.owner_id, revision, constraints_json, timezone, day.trip_id, local_date, start_id, end_id | Unique(trip_id,local_date), lưu tại máy ở MVP |
| visit, leg | day_id, seq, visit.place_id, arrive, leave, lock_kind, done, leg.from_visit, to_visit, profile, minutes, meters | Mỗi lần ghé ID riêng, đầu/cuối ngày là mốc. Unique(day_id,seq) từng bảng |
| cost_item | trip_id, day_id, unit, quantity, low_vnd, high_vnd, source_kind, manual | Không ghi đè manual |
| snapshot, share | trip_id, revision, payload, created_at, share.token_hash, expires_at, revoked_at | Snapshot bất biến, link chỉ tới bản đã lọc |
| audit | actor_id, action, entity_id, before_version, after_version, reason, at | Cần quyền biên tập để sửa, lưu lịch sử duyệt |

### Thu thập và làm mới

1. F0 chọn 30 điểm thử gồm 18 điểm tham quan, 4 điểm ăn, 4 nơi nghỉ và 4 điểm hỗ trợ. Kiểm tra số lượng theo tuyến, không đặt mục tiêu phủ toàn quốc. Danh sách ứng viên Cao Bằng gồm Bản Giốc, Khuổi Ky, Ngườm Ngao, Pác Bó, Mắt Thần, Ba Quáng và Phia Thắp. Chưa coi là dữ liệu đã duyệt.
2. Thu từ trang quản lý điểm, thông báo địa phương, đơn vị vận hành và khảo sát riêng. Bản đồ, tuyến, thời tiết và ảnh phải kiểm tra điều khoản thương mại, lưu đệm, tải ngoại tuyến và ghi công trước khi bật. Danh sách nguồn để thẩm định gồm [OSM](https://www.openstreetmap.org/copyright), [tile policy](https://operations.osmfoundation.org/policies/tiles/), [GraphHopper](https://www.graphhopper.com/), [Open-Meteo](https://open-meteo.com/en/terms). Đánh giá trên tuyến Việt Nam trước khi chọn nhà cung cấp.
3. Nhập vùng tạm, kiểm tra kiểu, đơn vị, quyền, tọa độ và nguồn. Cùng tên chuẩn trong bán kính 100m đưa vào hàng so trùng, không gộp tự động. Biên tập viên kiểm tra lối vào, ngoại lệ ngày lễ rồi duyệt. Có thể gỡ từng trường và vô hiệu cache liên quan.
4. Ngưỡng rà soát nội bộ đề xuất gồm giá và giờ 30 ngày, ghi nhận mùa 7 ngày, mùa lịch sử 12 tháng. Dịp lễ cần kiểm tra ngoại lệ riêng. Dự báo và hạn chế theo thời hạn bản tin. Hết hạn không có nghĩa đường đã mở. Mâu thuẫn nguồn thì đánh dấu chờ xác minh. Kiểm tra dữ liệu quá hạn mỗi ngày.
5. CSV khởi tạo gồm external_id, region, name, kind, lat, lon, visit_min, source_url, observed_at, rights, status. Sau import cần bổ sung hours, price và season theo nguồn trước khi dùng cho lịch đủ dữ liệu. Không nhập từ ảnh hay bài đánh giá đối thủ khi chưa có quyền.

## 06. Kiến trúc và API

Đề xuất Next.js responsive cho public và admin, Workers API TypeScript, D1 cho danh mục và phiên bản, R2 cho ảnh có quyền, IndexedDB cho chuyến cá nhân. Tách packages/domain (kiểu và quy tắc), planner (hàm thuần), providers (routing, weather), web và api. Nếu làm Flutter, dùng chung hợp đồng JSON và bộ dữ liệu kiểm thử. Chưa cần microservice.

| API / hàm | Input → output | Hành vi |
|---|---|---|
| GET /v1/places | q, region, month, tags, cursor → items, nextCursor | Giới hạn 30, lọc published |
| GET /v1/places/{id} | id → chi tiết, evidence, freshness | 404 nếu gỡ, bảo toàn lịch cũ với cảnh báo |
| POST /v1/discover | constraints → options, exclusions | Tối đa ba vùng, giải thích theo L01 |
| POST /v1/plan | constraints, locked, requestId → plan | Không cần tài khoản, không lưu chuyến trên server mặc định |
| POST /v1/preview | baseRevision, plan, operations → candidate, diff, issues | Không ghi, hủy phản hồi cũ khi sửa liên tiếp |
| applyLocal | expectedRevision, candidate → revision + 1 | Giao dịch IndexedDB, sai phiên bản yêu cầu tải lại, giữ bản trước để undo |
| POST /v1/admin/import và /v1/admin/publish | batchId, rows hoặc ids → errors, versions | Phân quyền server, xác thực dữ liệu lại khi duyệt |
| POST /v1/shares, DELETE /v1/shares/{id} | snapshot hoặc id → url hoặc 204 | F4, chủ đăng nhập, sinh bản lọc phía server, thu hồi ngay đối với lần mở mới |
| GET /v1/s/{token} | token → sanitizedSnapshot | Chỉ đọc, no-store, không lập chỉ mục, 410 nếu đã hết hạn |

### Ví dụ hợp đồng tạo lịch

```json
{
  "requestId":"demo-01",
  "constraints":{
    "origin":"HN","returnTo":"HN","region":"CB",
    "start":"2027-01-01T06:00:00+07:00","end":"2027-01-03T20:00:00+07:00",
    "profile":"motorcycle","people":2,"vehicles":1,"rooms":1,
    "budget":{"unit":"person","vnd":2500000,"hard":true},
    "maxDriveMinPerDay":360,"interests":["nature","winter"]
  },
  "locked":[{"placeId":"BG","kind":"must_visit"}]
}
```

Ví dụ phản hồi khi thiếu chặng về, dùng mã giả lập.

```json
{
  "requestId":"demo-01","revision":1,"status":"draft","days":[],
  "cost":{"lowVnd":null,"highVnd":null,"missing":["return"]},
  "issues":[{"code":"ROUTE_UNKNOWN","from":"CB","to":"HN","action":"retry"}],
  "dataVersion":"fixture-1"
}
```

Mỗi phần tử days gồm date, visits, legs, driveMin, endAt, warnings. Mỗi issue gồm code, action và ID đối tượng liên quan. HTTP 422 cho ngày hoặc đơn vị sai, 403 cho thiếu quyền, 409 khi ghi sai phiên bản server, 429 kèm thời gian thử lại, 503 nếu không thể trả ngay cả nháp. Trả 200 kèm conflict cho yêu cầu hợp lệ nhưng không xếp được lịch.

### Khả năng phục hồi và kiểm soát chi phí

- MVP lưu text, lần ghé, giá và nguồn trong một giao dịch. Cache giao diện để mở lại khi mất mạng. Khởi động lại ở chế độ máy bay phải đọc được lịch đã tải. Tắt tính lại tuyến, hiện ngày đồng bộ. Không cam kết bản đồ offline. Ghi thất bại giữ bản trước và cho xuất JSON.
- Giới hạn kích thước yêu cầu, kiểm tra quyền trên từng tài nguyên, không ghi link riêng, vị trí chính xác hoặc nội dung hành trình vào log. API key của dịch vụ trả phí ở server. Link đã thu hồi không xóa được bản người nhận đã tải.
- Theo dõi số cặp tuyến tính phí, lượt tải bản đồ, gọi thời tiết, dung lượng ảnh, lỗi và độ trễ. Chi phí mỗi lịch thành công = tổng phí các nhà cung cấp kể cả yêu cầu lỗi / số lịch thành công. Đặt ngưỡng theo ngân sách thực sau F0. Quá hạn mức thì dừng gợi ý phụ, vẫn cho xem lịch đã lưu.

## 07. Kế hoạch triển khai theo pha

Ước lượng cho một dev full-stack làm toàn thời gian, có hỗ trợ xác minh nội dung khi cần. Ngày công bao gồm test từng phần, chưa tính chờ nhà cung cấp, đi khảo sát hoặc duyệt store. F0–F3 khoảng 30–40 ngày công. Nếu chỉ có 30 ngày lịch, mục tiêu là demo một tuyến cuối F2, cắt phạm vi trước khi cắt kiểm thử.

| Pha và phụ thuộc | UI | Logic và API | Data và đầu ra | Điều kiện chuyển pha |
|---|---|---|---|---|
| F0 · 3–5 ngày | Prototype U01, U03, U05, U07. Thử 5 người, gồm người đi xe máy | Đo ma trận 10 cặp đi/về mỗi loại xe, thử cả chặng dài và ngắn | Chọn nguồn, ghi quyền dùng, mẫu 30 điểm, ghi sai lệch cổng vào | Ít nhất 4/5 tự tìm được giờ về. Nếu thiếu hồ sơ xe phù hợp, khóa loại xe đó và nêu rõ |
| F1 · 7–9 ngày sau F0 | U01–04, U12, danh sách đã lưu | L01, places, discover, import, publish | Migration danh mục, duyệt dữ liệu hai tuyến, kiểm tra tìm không dấu | 100% điểm public có nguồn tên và tọa độ, mọi trường thiếu có nhãn, test T01–03 |
| F2 · 12–15 ngày sau F1 | U05–08, khóa, sửa, so sánh, undo | L02–04, plan, preview, adapter tuyến và lỗi | Fixture ổn định, cache theo xe, chi phí, phiên bản | T04–10 đạt. Chạy đối chiếu thực địa hoặc nguồn độc lập trước khi gọi tuyến khả thi |
| F3 · 8–11 ngày sau F2 | U09, lỗi mất mạng, responsive, accessibility | Lưu cục bộ, xuất JSON, phục hồi, đo chỉ số | Chốt phiên bản dữ liệu, kiểm tra lại giá và ngoại lệ lễ | T11–13 đạt, beta 10 người, không lỗi nghiêm trọng. Kết thúc MVP |
| F4 · 10–15 ngày sau beta | U10–11, điểm dọc đường, bản in | Dự báo, thay phần còn lại, link, thu hồi | Nguồn dự báo và thời hạn, snapshot ẩn riêng tư | T14–16 đạt, có thể tắt từng tính năng |
| F5 · chia sprint sau F4 | Chọn một trong GPX, nhóm, chat | GPX vòng xe, cộng tác theo phiên bản hoặc L05 | Thu phản hồi về nhu cầu, kiểm tra chi phí riêng từng nhánh | Chỉ mở nhánh giải quyết vấn đề lặp lại trong beta, kiểm thử lại F1–F4 |

### Backlog kỹ thuật theo thứ tự

| Ticket | Phụ thuộc | Bàn giao và cách kiểm |
|---|---|---|
| D01 | F0 | Schema, seed, rollback. Chạy import hai lần không nhân đôi |
| D02 | D01 | Giao diện duyệt, lịch sử, job hết hạn. Gỡ điểm làm mất khỏi tìm kiếm |
| W01 | D01 | Form và URL bộ lọc công khai, khôi phục khi quay lại |
| P01 | D02 + W01 | Xếp hạng, giải thích, tìm alias, kiểm thứ tự ổn định |
| R01 | F0 + D01 | Provider tuyến, mock timeout, cache phân biệt chiều và xe |
| P02 | P01 + R01 | Chèn điểm, mốc khóa, giờ mở, ngày cuối, báo conflict |
| C01 | D01 | Bộ tính tiền, test đơn vị và khoảng thiếu |
| W02 | P02 + C01 | Timeline, map, editor, preview so sánh và áp dụng nguyên tử |
| O01 | W02 | Lưu offline, migration phiên bản cũ, xuất và xóa |
| Q01 | O01 | Test thiết bị, beta, dashboard lỗi, kế hoạch tắt provider |
| E01 / E02 | Q01 | Dự báo và đổi lịch / chia sẻ đã lọc. Phát hành độc lập |

### Theo dõi sau khi phát hành

Ghi sự kiện discover_submitted, plan_returned, preview_opened, change_applied, trip_saved, offline_opened với loại xe, dải số ngày, mã lỗi và phiên bản, bỏ nội dung cá nhân. Tỷ lệ lưu = số phiên có lưu / số phiên nhận lịch. Tỷ lệ nháp do dữ liệu = số yêu cầu trả draft do thiếu nguồn / tổng yêu cầu hợp lệ. Tách theo tuyến và loại xe. Nếu nháp nhiều, sửa dữ liệu trước khi mở tỉnh. Nếu người dùng mở xem trước nhưng thường bỏ, phỏng vấn về lý do trước khi thay thuật toán.

## 08. Kiểm thử và kịch bản Cao Bằng

### Kịch bản xuyên suốt 01–03/01/2027

Dùng yêu cầu ở mục 06. Hà Nội, hai người, xe máy, 2,5 triệu/người, 6 giờ chạy/ngày là giả định kiểm thử. Đích bắt buộc Bản Giốc. Người dùng muốn thêm Ba Quáng vì quan tâm mùa đông. Mọi con số dưới đây là dữ liệu giả lập, không dùng làm hướng dẫn di chuyển.

1. Tìm “Cao Bang”, mở thẻ mùa đông. Không hứa có băng. Nếu chặng từ Hà Nội đến mốc ngủ ngày đầu mất 390 phút trong fixture, trả vượt giới hạn 30 phút dù chưa thêm tham quan. Không tự nới trần.
2. Người thử chủ động thay giới hạn hoặc chọn mốc ngủ khác. Tính lại cả ba ngày. Dùng fixture riêng có chặng ngày đầu 320 phút, ngày hai tổng 240 phút qua Bản Giốc, ngày ba 330 phút trở về. Giả định các khung giờ, nghỉ, giá đã đủ và không xung đột. Kết quả phải có 2 đêm, 3 ngày, cả chiều về.
3. Ở ngày 3, thử thêm một điểm phụ vào lịch về lúc 19:30. Chặng cũ 60 phút, hai chặng mới 35 và 50 phút, ghé 40 phút, không có chờ. Về lúc 20:35, vượt 35 phút. Tổng chạy 355 phút vẫn trong trần. UI phải báo đúng nguyên nhân là giờ về. Hủy giữ 19:30.
4. Lưu lịch ban đầu, tắt mạng, mở lại. Khi có mạng và phát hiện giá đổi, cho xem chênh lệch, giữ các giá cá nhân đã nhập.

### Bộ test hồi quy

| ID | Đầu vào hoặc thao tác | Kết quả cần kiểm |
|---|---|---|
| T01 | “Mat Than” và “Mắt Thần” | Cùng ID, hiển thị có dấu |
| T02 | Mùa 15/11–15/02, ngày 01/01, ghi nhận hết hạn | Đúng mùa thường gặp, không khẳng định hiện trạng |
| T03 | Điểm nháp, điểm gỡ, trường thiếu giá | Hai điểm đầu không công khai, giá thiếu hiện chưa rõ |
| T04 | Xe máy chỉ có kết quả tuyến ô tô | Draft ROUTE_UNKNOWN, không dùng số liệu ô tô |
| T05 | Đến 11:45, ghé 30 phút, mở 8–12 và 13–17 | Bắt đầu 13:00, kết thúc 13:30 nếu còn đủ giờ |
| T06 | Hai mốc khóa trùng giờ khác nơi | Conflict, giữ hai khóa và cho chọn sửa |
| T07 | Thêm điểm như bước 3 | +25 phút xe, +65 phút toàn lịch, vượt giờ về 35 phút |
| T08 | 2 người, 1 phòng × 2 đêm × 450k, ăn 200k/người/ngày × 3, vé 150k/người, xe chung 600k | Tổng 3.000.000đ, 1.500.000đ/người, giả định không khoản khác |
| T09 | T08 thiếu tiền xe | Tạm tính 2.400.000đ, thiếu 1 khoản, không xác nhận đủ tiền |
| T10 | Hai lần sửa liên tiếp, phản hồi đầu về sau | Chỉ bản mới áp dụng, undo trở về phiên bản hợp lệ liền trước |
| T11 | Mất mạng sau khi lưu, đóng và mở trình duyệt | Xem được lịch và giá, không hứa cập nhật trực tiếp |
| T12 | Hết bộ nhớ khi lưu | Báo thất bại, bản cũ nguyên vẹn, cho xuất JSON |
| T13 | Mobile 360px, desktop 1280px, bàn phím, chữ 200% | Đổi thứ tự không cần kéo, không mất CTA hoặc nội dung |
| T14 | Dự báo hết hạn, người dùng trễ 45 phút | Không dùng dự báo cũ như hiện tại, giữ điểm đã xong |
| T15 | Mở link ở cửa sổ riêng rồi thu hồi | Không lộ dữ liệu riêng trong JSON, lần mở mới trả 410 |
| T16 | Chặng đã có tin đóng đường, không có tuyến thay thế | Không đưa ra lịch khả thi qua chặng này |

**Cổng phát hành đề xuất** — Chạy test trên Safari iOS, Chrome Android và desktop. Tất cả test trong pha phải đạt. Không chấp nhận lỗi mất lịch, lộ thông tin, dùng sai loại xe hoặc báo khả thi khi vượt khóa. Mục tiêu beta 8/10 người tự tạo, sửa và lưu lịch trong 5 phút. Nếu chưa đạt, phân loại bước vướng rồi thử lại. Đây là tiêu chí dự kiến, chưa có kết quả thực nghiệm.
