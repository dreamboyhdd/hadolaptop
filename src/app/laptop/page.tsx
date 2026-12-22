import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreShellData, LAPTOP_SUMMARY_SELECT } from "@/lib/store-data";
import {
  buildLaptopQueryArgs,
  filterLaptopsBySpecs,
  hasAdvancedPostFilter,
  PANEL_OPTIONS,
  SCREEN_SIZE_OPTIONS,
  USE_CASE_OPTIONS,
  WEIGHT_OPTIONS,
} from "@/lib/laptop-filter";
import { SiteHeader } from "@/components/SiteHeader";
import { getAllSeoLandingPagesFromDb } from "@/lib/seo-landing-pages";
import { SiteFooter } from "@/components/SiteFooter";
import { LaptopCard } from "@/components/LaptopCard";
import { CatalogMobileFilterWrapper } from "@/components/CatalogMobileFilterWrapper";
import { JsonLd } from "@/components/JsonLd";
import {
  CyberReveal,
  CyberStaggerGrid,
  CyberStaggerItem,
} from "@/components/CyberMotion";
import {
  buildBreadcrumbJsonLd,
  buildCatalogItemListJsonLd,
  resolveOgImageUrl,
} from "@/lib/seo";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import {
  buildCatalogCustomFilterHref,
  parseCatalogFiltersConfig,
} from "@/lib/storefront-config";
import {
  ensureAutoFlashSaleSynced,
  normalizeLaptopDisplayPricing,
} from "@/lib/auto-flash-sale";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<CatalogParams>;
}): Promise<Metadata> {
  const [params, { setting, slotMap }] = await Promise.all([
    searchParams,
    getStoreShellData(),
  ]);
  const activeCat = params.category?.trim() || "";
  const activeUseCase = params.useCase?.trim() || "";

  const fallbackOg = resolveOgImageUrl(
    slotMap.get("seo_og_default")?.imageUrl,
    DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
    setting.siteUrl
  );

  if (activeCat) {
    const category = await prisma.category.findUnique({
      where: { slug: activeCat },
      select: { name: true, description: true, slug: true },
    });
    if (category) {
      const title = `${category.name} Tuyển Chọn Giá Tốt`;
      const description =
        category.description ||
        `Danh sách ${category.name} kiểm tra kỹ 15 bước, bảo hành từ 1 đến 12 tháng tại ${setting.storeName}.`;
      return {
        title,
        description,
        alternates: {
          canonical: `/laptop?category=${category.slug}`,
        },
        openGraph: {
          title,
          description,
          images: fallbackOg ? [{ url: fallbackOg, width: 1200, height: 630, alt: title }] : undefined,
        },
        twitter: {
          card: "summary_large_image",
          title,
          description,
          images: fallbackOg ? [fallbackOg] : undefined,
        },
      };
    }
  }

  const useCaseObj = USE_CASE_OPTIONS.find((u) => u.key === activeUseCase);
  if (useCaseObj) {
    const title = `Laptop ${useCaseObj.label} Tuyển Chọn`;
    return {
      title,
      description: `${useCaseObj.hint} Kiểm tra kỹ 15 bước tại ${setting.storeName}.`,
      alternates: {
        canonical: `/laptop?useCase=${useCaseObj.key}`,
      },
      openGraph: {
        title,
        description: useCaseObj.hint,
        images: fallbackOg ? [{ url: fallbackOg, width: 1200, height: 630, alt: title }] : undefined,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description: useCaseObj.hint,
        images: fallbackOg ? [fallbackOg] : undefined,
      },
    };
  }

  const defaultCatalogDesc = `Danh sách đầy đủ laptop văn phòng, laptop gaming, đồ họa, MacBook tuyển chọn giá tốt tại ${setting.address}.`;

  return {
    title: "Kho Laptop Đang Bán",
    description: defaultCatalogDesc,
    alternates: {
      canonical: "/laptop",
    },
    openGraph: {
      title: `Kho Laptop Đang Bán | ${setting.storeName}`,
      description: defaultCatalogDesc,
      images: fallbackOg ? [{ url: fallbackOg, width: 1200, height: 630, alt: "Kho Laptop Đang Bán" }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `Kho Laptop Đang Bán | ${setting.storeName}`,
      description: defaultCatalogDesc,
      images: fallbackOg ? [fallbackOg] : undefined,
    },
  };
}

interface CatalogParams {
  category?: string;
  brand?: string;
  q?: string;
  sort?: string;
  minPrice?: string;
  maxPrice?: string;
  ram?: string;
  gpu?: string;
  useCase?: string;
  weight?: string;
  screenSize?: string;
  panel?: string;
  inStock?: string;
  flashSale?: string;
  page?: string;
}

const PAGE_SIZE = 20;

const PRICE_BUCKETS = [
  { key: "under10", label: "Dưới 10 triệu", min: "", max: "10000000" },
  { key: "10to15", label: "10 – 15 triệu", min: "10000000", max: "15000000" },
  { key: "15to20", label: "15 – 20 triệu", min: "15000000", max: "20000000" },
  { key: "over20", label: "Trên 20 triệu", min: "20000000", max: "" },
];

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<CatalogParams>;
}) {
  const params = await searchParams;
  const activeCat = params.category || "";
  const activeBrand = params.brand || "";
  const query = params.q?.trim() || "";
  const sort = params.sort || "newest";
  const minPriceStr = params.minPrice || "";
  const maxPriceStr = params.maxPrice || "";
  const activeRam = params.ram || "";
  const activeGpu = params.gpu || "";
  const activeUseCase = params.useCase || "";
  const activeWeight = params.weight || "";
  const activeScreenSize = params.screenSize || "";
  const activePanel = params.panel || "";
  const inStockOnly = params.inStock === "1";
  const flashSaleOnly = params.flashSale === "1";
  const rawPage = Number(params.page || "1");
  const requestedPage = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const minPrice = minPriceStr && Number.isFinite(Number(minPriceStr)) ? Number(minPriceStr) : null;
  const maxPrice = maxPriceStr && Number.isFinite(Number(maxPriceStr)) ? Number(maxPriceStr) : null;

  const { where, orderBy } = buildLaptopQueryArgs({
    category: activeCat || null,
    brand: activeBrand || null,
    q: query || null,
    sort,
    minPrice,
    maxPrice,
    ram: activeRam || null,
    gpu: activeGpu || null,
    useCase: activeUseCase || null,
    weight: activeWeight || null,
    screenSize: activeScreenSize || null,
    panel: activePanel || null,
    inStock: inStockOnly,
    flashSale: flashSaleOnly,
  });

  const useAdvancedSpecs = hasAdvancedPostFilter({
    useCase: activeUseCase,
    weight: activeWeight,
    screenSize: activeScreenSize,
    panel: activePanel,
  });

  await ensureAutoFlashSaleSynced();

  const [{ setting, slotMap, categories, recentLaptops }, brandRows, seoLandingPages] =
    await Promise.all([
      getStoreShellData(),
      prisma.laptopPost.findMany({
        where: { status: { not: "HIDDEN" } },
        select: { brand: true },
        distinct: ["brand"],
      }),
      getAllSeoLandingPagesFromDb(),
    ]);

  let totalCount = 0;
  let currentPage = requestedPage;
  let laptops: Array<
    Awaited<ReturnType<typeof prisma.laptopPost.findMany<{ select: typeof LAPTOP_SUMMARY_SELECT }>>>[number]
  > = [];

  if (useAdvancedSpecs) {
    const matchedAll = await prisma.laptopPost.findMany({
      where,
      select: LAPTOP_SUMMARY_SELECT,
      orderBy,
    });
    const filtered = filterLaptopsBySpecs(matchedAll, {
      useCase: activeUseCase,
      weight: activeWeight,
      screenSize: activeScreenSize,
      panel: activePanel,
    });
    totalCount = filtered.length;
    const totalPagesCalc = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    currentPage = Math.min(requestedPage, totalPagesCalc);
    laptops = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  } else {
    const [sqlCount, initialLaptops] = await Promise.all([
      prisma.laptopPost.count({ where }),
      prisma.laptopPost.findMany({
        where,
        select: LAPTOP_SUMMARY_SELECT,
        orderBy,
        skip: (requestedPage - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    totalCount = sqlCount;
    const totalPagesCalc = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    currentPage = Math.min(requestedPage, totalPagesCalc);
    laptops =
      currentPage === requestedPage
        ? initialLaptops
        : await prisma.laptopPost.findMany({
            where,
            select: LAPTOP_SUMMARY_SELECT,
            orderBy,
            skip: (currentPage - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
          });
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const logoSlot = slotMap.get("store_logo");
  // Deduplicate brands case-insensitively (e.g., "ASUS" & "Asus" -> single clean filter option)
  const brandMap = new Map<string, string>();
  for (const row of brandRows) {
    const clean = row.brand.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!brandMap.has(key)) brandMap.set(key, clean);
  }
  const brands = Array.from(brandMap.values()).sort((a, b) => a.localeCompare(b, "vi"));
  const activeBrandLower = activeBrand.trim().toLowerCase();

  const filterStateKey = [
    activeCat,
    activeBrandLower,
    query,
    sort,
    minPriceStr,
    maxPriceStr,
    activeRam,
    activeGpu,
    activeUseCase,
    activeWeight,
    activeScreenSize,
    activePanel,
    inStockOnly ? "1" : "0",
    flashSaleOnly ? "1" : "0",
    currentPage,
  ].join("|");

  const buildUrl = (overrides: Partial<CatalogParams>) => {
    const merged: CatalogParams = {
      category: activeCat,
      brand: activeBrand,
      q: query,
      sort: sort === "newest" ? "" : sort,
      minPrice: minPriceStr,
      maxPrice: maxPriceStr,
      ram: activeRam,
      gpu: activeGpu,
      useCase: activeUseCase,
      weight: activeWeight,
      screenSize: activeScreenSize,
      panel: activePanel,
      inStock: inStockOnly ? "1" : "",
      flashSale: flashSaleOnly ? "1" : "",
      // Mặc định reset về trang 1 khi đổi bộ lọc trừ khi overrides truyền page
      page: "",
      ...overrides,
    };
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(merged)) {
      if (v && !(k === "page" && v === "1")) sp.set(k, v);
    }
    const qs = sp.toString();
    return qs ? `/laptop?${qs}` : "/laptop";
  };

  const hasAnyFilter = Boolean(
    activeCat ||
      activeBrand ||
      query ||
      minPriceStr ||
      maxPriceStr ||
      activeRam ||
      activeGpu ||
      activeUseCase ||
      activeWeight ||
      activeScreenSize ||
      activePanel ||
      inStockOnly ||
      flashSaleOnly
  );

  const activeUseCaseObj = USE_CASE_OPTIONS.find((u) => u.key === activeUseCase);
  const activeWeightObj = WEIGHT_OPTIONS.find((w) => w.key === activeWeight);
  const activeScreenObj = SCREEN_SIZE_OPTIONS.find((s) => s.key === activeScreenSize);
  const activePanelObj = PANEL_OPTIONS.find((p) => p.key === activePanel);

  const catalogFiltersCfg = parseCatalogFiltersConfig(
    (setting as { catalogFiltersJson?: string | null })?.catalogFiltersJson
  );
  const filterSections = catalogFiltersCfg.sections;
  const activePriceBuckets = catalogFiltersCfg.priceBuckets.filter((b) => b.enabled);
  const activeCustomFilters = catalogFiltersCfg.customFilters.filter((f) => f.enabled);
  const visibleCategories = filterSections.hideEmptyCategories
    ? categories.filter((c) => c.count > 0 || activeCat === c.slug)
    : categories;
  const hasAdvancedSelection = Boolean(activeWeight || activeScreenSize || activePanel);

  const activeChips: Array<{ label: string; clearHref: string }> = [
    ...(activeUseCaseObj
      ? [{ label: `Tác vụ: ${activeUseCaseObj.shortLabel}`, clearHref: buildUrl({ useCase: "" }) }]
      : []),
    ...(activeCat
      ? [
          {
            label: `Danh mục: ${categories.find((c) => c.slug === activeCat)?.name || activeCat}`,
            clearHref: buildUrl({ category: "" }),
          },
        ]
      : []),
    ...(activeBrand
      ? [{ label: `Hãng: ${activeBrand}`, clearHref: buildUrl({ brand: "" }) }]
      : []),
    ...(minPriceStr || maxPriceStr
      ? [
          {
            label: `Giá: ${
              activePriceBuckets.find((b) => b.min === minPriceStr && b.max === maxPriceStr)
                ?.label ||
              PRICE_BUCKETS.find((b) => b.min === minPriceStr && b.max === maxPriceStr)
                ?.label ||
              `${minPriceStr || "0"}–${maxPriceStr || "max"}`
            }`,
            clearHref: buildUrl({ minPrice: "", maxPrice: "" }),
          },
        ]
      : []),
    ...(activeRam
      ? [{ label: `RAM: ${activeRam}`, clearHref: buildUrl({ ram: "" }) }]
      : []),
    ...(activeGpu
      ? [{ label: `GPU: ${activeGpu}`, clearHref: buildUrl({ gpu: "" }) }]
      : []),
    ...(activeWeightObj
      ? [{ label: `Nặng: ${activeWeightObj.label}`, clearHref: buildUrl({ weight: "" }) }]
      : []),
    ...(activeScreenObj
      ? [{ label: `Màn: ${activeScreenObj.label}`, clearHref: buildUrl({ screenSize: "" }) }]
      : []),
    ...(activePanelObj
      ? [{ label: `Tấm nền: ${activePanelObj.label}`, clearHref: buildUrl({ panel: "" }) }]
      : []),
    ...(inStockOnly
      ? [{ label: "Chỉ xem còn hàng", clearHref: buildUrl({ inStock: "" }) }]
      : []),
    ...(flashSaleOnly
      ? [{ label: "Đang Flash Sale", clearHref: buildUrl({ flashSale: "" }) }]
      : []),
    ...(query
      ? [{ label: `Từ khóa: "${query}"`, clearHref: buildUrl({ q: "" }) }]
      : []),
  ];

  const startIdx = totalCount === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(currentPage * PAGE_SIZE, totalCount);

  const activeCategoryObj = categories.find((c) => c.slug === activeCat);
  const catalogPath = activeCategoryObj
    ? `/laptop?category=${activeCategoryObj.slug}`
    : activeUseCaseObj
    ? `/laptop?useCase=${activeUseCaseObj.key}`
    : "/laptop";
  const catalogTitle = activeCategoryObj
    ? `${activeCategoryObj.name} - ${setting.storeName}`
    : activeUseCaseObj
    ? `Laptop ${activeUseCaseObj.label} - ${setting.storeName}`
    : "Kho Laptop Đang Bán";
  const catalogH1 = activeCategoryObj
    ? `${activeCategoryObj.name} Tuyển Chọn (${totalCount} máy)`
    : activeUseCaseObj
    ? `Laptop ${activeUseCaseObj.label} (${totalCount} máy)`
    : activeBrand
    ? `Laptop ${activeBrand} Tuyển Chọn (${totalCount} máy)`
    : query
    ? `Kết quả tìm kiếm "${query}" (${totalCount} máy)`
    : `Kho Laptop Đang Bán (${totalCount} máy)`;
  const catalogDescription = activeCategoryObj
    ? `Danh sách ${activeCategoryObj.name} kiểm tra kỹ 15 bước, bảo hành đến 12 tháng tại ${setting.storeName}.`
    : activeUseCaseObj
    ? `${activeUseCaseObj.hint} Kiểm tra kỹ 15 bước, bao test 7 ngày tại ${setting.storeName}.`
    : `Danh sách đầy đủ laptop văn phòng, laptop gaming, đồ họa, MacBook tuyển chọn giá tốt tại ${setting.address}.`;

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Kho Laptop", path: "/laptop" },
      ...(activeCategoryObj
        ? [{ name: activeCategoryObj.name, path: `/laptop?category=${activeCategoryObj.slug}` }]
        : []),
    ],
    setting.siteUrl
  );
  const catalogJsonLd = buildCatalogItemListJsonLd({
    pageTitle: catalogTitle,
    pageDescription: catalogDescription,
    pagePath: catalogPath,
    siteUrl: setting.siteUrl,
    items: laptops,
  });

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={catalogJsonLd} />
      <SiteHeader
        setting={setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={categories}
        recentLaptops={recentLaptops}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 pt-5 sm:pt-6">
        <CyberReveal>
          <div className="hud-frame hud-chamfer p-3.5 sm:p-4 space-y-2.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border)] pb-3">
            <div>
              <h1 className="text-lg sm:text-2xl font-extrabold hud-gradient-text">
                {catalogH1}
              </h1>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {catalogDescription}
              </p>
            </div>

            <form action="/laptop" method="GET" className="flex items-center gap-2">
              {activeCat && <input type="hidden" name="category" value={activeCat} />}
              {activeBrand && <input type="hidden" name="brand" value={activeBrand} />}
              {sort && sort !== "newest" && <input type="hidden" name="sort" value={sort} />}
              {minPriceStr && <input type="hidden" name="minPrice" value={minPriceStr} />}
              {maxPriceStr && <input type="hidden" name="maxPrice" value={maxPriceStr} />}
              {activeRam && <input type="hidden" name="ram" value={activeRam} />}
              {activeGpu && <input type="hidden" name="gpu" value={activeGpu} />}
              {activeUseCase && <input type="hidden" name="useCase" value={activeUseCase} />}
              {activeWeight && <input type="hidden" name="weight" value={activeWeight} />}
              {activeScreenSize && (
                <input type="hidden" name="screenSize" value={activeScreenSize} />
              )}
              {activePanel && <input type="hidden" name="panel" value={activePanel} />}
              {inStockOnly && <input type="hidden" name="inStock" value="1" />}
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-cyan-400" />
                <input
                  key={query}
                  type="text"
                  name="q"
                  defaultValue={query}
                  placeholder="Tìm tên máy, CPU..."
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] pl-9 pr-3 py-2 text-xs sm:text-sm text-[var(--text)] outline-none focus:border-cyan-400"
                />
              </div>
              <button
                type="submit"
                className="hud-btn-gold hud-chamfer-sm px-4 py-2 font-hud text-xs uppercase"
              >
                Tìm
              </button>
            </form>
          </div>

          <CatalogMobileFilterWrapper
            activeFilterCount={activeChips.length}
            inStockOnly={inStockOnly}
            inStockHref={buildUrl({ inStock: inStockOnly ? "" : "1" })}
            clearAllHref="/laptop"
          >
          {/* Gợi ý theo Tác vụ thực tế (chỉ hiện khi Admin bật) */}
          {filterSections.showUseCases && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-hud text-xs font-bold text-[var(--cyan)]">
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Nhu cầu sử dụng:
                </span>
                {activeUseCaseObj && (
                  <span className="hidden sm:inline text-[11px] text-[var(--muted)]">
                    {activeUseCaseObj.hint}
                  </span>
                )}
              </div>
              <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible">
                {USE_CASE_OPTIONS.map((task) => {
                  const selected = activeUseCase === task.key;
                  return (
                    <Link
                      key={task.key}
                      href={buildUrl({ useCase: selected ? "" : task.key })}
                      className={`w-[200px] sm:w-auto shrink-0 rounded-xl px-3 py-1.5 text-left ${
                        selected ? "liquid-glass-pill-active" : "liquid-glass-pill"
                      }`}
                    >
                      <div
                        className={`font-hud text-xs font-bold truncate ${
                          selected ? "text-[var(--cyan)]" : "text-[var(--text)]"
                        }`}
                      >
                        {task.shortLabel}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--muted)] line-clamp-1">
                        {task.hint}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Danh mục gọn */}
          {filterSections.showCategories && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
              <span className="inline-flex shrink-0 items-center gap-1 font-hud text-[11px] text-[var(--muted)] mr-1">
                Danh mục:
              </span>
              <Link
                href={buildUrl({ category: "" })}
                className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                  !activeCat
                    ? "liquid-glass-pill-gold font-bold"
                    : "liquid-glass-pill text-[var(--muted)]"
                }`}
              >
                Tất cả
              </Link>
              {visibleCategories.map((c) => (
                <Link
                  key={c.id}
                  href={buildUrl({ category: activeCat === c.slug ? "" : c.slug })}
                  className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                    activeCat === c.slug
                      ? "liquid-glass-pill-active font-bold"
                      : "liquid-glass-pill text-[var(--muted)]"
                  }`}
                >
                  {c.name} ({c.count})
                </Link>
              ))}
            </div>
          )}

          {/* Khoảng giá + Lọc nhanh gọn (RAM 16GB+, Card RTX, Còn hàng, Flash Sale) */}
          {(filterSections.showPriceBuckets || filterSections.showQuickSpecs) && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
              {filterSections.showPriceBuckets && activePriceBuckets.length > 0 && (
                <>
                  <span className="shrink-0 font-hud text-[11px] text-[var(--muted)] mr-1">
                    Tầm giá:
                  </span>
                  {activePriceBuckets.map((b) => {
                    const isSelected = minPriceStr === b.min && maxPriceStr === b.max;
                    return (
                      <Link
                        key={b.id}
                        href={buildUrl({
                          minPrice: isSelected ? "" : b.min,
                          maxPrice: isSelected ? "" : b.max,
                        })}
                        className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                          isSelected
                            ? "liquid-glass-pill-gold font-bold"
                            : "liquid-glass-pill text-[var(--text)]"
                        }`}
                      >
                        {b.label}
                      </Link>
                    );
                  })}
                </>
              )}

              {filterSections.showQuickSpecs && (
                <>
                  <Link
                    href={buildUrl({ ram: activeRam === "16GB" ? "" : "16GB" })}
                    className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                      activeRam === "16GB"
                        ? "liquid-glass-pill-active font-bold"
                        : "liquid-glass-pill text-[var(--text)]"
                    }`}
                  >
                    RAM 16GB+
                  </Link>
                  <Link
                    href={buildUrl({ gpu: activeGpu === "RTX" ? "" : "RTX" })}
                    className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                      activeGpu === "RTX"
                        ? "liquid-glass-pill-active font-bold"
                        : "liquid-glass-pill text-[var(--text)]"
                    }`}
                  >
                    Card RTX
                  </Link>
                  <Link
                    href={buildUrl({ inStock: inStockOnly ? "" : "1" })}
                    className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                      inStockOnly
                        ? "border border-[var(--teal)] bg-[var(--teal)]/20 text-[var(--teal)] font-bold shadow-sm"
                        : "liquid-glass-pill text-[var(--text)]"
                    }`}
                  >
                    • Còn hàng
                  </Link>
                  <Link
                    href={buildUrl({ flashSale: flashSaleOnly ? "" : "1" })}
                    className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                      flashSaleOnly
                        ? "bg-gradient-to-r from-rose-600 to-amber-500 text-white font-bold shadow-sm"
                        : "liquid-glass-pill text-[var(--text)] hover:border-rose-400/50"
                    }`}
                  >
                    🔥 Flash Sale
                  </Link>
                </>
              )}
            </div>
          )}

          {activeCustomFilters.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
              <span className="shrink-0 font-hud text-xs text-[var(--cyan)] mr-1">
                Bộ lọc Shop:
              </span>
              {activeCustomFilters.map((cf) => {
                const isSelected =
                  (cf.conditionType === "brand" && activeBrand === cf.value) ||
                  (cf.conditionType === "ram" && activeRam === cf.value) ||
                  (cf.conditionType === "gpu" && activeGpu === cf.value) ||
                  (cf.conditionType === "useCase" && activeUseCase === cf.value) ||
                  (cf.conditionType === "weight" && activeWeight === cf.value) ||
                  (cf.conditionType === "screenSize" && activeScreenSize === cf.value) ||
                  (cf.conditionType === "panel" && activePanel === cf.value) ||
                  (cf.conditionType === "q" && query === cf.value) ||
                  (cf.conditionType === "inStock" && inStockOnly) ||
                  (cf.conditionType === "price" &&
                    minPriceStr === (cf.minPrice || "") &&
                    maxPriceStr === (cf.maxPrice || ""));

                const toggleHref = isSelected
                  ? buildUrl(
                      cf.conditionType === "price"
                        ? { minPrice: "", maxPrice: "" }
                        : cf.conditionType === "inStock"
                          ? { inStock: "" }
                          : { [cf.conditionType]: "" }
                    )
                  : buildCatalogCustomFilterHref(cf, buildUrl);

                return (
                  <Link
                    key={cf.id}
                    href={toggleHref}
                    className={`shrink-0 rounded-full px-3 py-1 font-hud text-xs ${
                      isSelected
                        ? "liquid-glass-pill-active font-bold"
                        : "liquid-glass-pill text-[var(--text)]"
                    }`}
                  >
                    {cf.label}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Bộ lọc nâng cao thu gọn */}
          {(filterSections.showAdvancedRow || hasAdvancedSelection) && (
            <details
              open={hasAdvancedSelection}
              className="group rounded-xl border border-[var(--border)]/70 bg-[var(--surface-2)]/30 px-3 py-1.5"
            >
              <summary className="cursor-pointer list-none flex items-center justify-between font-hud text-[11px] font-semibold text-[var(--cyan)]">
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3 w-3" />
                  Bộ lọc nâng cao (Trọng lượng • Màn hình • Tấm nền)
                </span>
                <span className="text-[10px] text-[var(--muted)] group-open:hidden">
                  Bấm để mở ▾
                </span>
                <span className="hidden text-[10px] text-[var(--muted)] group-open:inline">
                  Thu gọn ▴
                </span>
              </summary>
              <div className="mt-2 pt-2 border-t hairline-border flex flex-wrap items-center gap-1.5">
                <span className="shrink-0 font-hud text-[11px] text-[var(--muted)]">
                  Trọng lượng:
                </span>
                {WEIGHT_OPTIONS.map((opt) => {
                  const selected = activeWeight === opt.key;
                  return (
                    <Link
                      key={opt.key}
                      href={buildUrl({ weight: selected ? "" : opt.key })}
                      className={`shrink-0 rounded-full px-2.5 py-0.5 font-hud text-[11px] ${
                        selected
                          ? "liquid-glass-pill-active font-bold"
                          : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {opt.label}
                    </Link>
                  );
                })}

                <span className="shrink-0 font-hud text-[11px] text-[var(--muted)] ml-2">
                  Màn hình:
                </span>
                {SCREEN_SIZE_OPTIONS.map((opt) => {
                  const selected = activeScreenSize === opt.key;
                  return (
                    <Link
                      key={opt.key}
                      href={buildUrl({ screenSize: selected ? "" : opt.key })}
                      className={`shrink-0 rounded-full px-2.5 py-0.5 font-hud text-[11px] ${
                        selected
                          ? "liquid-glass-pill-active font-bold"
                          : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {opt.label}
                    </Link>
                  );
                })}

                <span className="shrink-0 font-hud text-[11px] text-[var(--muted)] ml-2">
                  Tấm nền:
                </span>
                {PANEL_OPTIONS.map((opt) => {
                  const selected = activePanel === opt.key;
                  return (
                    <Link
                      key={opt.key}
                      href={buildUrl({ panel: selected ? "" : opt.key })}
                      className={`shrink-0 rounded-full px-2.5 py-0.5 font-hud text-[11px] ${
                        selected
                          ? "liquid-glass-pill-active font-bold"
                          : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {opt.label}
                    </Link>
                  );
                })}
              </div>
            </details>
          )}
          </CatalogMobileFilterWrapper>

          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t hairline-border pt-2.5">
              <span className="font-hud text-[11px] text-[var(--muted)] mr-1">
                Đang lọc:
              </span>
              {activeChips.map((chip) => (
                <Link
                  key={chip.label}
                  href={chip.clearHref}
                  className="liquid-glass-pill-active inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-hud text-[11px] hover:border-red-400 hover:text-red-400 transition-colors"
                >
                  <span>{chip.label}</span>
                  <span aria-hidden="true" className="font-bold">
                    ×
                  </span>
                </Link>
              ))}
            </div>
          )}

          {/* Hãng & Sắp xếp */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t hairline-border">
            {filterSections.showBrandRow ? (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
                <span className="shrink-0 font-hud text-xs text-[var(--muted)] mr-1">Hãng:</span>
                {brands.map((b) => {
                  const isSelected = activeBrandLower === b.toLowerCase();
                  return (
                    <Link
                      key={b}
                      href={buildUrl({ brand: isSelected ? "" : b })}
                      className={`shrink-0 rounded-lg px-2.5 py-1 font-hud text-[11px] ${
                        isSelected
                          ? "liquid-glass-pill-gold font-bold"
                          : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {b}
                    </Link>
                  );
                })}
                {hasAnyFilter && (
                  <Link
                    href="/laptop"
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-red-500/45 bg-red-500/10 px-2.5 py-1 font-hud text-[11px] font-bold text-red-400"
                  >
                    <RotateCcw className="h-3 w-3" /> Xóa lọc
                  </Link>
                )}
              </div>
            ) : (
              <div>
                {hasAnyFilter && (
                  <Link
                    href="/laptop"
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-red-500/45 bg-red-500/10 px-2.5 py-1 font-hud text-[11px] font-bold text-red-400"
                  >
                    <RotateCcw className="h-3 w-3" /> Xóa lọc
                  </Link>
                )}
              </div>
            )}

            <div className="flex items-center gap-1.5 text-xs overflow-x-auto no-scrollbar">
              <span className="shrink-0 font-hud text-[var(--muted)]">Sắp xếp:</span>
              {[
                { key: "newest", label: "Mới nhất" },
                { key: "price_asc", label: "Giá tăng" },
                { key: "price_desc", label: "Giá giảm" },
                { key: "views", label: "Xem nhiều" },
              ].map((s) => (
                <Link
                  key={s.key}
                  href={buildUrl({ sort: s.key === "newest" ? "" : s.key })}
                  className={`shrink-0 rounded-lg px-2.5 py-1 font-hud text-[11px] ${
                    sort === s.key
                      ? "liquid-glass-pill-active font-bold"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
        </CyberReveal>

        {/* Grid Results */}
        {laptops.length === 0 ? (
          <CyberReveal className="mt-8">
            <div className="hud-frame hud-chamfer p-10 text-center space-y-3">
              <p className="text-base font-bold text-[var(--text)]">
                Chưa có laptop nào khớp bộ lọc hiện tại.
              </p>
              <Link
                href="/laptop"
                className="hud-btn-gold hud-chamfer-sm inline-block px-5 py-2.5 font-hud text-xs"
              >
                Xem lại tất cả laptop
              </Link>
            </div>
          </CyberReveal>
        ) : (
          <>
            <CyberStaggerGrid
              key={filterStateKey}
              immediate
              stagger={0.035}
              className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-5"
            >
              {laptops.map((laptop) => {
                const cardLaptop = normalizeLaptopDisplayPricing(laptop);
                return (
                  <CyberStaggerItem key={laptop.id}>
                    <LaptopCard laptop={cardLaptop} />
                  </CyberStaggerItem>
                );
              })}
            </CyberStaggerGrid>

            {/* Pagination Bar */}
            <CyberReveal delay={0.05}>
              <nav
                aria-label="Phân trang danh sách laptop"
                className="liquid-glass mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl px-4 py-3"
              >
              <p className="font-hud text-xs text-[var(--muted)]">
                Hiển thị <strong className="text-[var(--text)]">{startIdx}–{endIdx}</strong> trong{" "}
                <strong className="text-[var(--amber)]">{totalCount}</strong> máy • Trang{" "}
                <strong className="text-[var(--cyan)]">
                  {currentPage}/{totalPages}
                </strong>
              </p>

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {currentPage > 1 ? (
                    <Link
                      href={buildUrl({ page: String(currentPage - 1) })}
                      className="liquid-glass-pill inline-flex h-9 items-center gap-1 rounded-xl px-3 font-hud text-xs text-[var(--text)]"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" /> Trước
                    </Link>
                  ) : (
                    <span className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 font-hud text-xs text-[var(--muted)] opacity-45">
                      <ChevronLeft className="h-3.5 w-3.5" /> Trước
                    </span>
                  )}

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                    const active = pageNum === currentPage;
                    return (
                      <Link
                        key={pageNum}
                        href={buildUrl({ page: String(pageNum) })}
                        aria-current={active ? "page" : undefined}
                        className={`flex h-9 min-w-[36px] items-center justify-center rounded-xl px-2.5 font-hud text-xs font-bold transition-all ${
                          active
                            ? "hud-btn-gold"
                            : "liquid-glass-pill text-[var(--text)]"
                        }`}
                      >
                        {pageNum}
                      </Link>
                    );
                  })}

                  {currentPage < totalPages ? (
                    <Link
                      href={buildUrl({ page: String(currentPage + 1) })}
                      className="liquid-glass-pill inline-flex h-9 items-center gap-1 rounded-xl px-3 font-hud text-xs text-[var(--text)]"
                    >
                      Sau <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <span className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 font-hud text-xs text-[var(--muted)] opacity-45">
                      Sau <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              )}
              </nav>
            </CyberReveal>
          </>
        )}

        <section className="hud-frame rounded-2xl p-3.5 sm:p-4 mt-6 space-y-2">
          <h2 className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
            Chuyên mục gợi ý theo nhu cầu &amp; tầm giá
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {seoLandingPages.map((p) => (
              <Link
                key={p.slug}
                href={`/mua-laptop/${p.slug}`}
                className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-hud text-[11px] font-semibold text-[var(--text)] hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-colors"
              >
                {p.label}
              </Link>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter setting={setting} categories={categories} recentLaptops={recentLaptops} />
    </div>
  );
}
