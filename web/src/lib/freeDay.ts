import { buildTrip, dateOf, type Trip, type TripPlace, type Vehicle } from './trip';

/** 17 điểm ở Hà Nội miễn phí vé vào cổng ngày 1/1/2027, chia thành 5 lộ trình. */
export const FREE_DATE = '2027-01-01';
export const FREE_DAY_PATH = '/mien-phi-1-1';
export const freeDayEnded = (now = new Date()) => dateOf(now.toISOString()) > FREE_DATE;

export interface FreeStop {
  slug: string;
  name: string;
  address: string;
  intro: string;
  minutes: number;
}
export interface FreeRoute {
  id: string;
  title: string;
  vehicle: Vehicle;
  start: string;
  end: string;
  intro: string;
  stops: FreeStop[];
}

export const FREE_ROUTES: FreeRoute[] = [
  {
    id: 'pho-co', title: 'Đi bộ phố cổ', vehicle: 'walk', start: '08:00', end: '13:00',
    intro: 'Bảy điểm nằm gần nhau quanh Hồ Gươm và phố Hàng Buồm. Hợp nhất nếu bạn đi bằng metro hoặc xe buýt.',
    stops: [
      { slug: 'den-ngoc-son', name: 'Đền Ngọc Sơn', address: 'Đinh Tiên Hoàng, Hoàn Kiếm', minutes: 45, intro: 'Đền trên đảo Ngọc giữa Hồ Gươm, đi vào qua cầu Thê Húc.' },
      { slug: 'dinh-kim-ngan', name: 'Đình Kim Ngân', address: '42-44 Hàng Bạc', minutes: 20, intro: 'Đình thờ tổ bách nghệ Hiên Viên, gắn với nghề kim hoàn của phố Hàng Bạc.' },
      { slug: 'nha-co-ma-may', name: 'Ngôi nhà di sản 87 Mã Mây', address: '87 Mã Mây', minutes: 30, intro: 'Nhà ống phố cổ cuối thế kỷ 19, xem cách người Hà Nội xưa vừa ở vừa buôn bán.' },
      { slug: 'trung-tam-giao-luu-van-hoa-pho-co', name: 'Trung tâm Giao lưu văn hóa phố cổ', address: '50 Đào Duy Từ', minutes: 30, intro: 'Nơi trưng bày và giới thiệu văn hóa phố cổ.' },
      { slug: 'trung-tam-van-hoa-nghe-thuat-22-hang-buom', name: 'Di tích 22 Hàng Buồm', address: '22 Hàng Buồm', minutes: 30, intro: 'Hội quán Quảng Đông cũ, tu bổ xong cuối năm 2021, nay là trung tâm văn hóa nghệ thuật.' },
      { slug: 'den-quan-de', name: 'Đền Quan Đế', address: '28 Hàng Buồm', minutes: 20, intro: 'Đền do người Hoa gốc Quảng Đông dựng năm 1819, cách điểm trước vài số nhà.' },
      { slug: 'den-bach-ma', name: 'Đền Bạch Mã', address: '76 Hàng Buồm', minutes: 25, intro: 'Ngôi đền trấn phía đông trong Thăng Long tứ trấn.' },
    ],
  },
  {
    id: 'noi-thanh', title: 'Di sản nội thành', vehicle: 'motorbike', start: '08:00', end: '15:00',
    intro: 'Bốn di tích lớn, mỗi chặng chỉ vài phút xe máy. Nếu ít thời gian, chọn Văn Miếu và Hoàng thành.',
    stops: [
      { slug: 'hoa-lo', name: 'Di tích Nhà tù Hỏa Lò', address: '1 Hỏa Lò, Hoàn Kiếm', minutes: 60, intro: 'Nhà tù thời Pháp thuộc, nay trưng bày về những người tù cách mạng.' },
      { slug: 'van-mieu', name: 'Văn Miếu – Quốc Tử Giám', address: '58 Quốc Tử Giám', minutes: 75, intro: 'Trường đại học đầu tiên của Việt Nam, có Khuê Văn Các và 82 bia tiến sĩ.' },
      { slug: 'hoang-thanh', name: 'Hoàng thành Thăng Long', address: '19C Hoàng Diệu, Ba Đình', minutes: 120, intro: 'Di sản thế giới UNESCO, có Đoan Môn, nền điện Kính Thiên và nhà D67.' },
      { slug: 'den-quan-thanh', name: 'Đền Quán Thánh', address: '190 Quán Thánh, Ba Đình', minutes: 30, intro: 'Đền trấn phía bắc trong Thăng Long tứ trấn, có tượng Huyền Thiên Trấn Vũ bằng đồng.' },
    ],
  },
  {
    id: 'phia-tay', title: 'Phía tây Hà Nội', vehicle: 'motorbike', start: '07:30', end: '18:30',
    intro: 'Chuyến cả ngày qua hai ngôi chùa cổ và làng đá ong. Muốn nhẹ hơn, bỏ Bảo tàng Hà Nội.',
    stops: [
      { slug: 'bao-tang-ha-noi', name: 'Bảo tàng Hà Nội', address: 'Đường Phạm Hùng', minutes: 60, intro: 'Tòa nhà hình kim tự tháp ngược, kể lịch sử và đời sống Thăng Long – Hà Nội.' },
      { slug: 'chua-thay', name: 'Chùa Thầy', address: 'Xã Quốc Oai', minutes: 75, intro: 'Chùa cổ dưới chân núi Sài Sơn, gắn với thiền sư Từ Đạo Hạnh.' },
      { slug: 'chua-tay-phuong', name: 'Chùa Tây Phương', address: 'Huyện Thạch Thất cũ', minutes: 45, intro: 'Chùa trên đồi, nổi tiếng với bộ tượng La Hán bằng gỗ.' },
      { slug: 'duong-lam', name: 'Làng cổ Đường Lâm', address: 'Đường Lâm, Sơn Tây', minutes: 120, intro: 'Làng cổ với nhà và tường đá ong. Nên gửi xe rồi đi bộ trong làng.' },
    ],
  },
  {
    id: 'co-loa', title: 'Thành Cổ Loa', vehicle: 'motorbike', start: '08:00', end: '12:30',
    intro: 'Nửa ngày ở phía bắc sông Hồng, chiều còn kịp vào nội thành.',
    stops: [{ slug: 'di-tich-thanh-co-loa', name: 'Khu di tích Cổ Loa', address: 'Xã Đông Anh', minutes: 120, intro: 'Tòa thành nhiều vòng gắn với An Dương Vương và truyền thuyết nỏ thần.' }],
  },
  {
    id: 'chua-huong', title: 'Chùa Hương', vehicle: 'motorbike', start: '07:00', end: '18:00',
    intro: 'Đi riêng một ngày. Vé vào cổng miễn phí nhưng vẫn trả tiền đò và cáp treo.',
    stops: [{ slug: 'chua-huong', name: 'Khu di tích Hương Sơn (Chùa Hương)', address: 'Bến Yến, xã Hương Sơn', minutes: 300, intro: 'Đi đò trên suối Yến, thăm chùa Thiên Trù và động Hương Tích.' }],
  },
];

export const freeTrip = (route: FreeRoute, places: TripPlace[], origin: Trip['origin'], people: number): Trip => ({
  ...buildTrip({ date: FREE_DATE, start: route.start, end: route.end, origin, vehicle: route.vehicle, people }, places, Object.fromEntries(route.stops.map((s) => [s.slug, s.minutes]))),
  title: route.title,
});
