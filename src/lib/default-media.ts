export interface DefaultImageSlotDef {
  slotKey: string;
  label: string;
  description: string;
  recommendedSize: string;
  placeholderColor: string;
  defaultImageUrl: string;
}

export const DEFAULT_IMAGE_SLOTS: DefaultImageSlotDef[] = [
  {
    slotKey: "store_logo",
    label: "Logo Cửa Hàng",
    description: "Hiển thị ở góc trên bên trái thanh điều hướng (Desktop & Mobile).",
    recommendedSize: "120×120 px (PNG vuông)",
    placeholderColor: "#142747",
    defaultImageUrl: "/defaults/store-logo.png",
  },
  {
    slotKey: "store_favicon",
    label: "Logo Favicon (Tab Trình Duyệt)",
    description: "Biểu tượng nhỏ hiển thị trên tab trình duyệt & kết quả tìm kiếm Google.",
    recommendedSize: "64×64 px hoặc 128×128 px (PNG)",
    placeholderColor: "#0a1629",
    defaultImageUrl: "/defaults/favicon.png",
  },
  {
    slotKey: "hero_banner",
    label: "Banner Showcase Trang Chủ",
    description: "Khung hình lớn bên phải phần Hero trang chủ.",
    recommendedSize: "1280×720 px (16:9)",
    placeholderColor: "#172554",
    defaultImageUrl: "/defaults/hero-banner.png",
  },
  {
    slotKey: "promo_banner",
    label: "Banner Khuyến Mãi / Cộng Đồng",
    description: "Khung banner ưu đãi hoặc hình ảnh cửa hàng thực tế ở phần cuối trang.",
    recommendedSize: "1200×400 px",
    placeholderColor: "#1e1b4b",
    defaultImageUrl: "/defaults/promo-banner.png",
  },
  {
    slotKey: "seo_og_default",
    label: "Ảnh Chia Sẻ Mạng Xã Hội (OG Image)",
    description: "Ảnh hiển thị khi gửi link trang web qua Zalo, Facebook.",
    recommendedSize: "1200×630 px",
    placeholderColor: "#0f292e",
    defaultImageUrl: "/defaults/og-image.png",
  },
];

export const DEFAULT_SLOT_IMAGE_MAP: Record<string, string> = Object.fromEntries(
  DEFAULT_IMAGE_SLOTS.map((s) => [s.slotKey, s.defaultImageUrl])
);
