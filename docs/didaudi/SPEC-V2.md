# ĐiĐâuĐi · Đặc tả sản phẩm v2

24/12/2026 · Bản đề xuất, thay cho [PRODUCT-SPEC.md](PRODUCT-SPEC.md) (v1). Thiết kế đi kèm: [DiDauDi-v2.pen](design/DiDauDi-v2.pen).

## 1. Sản phẩm trong một câu

**Cho biết bạn rảnh từ mấy giờ đến mấy giờ, ĐiĐâuĐi xếp một chuyến đi về kịp giờ.**

Người dùng chính: người ở Hà Nội, đi 1–6 người bằng xe máy, ô tô hoặc đi bộ, có vài tiếng tới một ngày rảnh. Họ không thiếu danh sách địa điểm. Họ thiếu câu trả lời cho "đi chỗ này thì mấy giờ về tới nhà?".

## 2. Vì sao phải làm lại

| Vấn đề ở v1 | Bằng chứng trong repo | Quyết định v2 |
|---|---|---|
| Hai sản phẩm trong một web | `/goi-y` xếp lịch theo nhu cầu, `/chuyen-di` xếp lịch theo ngày; hai mô hình dữ liệu, không nối với nhau | Một khái niệm duy nhất: **chuyến đi**. Kết quả gợi ý mở ra chính là chuyến đi sửa được |
| Chuyến mẫu không có dữ liệu | Cao Bằng có 2/140 địa điểm; Hà Nội có 55, Ninh Bình có 8 | Bắt đầu từ Hà Nội, đi trong ngày. Cao Bằng 3 ngày lùi về pha 3 |
| Lời hứa vượt quá dữ liệu | 0/140 địa điểm có giá, 0/140 có giờ mở cửa, chưa có nguồn định tuyến | Giờ về là **khoảng ước tính**, phần chưa biết được nói ngay tại chỗ |
| Quá nhiều màn | 42 màn × 4 biến thể, đa số cùng một khuôn "tiêu đề + bảng nhãn/giá trị + nút cam" | 10 màn. Lỗi và cảnh báo hiện ngay trong màn đang dùng |
| Màn không còn chỗ đứng | Màn quản trị và đăng nhập, trong khi web không có đăng nhập và API chỉ đọc | Bỏ. Dữ liệu sửa bằng JSON rồi seed như hiện nay |

## 3. Ý tưởng trung tâm: dải giờ

Dải giờ là một thanh ngang từ giờ đi tới giờ phải về, vẽ đúng tỉ lệ. Nó xuất hiện ở mọi bước, nên người dùng chỉ phải học một lần.

| Đoạn | Màu | Ý nghĩa |
|---|---|---|
| Đi đường | Xanh đậm `move` | Thời gian chạy xe hoặc đi bộ, theo mức chậm |
| Ở điểm chơi | Cam `stay` | Thời lượng ghé, gồm cả khối ăn uống tự chọn |
| Còn dư | Nền nhạt | Thời gian trống trước giờ phải về |
| Quá giờ | Đỏ `late` | Phần vượt giờ phải về, vẽ ra ngoài vạch mốc |

| Bước | Dải giờ làm việc gì |
|---|---|
| Khám phá | Là ô nhập: kéo hai đầu để chọn giờ đi và giờ về |
| Chọn chuyến | Các chuyến nằm trên cùng một trục giờ để so bằng mắt |
| Lịch | Tóm tắt cả ngày |
| Thêm điểm | Hai dải trước và sau |
| Đang đi | Có vạch "bây giờ" |

Màu không đứng một mình: mỗi dải luôn đi kèm câu chữ trạng thái và có nhãn cho trình đọc màn hình, ví dụ "Đi 07:00, về từ 17:15 đến 18:55, phải về trước 19:30, còn dư 35 phút".

## 4. Phạm vi

