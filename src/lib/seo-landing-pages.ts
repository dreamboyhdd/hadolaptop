import type { LaptopFilterInput } from "./laptop-filter";
import type { SeoFaqItem } from "./seo";
import { deriveShortArea } from "./brand-defaults";
import { prisma } from "./prisma";

export interface SeoLandingPageConfig {
  slug: string;
  label: string;
  badge: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  filter: LaptopFilterInput;
  faqs: SeoFaqItem[];
}

export const SEO_LANDING_PAGES: SeoLandingPageConfig[] = [
  {
    slug: "laptop-gaming-duoi-15-trieu",
    label: "Laptop Gaming dưới 15 triệu",
    badge: "GAMING < 15TR",
    h1: "Laptop Gaming Cũ Dưới 15 Triệu Nguyên Zin, Card Rời RTX",
    metaTitle: "Laptop Gaming Cũ Dưới 15 Triệu RTX Nguyên Zin • Bao Test 7 Ngày | {shortArea}",
    metaDescription:
      "Tuyển chọn laptop gaming cũ dưới 15 triệu (RTX 2050, RTX 3050, RTX 3050Ti) test kỹ 15 bước tại {storeName} ({address}). Bảo hành 1–12 tháng.",
    intro:
      "Tổng hợp các mẫu laptop gaming tầm giá dưới 15 triệu sở hữu CPU hiệu năng cao (Intel Gen 11/12 H-Series hoặc Ryzen H) kết hợp GPU rời GTX/RTX chiến mượt Valorant, CS2, GTA V, FC Online và làm đồ họa 2D/3D.",
    filter: {
      maxPrice: 15_000_000,
      useCase: "gaming",
      inStock: true,
      sort: "newest",
    },
    faqs: [
      {
        question: "Laptop gaming dưới 15 triệu có chơi mượt game nặng và làm đồ họa không?",
        answer:
          "Trong tầm giá 10–15 triệu tại shop, các mẫu trang bị RTX 2050 / RTX 3050 / RTX 3050Ti kết hợp RAM 16GB chiến mượt hầu hết game eSports ở mức High và đáp ứng tốt Premiere, AutoCAD, Blender cơ bản.",
      },
      {
        question: "Mua laptop gaming cũ dưới 15 triệu được bảo hành như thế nào?",
        answer:
          "Tất cả máy đều được kiểm tra kỹ 15 bước phần cứng, bao test đổi trả hoặc hoàn tiền trong 7 ngày đầu và bảo hành phần cứng từ 1 đến 12 tháng.",
      },
    ],
  },
  {
    slug: "laptop-gaming-tan-binh",
    label: "Laptop Gaming Tân Bình",
    badge: "KHU VỰC TÂN BÌNH",
    h1: "Mua Laptop Gaming Uy Tín Tại {shortArea} — Xem Máy & Test Trực Tiếp",
    metaTitle: "Laptop Gaming {shortArea} Giá Tốt • Kiểm Tra 15 Bước | {storeName}",
    metaDescription:
      "Địa chỉ mua laptop gaming cũ nguyên zin tại {address}. Test FPS, nhiệt độ thực tế tại chỗ, bao test 7 ngày, hỗ trợ thu cũ đổi mới.",
    intro:
      "Bạn đang tìm mua laptop gaming tại {shortArea} hoặc khu vực TP.HCM? Ghé trực tiếp {storeName} ({address}) để test nhiệt độ, stress test CPU/GPU, kiểm tra màn hình và bàn phím trước khi xuống tiền.",
    filter: {
      useCase: "gaming",
      inStock: true,
      sort: "newest",
    },
    faqs: [
      {
        question: "Có thể đến trực tiếp cửa hàng tại {shortArea} để test game trước khi mua không?",
        answer:
          "Hoàn toàn được. Bạn có thể đặt lịch hoặc ghé thẳng {address} để kiểm tra ngoại hình, test nhiệt độ GPU/CPU và trải nghiệm thực tế trước khi thanh toán.",
      },
      {
        question: "Shop có hỗ trợ giao nhanh trong ngày tại TP.HCM không?",
        answer:
          "Shop hỗ trợ giao nhanh nội thành miễn phí trong bán kính 20km, khách nhận máy kiểm tra đúng cấu hình mới thanh toán.",
      },
    ],
  },
  {
    slug: "laptop-do-hoa-rtx",
    label: "Laptop Đồ Họa & Creator RTX",
    badge: "CREATOR & RTX",
    h1: "Laptop Đồ Họa Card Rời RTX, Màn Chuẩn Màu Cho Designer & Kỹ Thuật",
    metaTitle: "Laptop Đồ Họa Cũ Card Rời RTX Màn Chuẩn Màu | {storeName}",
    metaDescription:
      "Chuyên laptop đồ họa 2D/3D, dựng phim Premiere, AutoCAD, SolidWorks có GPU RTX, RAM 16GB–32GB nguyên zin tại {storeName} ({shortArea}).",
    intro:
      "Danh sách laptop tối ưu cho thiết kế đồ họa, render video, kiến trúc và kỹ thuật với card đồ họa rời RTX, màn hình độ phủ màu cao hoặc độ phân giải sắc nét, tản nhiệt ổn định khi render dài.",
    filter: {
      useCase: "design",
      inStock: true,
      sort: "newest",
    },
    faqs: [
      {
        question: "Làm AutoCAD, SketchUp, Premiere nên chọn cấu hình tối thiểu nào?",
        answer:
          "Bạn nên chọn CPU dòng H hoặc Ultra/Apple Silicon, RAM tối thiểu 16GB (ưu tiên nâng cấp được lên 32GB) và GPU rời RTX 3050 trở lên để preview mượt và xuất file nhanh.",
      },
      {
        question: "Shop có hỗ trợ nâng cấp sẵn RAM 32GB hoặc SSD 1TB không?",
        answer:
          "Có, bạn có thể chọn gói nâng cấp RAM/SSD trực tiếp trên từng trang sản phẩm với giá ưu đãi khi mua kèm máy.",
      },
    ],
  },
  {
    slug: "laptop-cho-dan-it-lap-trinh",
    label: "Laptop cho Dân IT & Lập trình",
    badge: "IT / CODE / DEV",
    h1: "Laptop Cho Dân IT, Lập Trình Viên & Sinh Viên Công Nghệ Thông Tin",
    metaTitle: "Laptop Cho Dân IT & Lập Trình Viên • RAM 16GB+ Bền Bỉ | {storeName}",
    metaDescription:
      "Laptop lập trình viên, sinh viên IT gõ phím êm, đa nhiệm Docker/IDE mượt (ThinkPad, Dell Latitude/XPS, MacBook) giá tốt tại {storeName}.",
    intro:
      "Tuyển chọn các dòng laptop được kỹ sư phần mềm và sinh viên IT ưa chuộng nhờ bàn phím gõ sướng, chạy Docker/VS Code/Android Studio ổn định, hỗ trợ tốt Linux/Windows và pin bền bỉ.",
    filter: {
      useCase: "office",
      ram: "16GB",
      inStock: true,
      sort: "newest",
    },
    faqs: [
      {
        question: "Sinh viên IT và lập trình viên nên chọn RAM 8GB hay 16GB?",
        answer:
          "Nên ưu tiên 16GB RAM trở lên để chạy đồng thời trình duyệt nhiều tab, IDE, Docker và máy ảo không bị giật lag.",
      },
      {
        question: "Có hỗ trợ cài đặt sẵn hệ điều hành và phần mềm văn phòng/dev cơ bản không?",
        answer:
          "Shop hỗ trợ cài đặt sạch sẽ Windows/driver và phần mềm cần thiết trọn đời máy hoàn toàn miễn phí.",
      },
    ],
  },
  {
    slug: "laptop-van-phong-sinh-vien",
    label: "Laptop Văn phòng & Sinh viên",
    badge: "VĂN PHÒNG / HỌC TẬP",
    h1: "Laptop Văn Phòng & Sinh Viên Bền Bỉ, Giá Tốt Nguyên Zin",
    metaTitle: "Laptop Văn Phòng & Sinh Viên Cũ Nguyên Zin Giá Tốt | {storeName}",
    metaDescription:
      "Laptop văn phòng, kế toán, sinh viên mượt mà Word/Excel/Zoom, pin tốt, nguyên zin 100%, bao test 7 ngày tại {storeName} ({shortArea}).",
    intro:
      "Các mẫu laptop văn phòng tuyển chọn kỹ từ Dell, HP, Lenovo ThinkPad, Asus, Acer hoạt động êm ái, bền bỉ cho công việc hành chính, kế toán, bán hàng online và học tập đại học.",
    filter: {
      useCase: "office",
      inStock: true,
      sort: "price_asc",
    },
    faqs: [
      {
        question: "Laptop văn phòng cũ pin dùng thực tế được bao lâu?",
        answer:
          "Shop kiểm tra kỹ độ chai pin trong quy trình test 15 bước và ghi rõ tình trạng pin thực tế trên từng máy (thường đạt 3–6 giờ tác vụ văn phòng tùy dòng).",
      },
    ],
  },
  {
    slug: "laptop-mong-nhe-duoi-1-4kg",
    label: "Laptop Mỏng nhẹ < 1.4kg",
    badge: "ULTRABOOK < 1.4KG",
    h1: "Laptop Ultrabook Mỏng Nhẹ Dưới 1.4kg Dễ Mang Đi Làm & Công Tác",
    metaTitle: "Laptop Mỏng Nhẹ Dưới 1.4kg Di Động Cao • Nguyên Zin | {storeName}",
    metaDescription:
      "Kho laptop mỏng nhẹ dưới 1.4kg (Dell XPS, ThinkPad X1/T14s, MacBook Air, LG Gram, Asus Zenbook) nguyên zin tại {storeName} ({shortArea}).",
    intro:
      "Dành cho người hay di chuyển, doanh nhân và sinh viên cần chiếc máy gọn nhẹ bỏ vừa balo/túi xách, vỏ kim loại hoặc carbon chắc chắn, màn hình sắc nét.",
    filter: {
      weight: "light",
      inStock: true,
      sort: "newest",
    },
    faqs: [
      {
        question: "Laptop mỏng nhẹ dưới 1.4kg có dễ bị nóng khi làm việc văn phòng không?",
        answer:
          "Các dòng Ultrabook cao cấp trang bị chip tiết kiệm điện U/P hoặc Apple Silicon nên chạy rất mát và êm khi làm việc văn phòng, họp Zoom, lướt web.",
      },
    ],
  },
  {
    slug: "laptop-duoi-10-trieu",
    label: "Laptop Giá Rẻ dưới 10 triệu",
    badge: "GIÁ RẺ < 10TR",
    h1: "Laptop Cũ Tuyển Chọn Dưới 10 Triệu Chất Lượng, Nguyên Zin",
    metaTitle: "Laptop Cũ Dưới 10 Triệu Nguyên Zin • Bảo Hành Uy Tín | {storeName}",
    metaDescription:
      "Tìm mua laptop cũ dưới 10 triệu nguyên zin chưa qua sửa chữa, SSD NVMe tốc độ cao, bao test 7 ngày tại {storeName} ({address}).",
    intro:
      "Phân khúc tiết kiệm dưới 10 triệu nhưng vẫn đảm bảo máy nguyên zin, SSD NVMe khởi động nhanh và được kiểm tra nghiêm ngặt 15 bước trước khi lên kệ.",
    filter: {
      maxPrice: 10_000_000,
      inStock: true,
      sort: "price_asc",
    },
    faqs: [
      {
        question: "Tầm giá dưới 10 triệu có mua được máy RAM 16GB hoặc card rời không?",
        answer:
          "Có! Tại shop luôn có các mẫu văn phòng RAM 16GB hoặc một số mẫu gaming tầm trung RTX 2050/GTX giá quanh 8–10 triệu.",
      },
    ],
  },
  {
    slug: "laptop-cu-nguyen-zin-hcm",
    label: "Laptop Cũ Nguyên Zin TP.HCM",
    badge: "NGUYÊN ZIN 100%",
    h1: "Laptop Cũ Nguyên Zin TP.HCM — Kiểm Tra Kỹ 15 Bước Minh Bạch",
    metaTitle: "Laptop Cũ Nguyên Zin TP.HCM Uy Tín • Test Kỹ 15 Bước | {storeName}",
    metaDescription:
      "Mua laptop cũ nguyên zin tại TP.HCM ({address}). Cam kết main zin chưa sửa chữa, bao test 7 ngày, bảo hành 1–12 tháng, hỗ trợ thu cũ đổi mới.",
    intro:
      "Tất cả laptop tại {storeName} đều trải qua quy trình kiểm tra 15 bước từ ngoại hình, màn hình, pin, loa, cổng kết nối đến stress test tản nhiệt, công khai minh bạch tình trạng từng máy.",
    filter: {
      inStock: true,
      sort: "newest",
    },
    faqs: [
      {
        question: "Làm sao biết máy tại shop còn nguyên zin chưa sửa main?",
        answer:
          "Shop cam kết bằng phiếu bảo hành và khuyến khích khách kiểm tra trực tiếp tại cửa hàng hoặc mang theo kỹ thuật viên kiểm tra cùng.",
      },
      {
        question: "Shop có nhận thu cũ đổi mới laptop không?",
        answer:
          "Có, bạn có thể định giá online trước tại mục Thu cũ đổi mới và mang máy đến shop để lên đời máy mới nhanh chóng.",
      },
    ],
  },
];

