import type { Prisma } from "@prisma/client";

export interface LaptopFilterInput {
  category?: string | null;
  brand?: string | null;
  q?: string | null;
  status?: string | null;
  inStock?: boolean;
  flashSale?: boolean;
  featured?: boolean;
  minPrice?: number | null;
  maxPrice?: number | null;
  ram?: string | null;
  gpu?: string | null;
  useCase?: string | null;
  weight?: string | null;
  screenSize?: string | null;
  panel?: string | null;
  sort?: string | null;
  canViewHidden?: boolean;
}

export interface SpecFilterableLaptop {
  title: string;
  brand: string;
  cpu: string;
  ram: string;
  ssd: string;
  gpu?: string;
  screen?: string;
  weight?: string;
}

export const USE_CASE_OPTIONS = [
  {
    key: "office",
    label: "Code / Văn phòng / Kế toán",
    shortLabel: "Văn phòng & Code",
    hint: "Bàn phím gõ êm, ổn định, đa nhiệm mượt cho IT, kế toán & sinh viên.",
  },
  {
    key: "design",
    label: "Đồ họa 2D-3D / Edit Video",
    shortLabel: "Đồ họa & Creator",
    hint: "Màn chuẩn màu 100% sRGB / 2K / OLED hoặc GPU RTX / Apple Silicon.",
  },
  {
    key: "gaming",
    label: "Gaming & Kỹ thuật nặng",
    shortLabel: "Gaming / CAD-3D",
    hint: "Card rời RTX / GTX, tản nhiệt lớn và màn hình tần số quét cao.",
  },
  {
    key: "portable",
    label: "Di chuyển nhiều (< 1.4 kg)",
    shortLabel: "Mỏng nhẹ < 1.4kg",
    hint: "Trọng lượng dưới 1.4 kg, gọn nhẹ bỏ balo đi làm, công tác cả ngày.",
  },
] as const;

export const WEIGHT_OPTIONS = [
  { key: "light", label: "Siêu nhẹ (< 1.4 kg)" },
  { key: "medium", label: "Cân đối (1.4 – 1.9 kg)" },
  { key: "heavy", label: "Hiệu năng (>= 2.0 kg)" },
] as const;

export const SCREEN_SIZE_OPTIONS = [
  { key: "13", label: 'Gọn 13" – 13.6"' },
  { key: "14", label: 'Chuẩn 14"' },
  { key: "15", label: 'Lớn 15.6" – 16"+' },
] as const;

export const PANEL_OPTIONS = [
  { key: "fhd", label: "Full HD / FHD+" },
  { key: "2k", label: "2K / 3K / 4K / Retina" },
  { key: "oled", label: "Màn hình OLED" },
  { key: "highhz", label: "120Hz – 165Hz+" },
] as const;

export function parseWeightKg(weight?: string | null): number | null {
  if (!weight) return null;
  const normalized = weight.replace(",", ".");
  const match = normalized.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const val = Number(match[1]);
  return Number.isFinite(val) && val > 0 && val < 10 ? val : null;
}