| Pha | Có | Điều kiện sang pha sau |
|---|---|---|
| **1 · Đi trong ngày** | Khám phá, Chọn chuyến, Địa điểm, Lịch, Thêm điểm, Bản đồ, Chi phí, Chuyến đi, Đã lưu. Lưu trên máy | 4/5 người thử tự trả lời đúng "mấy giờ về tới nhà" và tự bỏ được một điểm khi bị trễ |
| **2 · Trên đường** | Đang đi, Bản chia sẻ, mở lại khi mất mạng | 8/10 người dùng beta hoàn thành một chuyến thật. Ghi lại sai số giờ về |
| **3 · Nhiều ngày** | Chuyến 2–3 ngày, chỗ ngủ, định tuyến thật | Mỗi vùng mở thêm có ít nhất 8 điểm chơi, 4 chỗ ăn và 4 chỗ ngủ đã kiểm tra |

**Không làm:** đăng nhập, quản trị trên web, đặt dịch vụ, thu tiền, bảng tin cộng đồng, dẫn đường từng ngã rẽ, theo dõi GPS liên tục, chat AI, giao diện tối. Tìm kiếm và bản đồ cả nước vẫn giữ, chuyển từ `/` sang `/tinh-thanh`; trang từng tỉnh giữ nguyên. Chỉ phần xếp chuyến giới hạn quanh Hà Nội.

## 5. Màn hình

Điều hướng chính: **Khám phá · Đã lưu · Chuyến đi**. Mobile đặt ở đáy, desktop đặt ở đầu trang.

| Mã | Màn | Route | Việc duy nhất của màn | Nghiệm thu |
|---|---|---|---|---|
| K1 | Khám phá | `/` | Nói mình rảnh lúc nào | Tìm được chuyến mà không cần GPS hay đăng nhập. Giờ có thể nhập bằng bàn phím, không chỉ kéo. Có hàng chọn nhu cầu (Du lịch chọn sẵn, Hẹn hò, Ăn uống, Cà phê, Gia đình) và link "Tìm địa điểm cả nước" tới `/tinh-thanh` |
| K2 | Chọn chuyến | `/goi-y` | Chọn 1 trong tối đa 3 chuyến | Cùng trục giờ. Ít hơn 3 thì nói lý do |
| K3 | Địa điểm | `/dia-diem/[slug]` | Quyết định có ghé không | Giờ mở cửa hoặc giá chưa có thì ghi "Chưa rõ" kèm cách kiểm tra |
| L1 | Lịch | `/chuyen-di/[id]` | Xem và sửa cả ngày | Giờ về luôn thấy khi cuộn. Đổi thứ tự được bằng nút, không chỉ kéo |
| L2 | Thêm điểm | `/chuyen-di/[id]/them-diem` | Biết thêm điểm này thì về lúc nào | Có trước và sau. Không đổi lịch cho tới khi bấm xác nhận |
| L3 | Bản đồ | `/chuyen-di/[id]/ban-do` | Thấy các điểm nằm đâu | Ghim ghi giờ tới, khớp với lịch. Nối nét đứt và ghi "đường chim bay" |
| L4 | Chi phí | `/chuyen-di/[id]/chi-phi` | Biết mỗi người góp bao nhiêu | Khoản chưa có giá không bị tính là 0đ |
| D1 | Đang đi | `/chuyen-di/[id]/hom-nay` | Biết làm gì tiếp theo | Trễ thì chỉ tính lại phần chưa đi, có cách sửa kèm giờ về mới |
| C1 | Chuyến đi | `/chuyen-di` | Mở lại chuyến | Xóa có hoàn tác. Nêu rõ dữ liệu chỉ nằm trên máy này |
| X1 | Bản chia sẻ | `/xem` | Người nhận hiểu chuyến đi trong 10 giây | Không lộ ghi chú và tọa độ nơi xuất phát |

Đã lưu (`/da-luu`) dùng lại hàng địa điểm của L2 nên không có bản vẽ riêng. Trên desktop từ 1024px, L1 và L3 nằm cạnh nhau, L2 và L4 mở thành bảng bên phải.

### Trạng thái nằm trong màn