export function getSeoLandingPageBySlug(
  slug: string,
  list: SeoLandingPageConfig[] = SEO_LANDING_PAGES
): SeoLandingPageConfig | undefined {
  return list.find((p) => p.slug === slug);
}

export function parseSeoLandingPagesJson(
  raw?: string | null
): SeoLandingPageConfig[] {
  if (!raw || !raw.trim()) return SEO_LANDING_PAGES;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter(
        (item): item is SeoLandingPageConfig =>
          Boolean(item && typeof item.slug === "string" && item.slug.trim())
      );
    }
  } catch {
    // fallback to defaults
  }
  return SEO_LANDING_PAGES;
}

export async function getAllSeoLandingPagesFromDb(): Promise<
  SeoLandingPageConfig[]
> {
  try {
    const setting = await prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { seoLandingPagesJson: true },
    });
    return parseSeoLandingPagesJson(setting?.seoLandingPagesJson);
  } catch {
    return SEO_LANDING_PAGES;
  }
}

export async function getSeoLandingPageBySlugFromDb(
  slug: string
): Promise<{
  page: SeoLandingPageConfig | undefined;
  allPages: SeoLandingPageConfig[];
}> {
  const allPages = await getAllSeoLandingPagesFromDb();
  return {
    page: getSeoLandingPageBySlug(slug, allPages),
    allPages,
  };
}

export function resolveLandingPageCopy(
  config: SeoLandingPageConfig,
  setting: {
    storeName: string;
    shortArea?: string | null;
    address: string;
    phone: string;
  }
): SeoLandingPageConfig {
  const shortArea = deriveShortArea(
    setting.shortArea,
    setting.address,
    setting.storeName
  );
  const replaceTokens = (text: string) =>
    text
      .replace(/\{storeName\}/g, setting.storeName)
      .replace(/\{shortArea\}/g, shortArea)
      .replace(/\{address\}/g, setting.address)
      .replace(/\{phone\}/g, setting.phone);

  return {
    ...config,
    h1: replaceTokens(config.h1),
    metaTitle: replaceTokens(config.metaTitle),
    metaDescription: replaceTokens(config.metaDescription),
    intro: replaceTokens(config.intro),
    faqs: config.faqs.map((f) => ({
      question: replaceTokens(f.question),
      answer: replaceTokens(f.answer),
    })),
  };
}
