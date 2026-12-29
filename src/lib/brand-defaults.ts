export interface BrandConfigFields {
  storeName: string;
  shortArea: string;
  regionName: string;
  tagline: string;
  phone: string;
  zaloUrl: string;
  facebookUrl: string;
  supportEmail: string;
  address: string;
  googleMapUrl: string;
  workingHours: string;
  announcementText: string;
  footerDescription: string;
  siteUrl: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
}

export const DEFAULT_BRAND: BrandConfigFields = {
  storeName: "Hado Laptop Gaming",
  shortArea: "Tân Bình",
  regionName: "TP. Hồ Chí Minh",
  tagline: "Máy Chất, Giá Mềm, Chiến Game Êm",
  phone: "0817762211",
  zaloUrl: "https://zalo.me/0817762211",
  facebookUrl: "https://www.facebook.com/profile.php?id=100009512213400",
  supportEmail: "",
  address: "30/7 Nguyễn Hiến Lê, Phường 13, Tân Bình",
  googleMapUrl: "https://maps.app.goo.gl/NAfvD5RhbU7hehMy9",
  workingHours: "08:30 – 21:00 (Thứ 2 – Chủ Nhật)",
  announcementText:
    "Bao test 7 ngày đổi trả, bảo hành từ 1 đến 12 tháng • Xem máy trực tiếp tại cửa hàng.",
  footerDescription:
    "Chuyên laptop văn phòng, kỹ thuật, gaming & đồ họa tuyển chọn nguyên zin, minh bạch từng linh kiện.",
  siteUrl: "",
  seoTitle: "",
  seoDescription: "",
  seoKeywords: "",
};

/**
 * Suy ra tên khu vực ngắn gọn (vd: "Tân Bình", "Cầu Giấy", "Quận 1") từ shortArea hoặc đoạn cuối địa chỉ.
 */
export function deriveShortArea(
  shortArea?: string | null,
  address?: string | null,
  storeName?: string | null
): string {
  const cleanShort = shortArea?.trim();
  if (cleanShort) return cleanShort;

  if (address && address.trim()) {
    const parts = address
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      const last = parts[parts.length - 1];
      if (last.length <= 28) return last;
    }
  }

  return storeName?.trim() || DEFAULT_BRAND.shortArea;
}

export function buildDefaultLaptopFaqs(brand: {
  storeName?: string | null;
  address?: string | null;
  regionName?: string | null;
}): Array<{ question: string; answer: string }> {
  const addr = brand.address?.trim() || DEFAULT_BRAND.address;
  const region = brand.regionName?.trim();
  const innerCityText = region ? `nội thành ${region}` : "nội thành";
  return [
    {
      question: "Máy có được bao test và bảo hành chính thức không?",
      answer: `Có. Toàn bộ máy được bao test 7 ngày 1 đổi 1 (hoặc hoàn tiền 100% nếu có lỗi phần cứng) và bảo hành phần cứng tại cửa hàng (${addr}).`,
    },
    {
      question: "Tôi có thể kiểm tra cấu hình thực tế, pin và ổ cứng trước khi mua không?",
      answer:
        "Hoàn toàn được. Bạn có thể test trực tiếp tại shop bằng CPU-Z, CrystalDiskInfo, kiểm tra độ chai pin, màn hình và ngoại hình thoải mái trước khi thanh toán.",
    },
    {
      question: "Cửa hàng có hỗ trợ nâng cấp RAM/SSD và cài phần mềm không?",
      answer:
        "Có. Shop hỗ trợ nâng cấp RAM/SSD giá ưu đãi theo nhu cầu và cài đặt miễn phí Windows, Office cùng các phần mềm văn phòng/đồ họa trong 1 năm.",
    },
    {
      question:
        "Tôi ở xa hoặc bận có thể đặt giao tận nơi và kiểm tra máy rồi mới trả tiền không?",
      answer: `Có. Shop giao nhanh ${innerCityText} trong 1–2 giờ và hỗ trợ ship COD toàn quốc, cho phép mở kiểm tra đúng máy, đúng cấu hình trước khi thanh toán.`,
    },
  ];
}

export function resolveEffectiveSeoMeta(setting: Partial<BrandConfigFields>) {
  const storeName = setting.storeName?.trim() || DEFAULT_BRAND.storeName;
  const tagline = setting.tagline?.trim() || DEFAULT_BRAND.tagline;
  const address = setting.address?.trim() || DEFAULT_BRAND.address;
  const phone = setting.phone?.trim() || DEFAULT_BRAND.phone;
  const area = deriveShortArea(setting.shortArea, address, storeName);
  const areaLower = area.toLowerCase();
  const brandLower = storeName.toLowerCase();

  const defaultTitle = tagline.toLowerCase().startsWith(brandLower)
    ? tagline
    : `${storeName} | ${tagline}`;
  const title = setting.seoTitle?.trim() || defaultTitle;

  const defaultDesc = `${storeName} – Cửa hàng chuyên laptop gaming, đồ họa, văn phòng & MacBook nguyên zin tại ${address}. Bảo hành từ 1 đến 12 tháng, bao test 7 ngày. Hotline ${phone}.`;
  const description = setting.seoDescription?.trim() || defaultDesc;

  const ogDescription =
    setting.seoDescription?.trim() ||
    `${storeName} – Laptop nguyên zin tuyển chọn, bảo hành 1 - 12 tháng tại ${address}. Gọi ${phone}.`;

  const customKeywords = (setting.seoKeywords || "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  const keywords =
    customKeywords.length > 0
      ? customKeywords
      : Array.from(
          new Set([
            brandLower,
            "hado laptop",
            "laptop gaming giá tốt",
            `mua laptop ${areaLower}`,
            `laptop uy tín ${areaLower}`,
            "laptop văn phòng giá tốt",
            `laptop gaming ${areaLower}`,
          ])
        );

  return {
    title,
    ogTitle: title,
    description,
    ogDescription,
    keywords,
  };
}