| Tình huống | Hiện ở | Lời hiển thị | Hành động |
|---|---|---|---|
| Kịp | K2, L1, D1 | "Về kịp, còn dư 35 phút" | – |
| Sát giờ | L1, L2, D1 | "Sát giờ. Nếu đường chậm, bạn trễ 25 phút" | Rút ngắn hoặc bỏ một điểm, kèm giờ về mới |
| Trễ | L1, L2, D1 | "Trễ ít nhất 10 phút" | Như trên. Vẫn cho giữ nếu người dùng muốn |
| Hai giờ hẹn chồng nhau | L1 | "Hai giờ hẹn trùng nhau" kèm tên hai điểm | Sửa một trong hai |
| Chưa ước tính được đường | L1, L2 | "Chưa tính được đoạn này" | Tự nhập số phút |
| Mất mạng | Mọi màn chuyến đi | "Đang ngoại tuyến. Lịch vẫn xem và sửa được" | – |
| Không lưu được | L1 | "Máy hết chỗ lưu. Thay đổi vừa rồi chưa được lưu" | Thử lại, tải tệp chuyến đi |
| Không có chuyến phù hợp | K2 | "Không có chuyến nào về kịp 08:00" | Đổi sang giờ về sớm nhất có thể (08:40 nếu đi 07:00 từ Hồ Hoàn Kiếm) |

## 6. Cách tính

Toàn bộ là một hàm thuần chạy trên máy người dùng: `schedule(trip, places) → { stops, legs, returnFast, returnSlow, status }`. Sửa lịch vì vậy không cần gọi API và dùng được khi mất mạng.

### 6.1 Thời gian đi đường (pha 1–2)

```text
km đường   = km đường chim bay × 1,3 nếu dưới 15 km, × 1,2 nếu từ 15 km
phút chậm  = km đường / tốc độ thấp      phút nhanh = km đường / tốc độ cao
làm tròn lên bội 5 phút, ít nhất 5 phút
```

| Phương tiện | Đoạn đường tới 15 km | Đoạn đường trên 15 km |
|---|---|---|
| Xe máy | 18–28 km/h | 32–42 km/h |
| Ô tô | 15–28 km/h | 40–60 km/h |
| Đi bộ | 4–5 km/h | Không gợi ý |

Các hệ số và tốc độ này là **giả định ban đầu, chưa đo**. Trước khi phát hành phải đối chiếu ít nhất 10 chặng thật cho mỗi phương tiện rồi sửa bảng. Công thức cũng không biết sông, phà hay đường cấm.

### 6.2 Giờ trong lịch và giờ về

1. Lịch hiển thị theo **mức chậm**, để người dùng tới sớm chứ không tới muộn.
2. Giờ về là khoảng `[returnFast, returnSlow]`, cộng dồn mức nhanh và mức chậm.
3. Điểm có giờ hẹn: tới sớm thì chờ, tới muộn thì báo.
4. Khối tự do ("Ăn trưa · tự chọn quán") có thời lượng nhưng không có địa điểm, không thêm đoạn đường.

| Trạng thái | Điều kiện |
|---|---|
| Kịp | `returnSlow ≤ returnBy` |
| Sát giờ | `returnFast ≤ returnBy < returnSlow` |
| Trễ | `returnFast > returnBy` |

### 6.3 Gợi ý chuyến (K2)

1. **API chọn điểm.** Dùng lại cách chấm điểm trong `be/src/services/planner.ts` (nhu cầu, sở thích, buổi, ngân sách, khoảng cách), rồi gom các điểm gần nhau thành cụm. Trả tối đa 4 cụm cho mỗi vòng cách nơi đi: tới 15 km, 15–50 km và trên 50 km. API không tính giờ về.
2. **Máy người dùng tính giờ.** Chạy `schedule` cho từng cụm với vị trí chính xác, loại cụm Trễ, rồi giữ tối đa 3 cụm điểm cao nhất. Hòa điểm thì ưu tiên ít thời gian đi đường hơn. Chuyến dài quá 5 giờ có sẵn một khối ăn 60 phút.

Công thức giờ vì vậy chỉ nằm ở một chỗ, và giờ về ở K2 luôn khớp với L1.

