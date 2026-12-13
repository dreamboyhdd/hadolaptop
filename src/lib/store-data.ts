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

export function invalidateStoreShellCache() {
  try {
    revalidateTag("store-shell");
  } catch {
    // ignore outside request context
  }
}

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
  { revalidate: 15, tags: ["store-shell"] }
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
    autoFlashSaleEnabled: boolean;
  } = {
    storeName,
    shortArea,
    regionName: rawSetting?.regionName || DEFAULT_BRAND.regionName,
    tagline: rawSetting?.tagline || DEFAULT_BRAND.tagline,
    phone: rawSetting?.phone || DEFAULT_BRAND.phone,
    zaloUrl: rawSetting?.zaloUrl || `https://zalo.me/${rawSetting?.phone || DEFAULT_BRAND.phone}`,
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
