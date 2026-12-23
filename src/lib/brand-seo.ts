import { prisma } from "./prisma";
import { slugifyVi } from "./format";
import type { SeoFaqItem } from "./seo";
import { deriveShortArea } from "./brand-defaults";

export interface BrandSeoProfile {
  slug: string;
  name: string;
  badge: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  highlights: string[];
  faqs: SeoFaqItem[];
}

const CURATED_BRANDS: Record<
  string,
  Omit<BrandSeoProfile, "slug" | "name"> & { displayName: string }
> = {
  dell: {
    displayName: "Dell",
    badge: "DELL LATITUDE / XPS / PRECISION",
    h1: "Laptop Dell Cũ Nguyên Zin — Latitude, XPS, Precision, Gaming G-Series",
    metaTitle: "Laptop Dell Cũ Nguyên Zin Giá Tốt • Bao Test 7 Ngày | {storeName}",
    metaDescription:
      "Kho laptop Dell cũ tuyển chọn (Dell Latitude, XPS, Precision, Inspiron, G15) kiểm tra 15 bước tại {storeName} ({shortArea}). Bảo hành 1–12 tháng.",
    intro:
      "Laptop Dell nổi tiếng với độ bền bỉ, linh kiện dễ thay thế và hiệu năng ổn định lâu dài. Từ Dell Latitude chuẩn doanh nhân, XPS mỏng nhẹ cao cấp đến Precision đồ họa & Dell G-Series gaming, tất cả đều được test kỹ 15 bước tại {storeName}.",
    highlights: [
      "Dell Latitude: Siêu bền, chuẩn quân đội Mỹ, bàn phím gõ êm cho văn phòng & IT",
      "Dell XPS: Thiết kế nhôm CNC sang trọng, màn hình viền siêu mỏng chuẩn màu",
      "Dell Precision & G-Series: Hiệu năng cao cho kỹ thuật, CAD 3D và chơi game",
    ],
    faqs: [
      {
        question: "Nên chọn Dell Latitude, Dell XPS hay Dell Inspiron cũ?",
        answer:
          "Nếu cần máy bền bỉ, dễ nâng cấp để đi làm/học IT hãy chọn Dell Latitude; cần thiết kế mỏng đẹp màn sắc nét chọn Dell XPS; cần cấu hình cao giá mềm chọn Inspiron hoặc Dell G-Series.",
      },
      {
        question: "Laptop Dell cũ tại {storeName} có bảo hành thế nào?",
        answer:
          "Toàn bộ laptop Dell đều được bao test 7 ngày đổi trả miễn phí và bảo hành phần cứng từ 1 đến 12 tháng tại {address}.",
      },
    ],
  },
  lenovo: {
    displayName: "Lenovo",
    badge: "THINKPAD / LEGION / LOQ / IDEAPAD",
    h1: "Laptop Lenovo Cũ Nguyên Zin — ThinkPad, Legion, LOQ, Yoga Giá Tốt",
    metaTitle: "Laptop Lenovo Cũ (ThinkPad, Legion, LOQ) Nguyên Zin | {storeName}",
    metaDescription:
      "Chuyên laptop Lenovo cũ tuyển chọn: ThinkPad bền bỉ cho dân IT, Lenovo Legion & LOQ gaming tản nhiệt mát tại {storeName} ({shortArea}).",
    intro:
      "Lenovo là thương hiệu được giới lập trình viên và game thủ yêu thích nhất nhờ bàn phím ThinkPad huyền thoại cùng hệ thống tản nhiệt Legion/LOQ vượt trội trong tầm giá.",
    highlights: [
      "Lenovo ThinkPad (T14, X1 Carbon, P-Series): Bàn phím số 1 cho lập trình & văn phòng",
      "Lenovo Legion & LOQ: Tản nhiệt mát, màn đẹp, GPU RTX ăn đủ điện chiến game mượt",
      "Lenovo Yoga & IdeaPad: Mỏng nhẹ linh hoạt, giá dễ tiếp cận cho sinh viên",
    ],
    faqs: [
      {
        question: "Laptop Lenovo Legion cũ chơi game có bị nóng không?",
        answer:
          "Legion và LOQ nổi tiếng với hệ thống tản nhiệt 2 quạt lớn, thoát nhiệt tốt. Tại {storeName}, mọi máy đều được vệ sinh và tra keo tản nhiệt mới trước khi giao khách.",
      },
      {
        question: "ThinkPad cũ có dễ nâng cấp RAM và SSD không?",
        answer:
          "Hầu hết các dòng ThinkPad T-Series và P-Series hỗ trợ nâng cấp SSD NVMe và RAM rất dễ dàng. Shop hỗ trợ nâng cấp trực tiếp lấy ngay.",
      },
    ],
  },
  asus: {
    displayName: "ASUS",
    badge: "ASUS ROG / TUF / ZENBOOK / VIVOBOOK",
    h1: "Laptop ASUS Cũ Nguyên Zin — ROG, TUF Gaming, Zenbook, Vivobook",
    metaTitle: "Laptop ASUS Cũ (ROG, TUF Gaming, Zenbook) Giá Mềm | {storeName}",
    metaDescription:
      "Mua laptop ASUS cũ nguyên zin: ASUS TUF Gaming, ROG Strix/Zephyrus, Zenbook OLED, Vivobook test kỹ 15 bước tại {storeName} ({shortArea}).",
    intro:
      "ASUS mang đến thiết kế hiện đại, màn hình OLED/IPS tần số quét cao và dải sản phẩm cực rộng từ ASUS TUF/ROG Gaming hầm hố đến Zenbook siêu mỏng nhẹ.",
    highlights: [
      "ASUS ROG & TUF Gaming: Chuẩn bền quân đội, màn 144Hz–240Hz, GPU RTX mạnh mẽ",
      "ASUS Zenbook: Siêu mỏng nhẹ, nhiều mẫu trang bị màn OLED chuẩn màu đồ họa",
      "ASUS Vivobook: Cấu hình tốt trong tầm giá, phù hợp sinh viên & văn phòng",
    ],
    faqs: [
      {
        question: "ASUS TUF Gaming và ROG Strix khác nhau điểm nào?",
        answer:
          "TUF Gaming tối ưu hiệu năng/giá thành với khung máy bền bỉ; ROG Strix & Zephyrus thuộc phân khúc cao cấp hơn với tản nhiệt kim loại lỏng, màn hình đẹp hơn và LED RGB nổi bật.",
      },
    ],
  },
  hp: {
    displayName: "HP",
    badge: "HP ELITEBOOK / ZBOOK / VICTUS / OMEN",
    h1: "Laptop HP Cũ Nguyên Zin — EliteBook, ProBook, ZBook, Victus, Omen",
    metaTitle: "Laptop HP Cũ Nguyên Zin (EliteBook, ZBook, Victus) | {storeName}",
    metaDescription:
      "Tuyển chọn laptop HP cũ vỏ nhôm sang trọng: HP EliteBook, ZBook đồ họa, Victus & Omen gaming nguyên zin tại {storeName} ({shortArea}).",
    intro:
      "Laptop HP ghi điểm nhờ thiết kế vỏ kim loại thanh lịch, loa Bang & Olufsen sắc nét và độ ổn định cao ở dòng doanh nhân EliteBook/ZBook lẫn dòng gaming Victus/Omen.",
    highlights: [
      "HP EliteBook & ProBook: Vỏ nhôm nguyên khối sang trọng, bảo mật tốt, pin bền",
      "HP ZBook: Máy trạm di động chuyên AutoCAD, SolidWorks, dựng phim",
      "HP Victus & Omen: Thiết kế tối giản, vừa đi làm văn phòng vừa chiến game nặng",
    ],
    faqs: [
      {
        question: "HP Victus có phù hợp mang đi làm văn phòng không?",
        answer:
          "Rất phù hợp nhờ ngoại hình trung tính, không quá hầm hố nhưng vẫn sở hữu CPU dòng H và card rời RTX mạnh mẽ.",
      },
    ],
  },
  acer: {
    displayName: "Acer",
    badge: "ACER NITRO / PREDATOR / SWIFT / ASPIRE",
    h1: "Laptop Acer Cũ Nguyên Zin — Nitro 5, Predator Helios, Swift, Aspire",
    metaTitle: "Laptop Acer Cũ (Nitro 5, Predator, Swift) Giá Tốt | {storeName}",
    metaDescription:
      "Kho laptop Acer cũ cấu hình cao giá mềm: Acer Nitro 5/V, Predator gaming, Acer Swift mỏng nhẹ nguyên zin tại {storeName} ({shortArea}).",
    intro:
      "Acer là lựa chọn hàng đầu cho khách hàng muốn cấu hình mạnh nhất trong tầm giá, nổi bật với dòng gaming quốc dân Nitro 5, Predator Helios và Ultrabook siêu nhẹ Acer Swift.",
    highlights: [
      "Acer Nitro 5 & Nitro V: Laptop gaming quốc dân, dễ nâng cấp 2 khe RAM & 2 khe SSD",
      "Acer Predator Helios: Tản nhiệt AeroBlade cao cấp, hiệu năng tối đa",
      "Acer Swift & Aspire: Gọn nhẹ, giá tiết kiệm cho học sinh, sinh viên",
    ],
    faqs: [
      {
        question: "Acer Nitro 5 cũ có nâng cấp thêm được ổ cứng SSD không?",
        answer:
          "Đa số các đời Acer Nitro 5 đều trang bị 2 khe SSD M.2 NVMe và 2 khe RAM rời, nâng cấp cực kỳ linh hoạt tại {storeName}.",
      },
    ],
  },
  apple: {
    displayName: "Apple MacBook",
    badge: "MACBOOK AIR / MACBOOK PRO M1, M2, M3",
    h1: "MacBook Cũ Nguyên Zin — MacBook Air & MacBook Pro Apple Silicon",
    metaTitle: "MacBook Cũ Nguyên Zin (Air/Pro M1, M2, M3) Giá Tốt | {storeName}",
    metaDescription:
      "Chuyên MacBook Air, MacBook Pro cũ nguyên zin không MDM, không iCloud ẩn, pin cao, bao test 7 ngày tại {storeName} ({shortArea}).",
    intro:
      "MacBook sở hữu thời lượng pin vượt trội, màn hình Retina chuẩn màu, trackpad mượt mà và hiệu năng ổn định dài lâu với chip Apple Silicon (M1/M2/M3).",
    highlights: [
      "Cam kết sạch iCloud, không MDM ẩn, kiểm tra kỹ số lần sạc pin (Cycle Count)",
      "MacBook Air M1/M2/M3: Siêu mỏng nhẹ, không quạt êm tuyệt đối, pin 10–14 tiếng",
      "MacBook Pro: Màn hình Promotion sắc nét, tối ưu dựng video Final Cut & lập trình iOS",
    ],
    faqs: [
      {
        question: "Mua MacBook cũ tại {storeName} có cam kết không dính MDM / iCloud không?",
        answer:
          "Shop cam kết 100% máy sạch tài khoản, kiểm tra MDM minh bạch và cho khách reset máy trực tiếp tại chỗ trước khi thanh toán.",
      },
    ],
  },
  msi: {
    displayName: "MSI",
    badge: "MSI KATANA / CYBORG / GF63 / PRESTIGE",
    h1: "Laptop MSI Cũ Nguyên Zin — Katana, Cyborg, Thin GF63, Prestige",
    metaTitle: "Laptop MSI Gaming & Creator Cũ Nguyên Zin Giá Mềm | {storeName}",
    metaDescription:
      "Laptop MSI cũ nguyên zin (MSI GF63, Katana, Cyborg, Modern, Prestige) hiệu năng mạnh, giá tiết kiệm tại {storeName} ({shortArea}).",
    intro:
      "MSI nổi bật ở phân khúc laptop gaming giá tốt với trọng lượng gọn nhẹ hơn mặt bằng chung cùng hiệu năng GPU rời RTX ấn tượng.",
    highlights: [
      "MSI Thin GF63 & Cyborg: Laptop gaming nhẹ ~1.86kg dễ mang đi học, đi làm",
      "MSI Katana & Sword: Hiệu năng gaming ổn định, màn hình 144Hz mượt mà",
      "MSI Modern & Prestige: Thanh lịch, mỏng nhẹ cho văn phòng & sáng tạo nội dung",
    ],
    faqs: [
      {
        question: "Laptop MSI gaming cũ có nặng không?",
        answer:
          "Nhiều mẫu như MSI GF63 hay Cyborg 15 chỉ nặng khoảng 1.85–1.98kg, nhẹ hơn đáng kể so với các dòng gaming truyền thống.",
      },
    ],
  },
  lg: {
    displayName: "LG",
    badge: "LG GRAM SIÊU NHẸ < 1.2KG",
    h1: "Laptop LG Gram Cũ Nguyên Zin — Siêu Nhẹ Dưới 1.2kg, Pin Siêu Trâu",
    metaTitle: "Laptop LG Gram Cũ Siêu Nhẹ Nguyên Zin Giá Tốt | {storeName}",
    metaDescription:
      "Laptop LG Gram cũ nguyên zin siêu nhẹ dưới 1.2kg, chuẩn bền quân đội, pin cả ngày làm việc tại {storeName} ({shortArea}).",
    intro:
      "LG Gram là biểu tượng của dòng Ultrabook siêu nhẹ (chỉ từ 999g – 1.2kg) nhưng vẫn giữ được màn hình lớn sắc nét, đầy đủ cổng kết nối và thời lượng pin ấn tượng.",
    highlights: [
      "Trọng lượng siêu nhẹ hợp kim Magie, đạt chuẩn độ bền quân đội MIL-STD",
      "Màn hình IPS sắc nét, tỷ lệ 16:10 rộng rãi cho làm việc đa nhiệm",
      "Pin dung lượng lớn 72Wh–80Wh dùng thoải mái cả ngày không cần mang sạc",
    ],
    faqs: [
      {
        question: "LG Gram nhẹ như vậy có bền và dễ nâng cấp không?",
        answer:
          "Vỏ hợp kim Magie rất dẻo dai, chịu lực tốt và hầu hết các đời LG Gram còn có sẵn 2 khe SSD M.2 để mở rộng dung lượng.",
      },
    ],
  },
};