### 6.4 Đề xuất sửa khi Sát giờ hoặc Trễ

Thử lần lượt trên phần chưa đi, dừng ở cách đầu tiên đưa chuyến về Kịp:

1. Rút 15 phút ở khối tự do dài nhất, khối còn ít nhất 30 phút.
2. Rút 30 phút ở điểm chơi dài nhất chưa hẹn giờ, điểm còn ít nhất 30 phút.
3. Bỏ một điểm chơi chưa hẹn giờ, thử từ cuối chuyến lên.

Mỗi lần thử bắt đầu lại từ lịch gốc, không cộng dồn. Hiện cách tìm được kèm giờ về mới, cạnh lựa chọn giữ nguyên. Không có cách nào thì nói rõ và để người dùng tự sửa. Không tự áp dụng.

### 6.5 Chi phí

Khoản `per: 'person'` tính `vnd × people`, khoản `per: 'group'` giữ nguyên `vnd`. `tổng = Σ các khoản đã có giá` sau bước này, `mỗi người = tổng / people`, làm tròn lên 1.000đ. Pha 1 chỉ nhận giá người dùng nhập, vì dữ liệu chưa có giá đã kiểm chứng. Còn khoản trống thì ghi "Chưa gồm N khoản chưa có giá" ngay dưới tổng. `priceLevel` chỉ dùng để lọc và luôn ghi "ước tính".

## 7. Dữ liệu

```ts
interface Trip {
  id: string; title: string; revision: number;
  startAt: string; returnBy: string;          // ISO, Asia/Ho_Chi_Minh
  origin: { label: string; lat: number; lng: number; fromGps?: boolean };
  vehicle: 'motorbike' | 'car' | 'walk'; people: number;
  stops: Stop[]; costs: Cost[];
  returnMinutes?: number;                     // số phút chặng về do người dùng nhập
  returnedAt?: string;                        // giờ về thật, ISO
}
type Stop = { id: string; minutes: number; travelMinutes?: number; fixedStart?: string; doneAt?: string; note?: string }
  & ({ kind: 'place'; slug: string } | { kind: 'free'; label: string });
interface Cost { id: string; label: string; vnd: number | null; per: 'person' | 'group' }
```

- Không lưu chặng đường và giờ tới. Chúng luôn được tính lại từ `stops`, nên không thể lệch với lịch.
- `travelMinutes` là số phút đi tới điểm đó do người dùng nhập. Có `travelMinutes` hoặc `returnMinutes` thì dùng số đó cho cả mức nhanh và mức chậm. Xóa số này khi điểm liền trước, nơi đi hoặc phương tiện thay đổi.
- `returnedAt` ghi khi người dùng bấm đã về tới nơi, dùng để so với khoảng giờ đã tính.
- Lưu ở `localStorage` như `web/src/mocks/store.ts` đang làm. Ghi lỗi thì phải báo, không bỏ qua.
- Địa điểm cần thêm trường `visitMin` (thời lượng ghé). Khi chưa có, dùng mặc định theo danh mục: tham quan 90, vui chơi 120, ăn uống 45, cà phê 60 phút, và cho sửa ngay trong lịch.
- Vị trí GPS chính xác không rời khỏi máy. API chỉ nhận tọa độ GPS đã làm tròn khoảng 1 km.

### API

| Endpoint | Thay đổi |
|---|---|
| `GET /api/plan` | Giữ `intent` bắt buộc. Trả `options[]` (tối đa 12 cụm điểm kèm điểm số, không kèm giờ) thay cho một lịch |
| `GET /api/places/*`, `/provinces/*`, `/suggest`, `/photos` | Giữ nguyên, thêm `visitMin` vào chi tiết |
| Lưu, sửa, chia sẻ chuyến | **Không có API.** Xử lý trên máy |

**Chia sẻ không cần máy chủ:** link có dạng `/xem#<dữ liệu>`. Phần sau `#` không được trình duyệt gửi lên máy chủ. Đánh đổi: không thu hồi và không đặt hạn được, nên màn chia sẻ phải nói rõ "Ai có link đều xem được, và link không thu hồi được". `/xem` phải kiểm tra dữ liệu trong link trước khi hiển thị.