export function parseScreenInches(screen?: string | null): number | null {
  if (!screen) return null;
  const normalized = screen.replace(",", ".");
  const match = normalized.match(/(\d{2}(?:\.\d+)?)\s*(?:inch|["”''])/i);
  if (match) {
    const val = Number(match[1]);
    return Number.isFinite(val) && val >= 10 && val <= 20 ? val : null;
  }
  const fallback = normalized.match(/^\s*(\d{2}(?:\.\d+)?)\b/);
  if (fallback) {
    const val = Number(fallback[1]);
    return Number.isFinite(val) && val >= 10 && val <= 20 ? val : null;
  }
  return null;
}

function matchesWeight(weight: string | undefined, bucket: string): boolean {
  const kg = parseWeightKg(weight);
  if (kg == null) return false;
  if (bucket === "light") return kg <= 1.4;
  if (bucket === "medium") return kg > 1.4 && kg < 2.0;
  if (bucket === "heavy") return kg >= 2.0;
  return true;
}

function matchesScreenSize(screen: string | undefined, bucket: string): boolean {
  const inch = parseScreenInches(screen);
  if (inch == null) return false;
  if (bucket === "13") return inch >= 12.5 && inch < 14;
  if (bucket === "14") return inch >= 14 && inch < 15;
  if (bucket === "15") return inch >= 15;
  return true;
}

function matchesPanel(screen: string | undefined, panel: string): boolean {
  const s = screen || "";
  if (panel === "oled") return /\boled\b/i.test(s);
  if (panel === "highhz") return /(120|144|165|240)\s*hz/i.test(s);
  if (panel === "2k") {
    return /(2k|2\.5k|2\.8k|3k|3k2k|4k|wqhd|qhd|wqxga|uhd|retina)/i.test(s);
  }
  if (panel === "fhd") {
    return /(full\s*hd|\bfhd\b|wuxga)/i.test(s);
  }
  return true;
}

function matchesUseCase(laptop: SpecFilterableLaptop, useCase: string): boolean {
  const title = laptop.title || "";
  const gpu = laptop.gpu || "";
  const screen = laptop.screen || "";
  const kg = parseWeightKg(laptop.weight);
  const hasDiscreteGamingGpu = /(rtx|gtx|radeon\s*rx|a2000|quadro)/i.test(gpu);

  if (useCase === "portable") {
    return kg != null && kg <= 1.4;
  }
  if (useCase === "gaming") {
    return (
      /(rtx|gtx|radeon\s*rx)/i.test(gpu) &&
      (/(120|144|165|240)\s*hz/i.test(screen) ||
        /(gaming|rog|tuf|legion|nitro|victus|katana|loq|predator|thin\s*gf)/i.test(title))
    );
  }
  if (useCase === "design") {
    return (
      /(rtx\s*(?:3060|3070|4050|4060|4070|a\d{3,4})|quadro|a2000|m1\s*pro|m2|arc)/i.test(
        gpu
      ) ||
      /(100%\s*srgb|dci-p3|adobergb|\boled\b|2k|2\.5k|3k|4k|wqhd|wqxga|retina|uhd)/i.test(
        screen
      ) ||
      /(đồ họa|design|precision|creator)/i.test(title)
    );
  }
  if (useCase === "office") {
    if (
      /(thinkpad|latitude|elitebook|probook|ideapad|inspiron|vivobook|zenbook|gram|macbook\s*air|macbook\s*pro\s*13|văn phòng|lập trình|kế toán)/i.test(
        title
      )
    ) {
      return true;
    }
    return !hasDiscreteGamingGpu && (kg == null || kg <= 1.85);
  }
  return true;
}

export function hasAdvancedPostFilter(input: {
  useCase?: string | null;
  weight?: string | null;
  screenSize?: string | null;
  panel?: string | null;
}): boolean {
  return Boolean(
    input.useCase?.trim() ||
      input.weight?.trim() ||
      input.screenSize?.trim() ||
      input.panel?.trim()
  );
}

export function filterLaptopsBySpecs<T extends SpecFilterableLaptop>(
  items: T[],
  input: {
    useCase?: string | null;
    weight?: string | null;
    screenSize?: string | null;
    panel?: string | null;
  }
): T[] {
  const useCase = input.useCase?.trim() || "";
  const weight = input.weight?.trim() || "";
  const screenSize = input.screenSize?.trim() || "";
  const panel = input.panel?.trim() || "";

  if (!useCase && !weight && !screenSize && !panel) {
    return items;
  }

  return items.filter((item) => {
    if (useCase && !matchesUseCase(item, useCase)) return false;
    if (weight && !matchesWeight(item.weight, weight)) return false;
    if (screenSize && !matchesScreenSize(item.screen, screenSize)) return false;
    if (panel && !matchesPanel(item.screen, panel)) return false;
    return true;
  });
}

export function buildLaptopQueryArgs(input: LaptopFilterInput): {
  where: Prisma.LaptopPostWhereInput;
  orderBy: Prisma.LaptopPostOrderByWithRelationInput[];
} {
  const andClauses: Prisma.LaptopPostWhereInput[] = [];
  const where: Prisma.LaptopPostWhereInput = {};

  if (input.inStock) {
    where.status = "AVAILABLE";
  } else if (!input.canViewHidden) {
    where.status =
      input.status && input.status !== "HIDDEN" ? input.status : { not: "HIDDEN" };
  } else if (input.status) {
    where.status = input.status;
  }

  if (input.flashSale) {
    andClauses.push({
      status: "AVAILABLE",
      flashSalePrice: { gt: 0 },
      flashSaleEndsAt: { gt: new Date() },
    });
  }

  if (input.category) {
    where.category = { slug: input.category };
  }

  if (input.brand) {
    const cleanBrand = input.brand.trim();
    if (cleanBrand) {
      // SQLite LIKE is case-insensitive for ASCII brand names (e.g. Asus / ASUS)
      where.brand = { contains: cleanBrand };
    }
  }

  if (input.featured) {
    where.featured = true;
  }

  if (input.minPrice != null || input.maxPrice != null) {
    where.price = {
      ...(input.minPrice != null ? { gte: input.minPrice } : {}),
      ...(input.maxPrice != null ? { lte: input.maxPrice } : {}),
    };
  }

  if (input.ram) {
    const cleanRam = input.ram.trim();
    const numMatch = cleanRam.match(/^(\d+)\s*GB$/i);
    if (numMatch) {
      const size = numMatch[1];
      andClauses.push({
        OR: [
          { ram: { contains: `${size}GB` } },
          { ram: { contains: `${size} GB` } },
        ],
      });
    } else if (cleanRam) {
      where.ram = { contains: cleanRam };
    }
  }

  if (input.gpu) {
    where.gpu = { contains: input.gpu.trim() };
  }

  if (input.q) {
    const tokens = input.q.trim().split(/\s+/).filter(Boolean).slice(0, 6);
    for (const token of tokens) {
      andClauses.push({
        OR: [
          { title: { contains: token } },
          { brand: { contains: token } },
          { modelCode: { contains: token } },
          { cpu: { contains: token } },
          { ram: { contains: token } },
          { ssd: { contains: token } },
          { gpu: { contains: token } },
          { shortSummary: { contains: token } },
        ],
      });
    }
  }

  if (andClauses.length > 0) {
    where.AND = andClauses;
  }

  const sort = input.sort || "newest";
  const orderBy: Prisma.LaptopPostOrderByWithRelationInput[] =
    sort === "price_asc"
      ? [{ price: "asc" }]
      : sort === "price_desc"
      ? [{ price: "desc" }]
      : sort === "views"
      ? [{ views: "desc" }]
      : sort === "orders"
      ? [{ ordersCount: "desc" }]
      : [{ featured: "desc" }, { createdAt: "desc" }];

  return { where, orderBy };
}

export interface ClientFilterableLaptop extends SpecFilterableLaptop {
  id: string;
  slug: string;
  modelCode?: string;
  shortSummary?: string;
  price: number;
  originalPrice: number | null;
  flashSalePrice?: number | null;
  flashSaleEndsAt?: Date | string | null;
  status: string;
  featured?: boolean;
  views: number;
  ordersCount: number;
  createdAt?: Date | string;
  category: {
    name: string;
    slug: string;
    badgeLabel: string;
  };
}

/**
 * Pure in-memory catalog filter & sort matching `buildLaptopQueryArgs` + `filterLaptopsBySpecs`.
 * Enables 0ms client-side filtering on `/laptop` without server round-trips.
 */
export function filterAndSortLaptopsClient<T extends ClientFilterableLaptop>(
  items: T[],
  input: LaptopFilterInput,
  nowMs = Date.now()
): T[] {
  const activeCat = input.category?.trim() || "";
  const activeBrand = input.brand?.trim().toLowerCase() || "";
  const activeRam = input.ram?.trim() || "";
  const activeGpu = input.gpu?.trim().toLowerCase() || "";
  const queryTokens = (input.q?.trim().toLowerCase() || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6);

  const ramSizeMatch = activeRam.match(/^(\d+)\s*GB$/i);
  const ramSizeNum = ramSizeMatch ? Number(ramSizeMatch[1]) : null;

  let filtered = items.filter((item) => {
    if (input.inStock && item.status !== "AVAILABLE") return false;
    if (!input.canViewHidden && item.status === "HIDDEN") return false;
    if (input.status && input.status !== "HIDDEN" && item.status !== input.status) {
      return false;
    }

    if (input.flashSale) {
      const endMs = item.flashSaleEndsAt ? new Date(item.flashSaleEndsAt).getTime() : 0;
      const isSale =
        item.status === "AVAILABLE" &&
        item.flashSalePrice != null &&
        item.flashSalePrice > 0 &&
        endMs > nowMs;
      if (!isSale) return false;
    }

    if (activeCat && item.category.slug !== activeCat) return false;
    if (activeBrand && !item.brand.toLowerCase().includes(activeBrand)) return false;
    if (input.featured && !item.featured) return false;

    const effectivePrice =
      item.status === "AVAILABLE" &&
      item.flashSalePrice != null &&
      item.flashSalePrice > 0 &&
      item.flashSalePrice < item.price &&
      item.flashSaleEndsAt &&
      new Date(item.flashSaleEndsAt).getTime() > nowMs
        ? item.flashSalePrice
        : item.price;

    if (input.minPrice != null && effectivePrice < input.minPrice) return false;
    if (input.maxPrice != null && effectivePrice > input.maxPrice) return false;

    if (activeRam) {
      const ramLower = (item.ram || "").toLowerCase();
      if (ramSizeNum != null) {
        const hasExact =
          ramLower.includes(`${ramSizeNum}gb`) || ramLower.includes(`${ramSizeNum} gb`);
        // Also match higher RAM (e.g. 32GB/64GB) when user picks "RAM 16GB+"
        const parsedRam = ramLower.match(/(\d+)\s*gb/i);
        const itemRamGb = parsedRam ? Number(parsedRam[1]) : 0;
        if (!hasExact && itemRamGb < ramSizeNum) return false;
      } else if (!ramLower.includes(activeRam.toLowerCase())) {
        return false;
      }
    }

    if (activeGpu && !(item.gpu || "").toLowerCase().includes(activeGpu)) {
      return false;
    }

    if (queryTokens.length > 0) {
      const haystack = [
        item.title,
        item.brand,
        item.modelCode || "",
        item.cpu,
        item.ram,
        item.ssd,
        item.gpu || "",
        item.shortSummary || "",
      ]
        .join(" ")
        .toLowerCase();
      for (const token of queryTokens) {
        if (!haystack.includes(token)) return false;
      }
    }

    return true;
  });

  if (hasAdvancedPostFilter(input)) {
    filtered = filterLaptopsBySpecs(filtered, {
      useCase: input.useCase,
      weight: input.weight,
      screenSize: input.screenSize,
      panel: input.panel,
    });
  }

  const sort = input.sort || "newest";
  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (sort === "price_asc") return a.price - b.price;
    if (sort === "price_desc") return b.price - a.price;
    if (sort === "views") return b.views - a.views;
    if (sort === "orders") return b.ordersCount - a.ordersCount;
    // Default: featured desc, createdAt desc
    const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    if (featDiff !== 0) return featDiff;
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tB - tA;
  });

  return sorted;
}
