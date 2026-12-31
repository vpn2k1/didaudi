import type { Illustration } from './images';
import type { Intent } from './types';

export interface Option {
  value: string;
  label: string;
}

export interface IntentConfig {
  id: Intent;
  slug: string;
  title: string;
  short: string;
  description: string;
  image: Illustration;
  /** Địa điểm lấy ảnh thật làm ảnh bìa (nếu có ảnh). */
  photoSlug: string;
  cta: string;
  /** Sở thích để lọc ở màn Chọn chuyến (khớp PREF_TAGS trong be/src/services/planner.ts). */
  prefs: Option[];
}

/** Ngân sách mỗi người → mức giá ước tính tối đa (0–4). */
export const BUDGETS: Option[] = [
  { value: '', label: 'Không giới hạn' },
  { value: '1', label: 'Dưới 100k' },
  { value: '2', label: 'Tới 300k' },
  { value: '3', label: 'Tới 700k' },
];

export const INTENTS: IntentConfig[] = [
  {
    id: 'travel',
    slug: 'du-lich',
    title: 'Du lịch & chụp ảnh',
    short: 'Du lịch',
    description: 'Điểm tham quan, chụp ảnh gần nhau, đi về trong ngày.',
    image: 'karst', photoSlug: 'trang-an',
    cta: 'Tìm điểm chụp ảnh',
    prefs: [
      { value: 'thien-nhien', label: '🌿 Thiên nhiên' },
      { value: 'song-ao', label: '📸 Check-in sống ảo' },
      { value: 'van-hoa', label: '🏛️ Văn hóa – lịch sử' },
      { value: 'tam-linh', label: '🛕 Tâm linh' },
      { value: 'bien', label: '🏖️ Biển' },
      { value: 'lang-co', label: '🏮 Làng cổ' },
    ],
  },
  {
    id: 'date',
    slug: 'hen-ho',
    title: 'Hẹn hò',
    short: 'Hẹn hò',
    description: 'Ăn, dạo và cà phê vừa khoảng giờ bạn rảnh.',
    image: 'date', photoSlug: 'ho-hoan-kiem',
    cta: 'Lên lịch hẹn hò',
    prefs: [
      { value: 'lang-man', label: '💕 Lãng mạn' },
      { value: 'soi-dong', label: '🎉 Sôi động' },
      { value: 'am-thuc', label: '😋 Ăn ngon' },
      { value: 'van-hoa', label: '🏛️ Văn hóa' },
    ],
  },
  {
    id: 'food',
    slug: 'an-uong',
    title: 'Ăn uống',
    short: 'Ăn uống',
    description: 'Quán ăn và chỗ ngồi tiếp gần đó.',
    image: 'pho', photoSlug: 'pho-thin',
    cta: 'Tìm quán ăn',
    prefs: [
      { value: 'pho', label: 'Phở' },
      { value: 'bun-cha', label: 'Bún chả' },
      { value: 'bun', label: 'Bún' },
      { value: 'cha-ca', label: 'Chả cá' },
      { value: 'banh-mi', label: 'Bánh mì' },
      { value: 'banh-cuon', label: 'Bánh cuốn' },
      { value: 'xoi', label: 'Xôi' },
      { value: 'mi-quang', label: 'Mì Quảng' },
      { value: 'banh-xeo', label: 'Bánh xèo' },
      { value: 'che', label: 'Chè' },
      { value: 'nha-hang', label: 'Nhà hàng' },
    ],
  },
  {
    id: 'cafe',
    slug: 'ca-phe',
    title: 'Cà phê',
    short: 'Cà phê',
    description: 'Quán cà phê view đẹp, cà phê trứng, quán cổ kính yên tĩnh.',
    image: 'coffee', photoSlug: 'cafe-giang',
    cta: 'Tìm quán cà phê',
    prefs: [
      { value: 'view-dep', label: '🌅 View đẹp' },
      { value: 'dac-san', label: '🥚 Cà phê trứng' },
      { value: 'co-kinh', label: '🕰️ Cổ kính' },
      { value: 'yen-tinh', label: '🤫 Yên tĩnh' },
    ],
  },
  {
    id: 'family',
    slug: 'gia-dinh',
    title: 'Gia đình & vui chơi',
    short: 'Gia đình',
    description: 'Khu vui chơi, công viên, chỗ ăn hợp cả nhà.',
    image: 'funpark', photoSlug: 'ba-na-hills',
    cta: 'Gợi ý cho cả nhà',
    prefs: [],
  },
];

export const intentBySlug = (slug: string) => INTENTS.find((i) => i.slug === slug);