Dữ liệu trong link là bản chụp riêng, không phải `Trip`:

- Có: tên chuyến, ngày, phương tiện, số người, tên nơi đi, giờ đi, giờ phải về, khoảng giờ về, từng điểm kèm giờ tới và thời lượng, số tiền mỗi người và tên các khoản chưa có giá.
- Không có: tọa độ nơi đi (dù lấy từ đâu), ghi chú, `doneAt`, `returnedAt`. Nơi đi có `fromGps` thì tên ghi là "Điểm hẹn".
- Giờ được tính sẵn trên máy người tạo, nên trang xem không cần tọa độ nơi đi. Bấm "Lưu thành chuyến của tôi" thì người nhận chọn nơi đi của mình, rồi lịch được tính lại.

## 8. Ngôn ngữ thiết kế

| Vai trò | Token | Giá trị | Dùng cho |
|---|---|---|---|
| Hành động | `action` | `#204BD9` | Nút, link, mục đang chọn. Không dùng để trang trí |
| Đi đường | `move` | `#1B2A5C` | Đoạn di chuyển |
| Ở điểm chơi | `stay` | `#FFAE51` | Đoạn ghé chơi. Không dùng cho nút |
| Quá giờ | `late` | `#C8321F` | Phần trễ và lời báo trễ |
| Sát giờ | `tight` | `#8A4A00` | Chữ và biểu tượng |
| Kịp | `ok` | `#1C6B3E` | Chữ và biểu tượng |
| Nền, chữ | `canvas`, `ink`, `muted`, `line` | `#F2F5FC`, `#101B3E`, `#435375`, `#D7E0F2` | Giữ theo `globals.css` |

- Giữ Cobalt, Mango và Mít. Khác v1 ở chỗ mỗi màu chỉ có một nghĩa; nút chính đổi từ cam sang xanh.
- Font **Be Vietnam Pro**, thay cho Inter mà web đang tải. Giờ là chữ lớn nhất trên mỗi màn chuyến đi.
- Chỉ đóng khung thứ bấm được hoặc tách rời được. Danh sách dùng đường kẻ, không lồng thẻ trong thẻ.
- Mít chỉ xuất hiện ở Khám phá và trạng thái trống.
- Ảnh lấy từ `be/data/photos.json`, luôn kèm tác giả và giấy phép. File thiết kế đang dùng ảnh vẽ dự phòng trong `web/public/illustrations`. Không dùng ảnh du lịch trong gói `DiDauDi-Full` vì chưa rõ quyền.
- Vùng chạm tối thiểu 44px, chữ thân 15–16px, dùng được ở 360px và khi phóng 200%.

## 9. Chuyến mẫu dùng cho thiết kế và kiểm thử

Tính từ tọa độ trong `be/data/places.json` bằng công thức mục 6. Thứ Bảy 26/12/2026, 2 người, xe máy, từ Hồ Hoàn Kiếm, đi 07:00, phải về trước 19:30.

| Lần ghé | Giờ | Đường tới đó |
|---|---|---|
| Hang Múa · 90 phút | 10:25–11:55 | 2 giờ 35 – 3 giờ 25 |
| Ăn trưa, tự chọn quán · 60 phút | 11:55–12:55 | – |
| Tràng An · 150 phút | 13:10–15:40 | 10–15 phút |
| Về Hồ Hoàn Kiếm | 17:15–18:55 | 2 giờ 30 – 3 giờ 15 |