export interface ActiveBrandItem {
  slug: string;
  name: string;
  count: number;
}

export async function getActiveBrandsFromDb(): Promise<ActiveBrandItem[]> {
  const rows = await prisma.laptopPost.findMany({
    where: { status: { not: "HIDDEN" } },
    select: { brand: true },
  });

  const map = new Map<string, ActiveBrandItem>();
  for (const row of rows) {
    const clean = row.brand.trim();
    if (!clean) continue;
    const slug = slugifyVi(clean);
    if (!slug) continue;
    const existing = map.get(slug);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(slug, {
        slug,
        name: CURATED_BRANDS[slug]?.displayName || clean,
        count: 1,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export function resolveBrandSeoProfile(
  brandSlug: string,
  fallbackBrandName: string,
  setting: {
    storeName: string;
    shortArea?: string | null;
    address: string;
    phone: string;
  }
): BrandSeoProfile {
  const slug = slugifyVi(brandSlug);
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

  const curated = CURATED_BRANDS[slug];
  if (curated) {
    return {
      slug,
      name: curated.displayName,
      badge: curated.badge,
      h1: replaceTokens(curated.h1),
      metaTitle: replaceTokens(curated.metaTitle),
      metaDescription: replaceTokens(curated.metaDescription),
      intro: replaceTokens(curated.intro),
      highlights: curated.highlights.map(replaceTokens),
      faqs: curated.faqs.map((f) => ({
        question: replaceTokens(f.question),
        answer: replaceTokens(f.answer),
      })),
    };
  }

  const name = fallbackBrandName || brandSlug.toUpperCase();
  return {
    slug,
    name,
    badge: `LAPTOP ${name.toUpperCase()}`,
    h1: `Laptop ${name} Cũ Nguyên Zin Tuyển Chọn Giá Tốt`,
    metaTitle: `Laptop ${name} Cũ Nguyên Zin • Bao Test 7 Ngày | ${setting.storeName}`,
    metaDescription: `Danh sách laptop ${name} cũ nguyên zin kiểm tra 15 bước, bảo hành 1–12 tháng tại ${setting.storeName} (${shortArea}).`,
    intro: `Tổng hợp các mẫu laptop ${name} tuyển chọn nguyên zin, minh bạch tình trạng linh kiện và bảo hành uy tín tại ${setting.storeName} (${setting.address}).`,
    highlights: [
      `Kiểm tra kỹ 15 bước phần cứng trước khi lên kệ`,
      `Bao test 7 ngày đổi trả miễn phí & bảo hành 1–12 tháng`,
      `Hỗ trợ nâng cấp RAM/SSD và thu cũ đổi mới trực tiếp tại shop`,
    ],
    faqs: [
      {
        question: `Mua laptop ${name} cũ tại ${setting.storeName} có được test máy trực tiếp không?`,
        answer: `Bạn có thể ghé trực tiếp ${setting.address} hoặc đặt lịch trước để test kỹ màn hình, bàn phím, pin và hiệu năng trước khi mua.`,
      },
    ],
  };
}
