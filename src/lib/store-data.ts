import { cache } from "react";
import { revalidateTag, unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import { DEFAULT_IMAGE_SLOTS, DEFAULT_SLOT_IMAGE_MAP } from "./default-media";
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

  const setting: HeaderSetting & {
    workingHours: string;
    bankId: string;
    bankAccountNo: string;
    bankAccountName: string;
    codDepositAmount: number;
    homeQuickPicksJson: string;
    homePopularCategoriesJson: string;
    catalogFiltersJson: string;
  } = {
    storeName: rawSetting?.storeName || "Laptop Tân Bình",
    tagline: rawSetting?.tagline || "Laptop Chất Lượng – Giá Tốt Tân Bình",
    phone: rawSetting?.phone || "0817762211",
    zaloUrl: rawSetting?.zaloUrl || "https://zalo.me/0817762211",
    address: rawSetting?.address || "30/7 Nguyễn Hiến Lê, Phường 13, Tân Bình",
    googleMapUrl: rawSetting?.googleMapUrl || "https://maps.app.goo.gl/NAfvD5RhbU7hehMy9",
    workingHours: rawSetting?.workingHours || "08:30 – 21:00 (Thứ 2 – Chủ Nhật)",
    announcementText:
      rawSetting?.announcementText ||
      "Bao test 7 ngày đổi trả, bảo hành 12 tháng tại 30/7 Nguyễn Hiến Lê, Tân Bình.",
    bankId: rawSetting?.bankId || "MB",
    bankAccountNo: rawSetting?.bankAccountNo || "",
    bankAccountName: rawSetting?.bankAccountName || "",
    codDepositAmount: rawSetting?.codDepositAmount ?? 300000,
    homeQuickPicksJson: rawSetting?.homeQuickPicksJson || "",
    homePopularCategoriesJson: rawSetting?.homePopularCategoriesJson || "",
    catalogFiltersJson: rawSetting?.catalogFiltersJson || "",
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