| ID | Thao tác | Kết quả đúng |
|---|---|---|
| T1 | Chuyến gốc | Về 17:15–18:55, Kịp, dư 35 phút |
| T2 | Thêm Cố đô Hoa Lư 45 phút sau Tràng An | Về 18:10–19:55, Sát giờ, trễ 25 phút nếu đường chậm |
| T3 | T2, rồi nhận đề xuất rút Tràng An còn 120 phút | Về 17:40–19:25, Kịp, dư 5 phút |
| T4 | Thêm Tam Cốc 120 phút sau Tràng An | Về 19:40–21:25, Trễ ít nhất 10 phút. Đề xuất bỏ Tam Cốc: 17:15–18:55, Kịp |
| T5 | Rời Hang Múa lúc 12:40 thay vì 11:55 | Về 18:50–19:40, Sát giờ. Đề xuất rút bữa trưa còn 45 phút: 18:35–19:25, Kịp |
| T6 | Hủy ở màn Thêm điểm | Lịch không đổi, `revision` không tăng |
| T7 | Xóa giá một khoản | Tổng giảm và báo thiếu 1 khoản, không tính là 0đ |
| T8 | `localStorage` đầy | Báo lỗi, bản đã lưu trước đó còn nguyên |
| T9 | Mở link chia sẻ bị sửa hỏng | Trang báo link không đọc được, không lỗi trắng |
| T10 | Link chia sẻ của chuyến có ghi chú và xuất phát từ GPS | Dữ liệu giải mã không chứa ghi chú lẫn tọa độ nơi đi, nơi đi ghi "Điểm hẹn", giờ về vẫn là 17:15–18:55 |
| T11 | 2 người: thuyền 250.000đ/người, ăn trưa 100.000đ/người, xăng 86.000đ/nhóm, vé Hang Múa chưa có giá | Tổng 786.000đ, mỗi người 393.000đ, báo thiếu 1 khoản |
| T12 | Nhập tay 200 phút cho chặng tới Hang Múa, tải lại trang | Số phút còn nguyên, mức nhanh và chậm của chặng đó đều là 200 phút |

## 10. Từ v1 sang v2

| Màn v1 | v2 |
|---|---|
| 01, 02, 02a, 02b, N1 | K1 |
| 03, 03a, 03b, N4 | K2 |
| 04, 04a, S5 | K3 |
| 05, 05a, 09b, E2, E3, E4, S1, S3, S4 | L1 và trạng thái của nó |
| 07, 07a, 07b | L2 |
| 06 | L3 |
| 08, 08a, 08b | L4 |
| 10, 10a | D1 (bỏ phần thời tiết vì chưa có nguồn) |
| 09, 09a, 09c, E1, S2 | C1, Đã lưu |
| 11, 11a | X1 |
| 11b, 11c | Bỏ: link không có hạn và không thu hồi |
| 12, 12a, 12b, 12c, S6, N7, N8 | Bỏ: không có quản trị trên web |
| N2, N3, N5 | Gộp vào `/tinh-thanh`: tìm kiếm, bản đồ và danh sách tỉnh. Đổi màu theo mục 8 |
| N6, N9, N10 | Giữ như web hiện tại, chỉ đổi màu theo mục 8 |

Thứ tự làm: (1) hàm `schedule` và test T1–T5; (2) component dải giờ; (3) L1 và L2 thay phần mock; (4) K1, K2 và đổi `/api/plan`; (5) L3, L4, C1. Tìm kiếm cả nước phải sang `/tinh-thanh` trước khi K1 thay trang chủ. Font đổi từ Inter sang Be Vietnam Pro trong `web/src/app/layout.tsx` ở bước (2).

Link cũ `/goi-y/[intent]` chuyển hướng về `/goi-y?intent=…` và giữ các tham số khác: `du-lich` → `travel`, `hen-ho` → `date`, `an-uong` → `food`, `ca-phe` → `cafe`, `gia-dinh` → `family`.

## 11. Cần bạn quyết định

1. **Tên:** web đang ghi "Đi Đâu Việt Nam", thiết kế ghi "ĐiĐâuĐi". Bản này dùng ĐiĐâuĐi.
2. **Chia sẻ không thu hồi được** để khỏi cần máy chủ và đăng nhập. Nếu bắt buộc thu hồi, pha 2 phải thêm API ghi và bảng D1.
3. **Dữ liệu trước khi phát hành:** giờ mở cửa cho các điểm quanh Hà Nội và Ninh Bình, cùng ít nhất 4 chỗ ăn ở Ninh Bình (hiện có 0).
