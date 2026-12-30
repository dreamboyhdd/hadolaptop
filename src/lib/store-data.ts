import { cache } from "react";
import { revalidateTag, unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import { DEFAULT_IMAGE_SLOTS, DEFAULT_SLOT_IMAGE_MAP } from "./default-media";
import { DEFAULT_BRAND, deriveShortArea } from "./brand-defaults";
import type { HeaderCategory, HeaderSetting } from "@/components/SiteHeader";

export const LAPTOP_SUMMARY_SELECT = {
  id: true,
  title: true,
  slug: true,
  brand: true,
  modelCode: true,
  price: true,
  originalPrice: true,
  flashSalePrice: true,
  flashSaleEndsAt: true,
  status: true,
  featured: true,
  condition: true,
  warranty: true,
  badgeText: true,
  cpu: true,
  ram: true,
  ssd: true,
  gpu: true,
  screen: true,
  weight: true,
  coverImageUrl: true,
  placeholderColor: true,
  views: true,
  ordersCount: true,
  category: {
    select: {
      name: true,
      slug: true,
      badgeLabel: true,
    },
  },
} as const;

export const LAPTOP_CATALOG_SELECT = {
  ...LAPTOP_SUMMARY_SELECT,
  shortSummary: true,
  createdAt: true,
} as const;

export interface CachedStorefrontLaptop {
  id: string;
  title: string;
  slug: string;
  brand: string;
  modelCode: string;
  price: number;
  originalPrice: number | null;
  flashSalePrice: number | null;
  flashSaleEndsAt: string | null;
  status: string;
  featured: boolean;
  condition: string;
  warranty: string;
  badgeText: string;
  shortSummary: string;
  cpu: string;
  ram: string;
  ssd: string;
  gpu: string;
  screen: string;
  weight: string;
  coverImageUrl: string | null;
  placeholderColor: string;
  views: number;
  ordersCount: number;
  createdAt: string;
  category: {
    name: string;
    slug: string;
    badgeLabel: string;
  };
}

export function invalidateStoreShellCache() {
  try {
    revalidateTag("store-shell");
    revalidateTag("laptops");
  } catch {
    // ignore outside request context
  }
}

export function invalidateLaptopsCache() {
  try {
    revalidateTag("laptops");
    revalidateTag("store-shell");
  } catch {
    // ignore outside request context
  }
}

export function invalidateBlogsCache() {
  try {
    revalidateTag("blogs");
  } catch {
    // ignore outside request context
  }
}

const getCachedStorefrontLaptopsRaw = unstable_cache(
  async (): Promise<CachedStorefrontLaptop[]> => {
    const rows = await prisma.laptopPost.findMany({
      where: { status: { not: "HIDDEN" } },
      select: LAPTOP_CATALOG_SELECT,
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    });
    return rows.map((r) => ({
      ...r,
      flashSaleEndsAt: r.flashSaleEndsAt ? r.flashSaleEndsAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    }));
  },
  ["storefront-laptops-v1"],
  { revalidate: 300, tags: ["laptops"] }
);

export const getCachedStorefrontLaptops = cache(async () => {
  return getCachedStorefrontLaptopsRaw();
});

const getCachedLatestBlogsRaw = unstable_cache(
  async () => {
    const rows = await prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        content: true,
        coverImageUrl: true,
        tags: true,
        views: true,
        createdAt: true,
      },
    });
    return rows.map((b) => ({
      ...b,
      createdAt: b.createdAt.toISOString(),
    }));
  },
  ["storefront-latest-blogs-v1"],
  { revalidate: 300, tags: ["blogs"] }
);

export const getCachedLatestBlogs = cache(async () => {
  return getCachedLatestBlogsRaw();
});

const getCachedRawShell = unstable_cache(
  async () => {
    const [rawSetting, rawSlots, rawCategories, recentLaptops] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { id: "default" } }),
      prisma.imageSlot.findMany(),
      prisma.category.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: {
          _count: { select: { laptops: { where: { status: { not: "HIDDEN" } } } } },
        },
      }),
      prisma.laptopPost.findMany({
        where: { status: { not: "HIDDEN" } },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          title: true,
          slug: true,
          price: true,
          createdAt: true,
        },
      }),
    ]);

    return { rawSetting, rawSlots, rawCategories, recentLaptops };
  },
  ["store-shell-v1"],
  { revalidate: 300, tags: ["store-shell"] }
);

export const getStoreShellData = cache(async () => {
  const { rawSetting, rawSlots, rawCategories, recentLaptops } =
    await getCachedRawShell();

  const storeName = rawSetting?.storeName || DEFAULT_BRAND.storeName;
  const address = rawSetting?.address || DEFAULT_BRAND.address;
  const shortArea = deriveShortArea(rawSetting?.shortArea, address, storeName);

  const setting: HeaderSetting & {
    shortArea: string;
    regionName: string;
    supportEmail: string;
    footerDescription: string;
    siteUrl: string;
    seoTitle: string;
    seoDescription: string;
    seoKeywords: string;
    workingHours: string;
    bankId: string;
    bankAccountNo: string;
    bankAccountName: string;
    codDepositAmount: number;
    homeQuickPicksJson: string;
    homePopularCategoriesJson: string;
    catalogFiltersJson: string;
    testProcessJson: string;
    headerMenuJson: string;
    autoFlashSaleEnabled: boolean;
  } = {
    storeName,
    shortArea,
    regionName: rawSetting?.regionName || DEFAULT_BRAND.regionName,
    tagline: rawSetting?.tagline || DEFAULT_BRAND.tagline,
    phone: rawSetting?.phone || DEFAULT_BRAND.phone,
    zaloUrl: rawSetting?.zaloUrl || `https://zalo.me/${rawSetting?.phone || DEFAULT_BRAND.phone}`,
    facebookUrl: rawSetting?.facebookUrl ?? DEFAULT_BRAND.facebookUrl,
    supportEmail: rawSetting?.supportEmail || "",
    address,
    googleMapUrl: rawSetting?.googleMapUrl || DEFAULT_BRAND.googleMapUrl,
    workingHours: rawSetting?.workingHours || DEFAULT_BRAND.workingHours,
    announcementText:
      rawSetting?.announcementText || DEFAULT_BRAND.announcementText,
    footerDescription:
      rawSetting?.footerDescription || DEFAULT_BRAND.footerDescription,
    siteUrl: rawSetting?.siteUrl || "",
    seoTitle: rawSetting?.seoTitle || "",
    seoDescription: rawSetting?.seoDescription || "",
    seoKeywords: rawSetting?.seoKeywords || "",
    bankId: rawSetting?.bankId || "MB",
    bankAccountNo: rawSetting?.bankAccountNo || "",
    bankAccountName: rawSetting?.bankAccountName || "",
    codDepositAmount: rawSetting?.codDepositAmount ?? 300000,
    homeQuickPicksJson: rawSetting?.homeQuickPicksJson || "",
    homePopularCategoriesJson: rawSetting?.homePopularCategoriesJson || "",
    catalogFiltersJson: rawSetting?.catalogFiltersJson || "",
    testProcessJson: rawSetting?.testProcessJson || "",
    headerMenuJson: rawSetting?.headerMenuJson || "",
    autoFlashSaleEnabled: rawSetting?.autoFlashSaleEnabled ?? true,
  };

  const slotMap = new Map(
    rawSlots.map((s) => [
      s.slotKey,
      {
        ...s,
        imageUrl: s.imageUrl || DEFAULT_SLOT_IMAGE_MAP[s.slotKey] || null,
      },
    ])
  );
  for (const def of DEFAULT_IMAGE_SLOTS) {
    if (!slotMap.has(def.slotKey)) {
      slotMap.set(def.slotKey, {
        id: `default-${def.slotKey}`,
        slotKey: def.slotKey,
        label: def.label,
        description: def.description,
        recommendedSize: def.recommendedSize,
        placeholderColor: def.placeholderColor,
        imageUrl: def.defaultImageUrl,
        updatedAt: new Date(0),
      });
    }
  }
  const categories: HeaderCategory[] = rawCategories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    badgeLabel: c.badgeLabel,
    count: c._count.laptops,
  }));

  return { setting, slotMap, categories, recentLaptops };
});
