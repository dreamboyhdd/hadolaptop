"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import {
  filterAndSortLaptopsClient,
  PANEL_OPTIONS,
  SCREEN_SIZE_OPTIONS,
  USE_CASE_OPTIONS,
  WEIGHT_OPTIONS,
} from "@/lib/laptop-filter";
import {
  buildCatalogCustomFilterHref,
  type CatalogCustomFilter,
  type CatalogFiltersConfig,
} from "@/lib/storefront-config";
import { normalizeLaptopDisplayPricing } from "@/lib/laptop-pricing";
import type { CachedStorefrontLaptop } from "@/lib/store-data";
import type { HeaderCategory } from "./SiteHeader";
import { LaptopCard } from "./LaptopCard";
import { CatalogMobileFilterWrapper } from "./CatalogMobileFilterWrapper";

export interface CatalogFilterParams {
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

interface CatalogClientProps {
  allLaptops: CachedStorefrontLaptop[];
  categories: HeaderCategory[];
  brands: string[];
  initialParams: CatalogFilterParams;
  catalogFiltersCfg: CatalogFiltersConfig;
  seoLandingPages: Array<{ slug: string; label: string }>;
  storeName: string;
  storeAddress: string;
}

const PAGE_SIZE = 20;

const FALLBACK_PRICE_BUCKETS = [
  { key: "under10", label: "Dưới 10 triệu", min: "", max: "10000000" },
  { key: "10to15", label: "10 – 15 triệu", min: "10000000", max: "15000000" },
  { key: "15to20", label: "15 – 20 triệu", min: "15000000", max: "20000000" },
  { key: "over20", label: "Trên 20 triệu", min: "20000000", max: "" },
];

function parseParamsFromSearch(sp: URLSearchParams): CatalogFilterParams {
  return {
    category: sp.get("category") || "",
    brand: sp.get("brand") || "",
    q: sp.get("q") || "",
    sort: sp.get("sort") || "",
    minPrice: sp.get("minPrice") || "",
    maxPrice: sp.get("maxPrice") || "",
    ram: sp.get("ram") || "",
    gpu: sp.get("gpu") || "",
    useCase: sp.get("useCase") || "",
    weight: sp.get("weight") || "",
    screenSize: sp.get("screenSize") || "",
    panel: sp.get("panel") || "",
    inStock: sp.get("inStock") || "",
    flashSale: sp.get("flashSale") || "",
    page: sp.get("page") || "",
  };
}

function serializeCatalogUrl(params: CatalogFilterParams): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (!v) continue;
    if (k === "page" && v === "1") continue;
    if (k === "sort" && v === "newest") continue;
    sp.set(k, v);
  }
  const qs = sp.toString();
  return qs ? `/laptop?${qs}` : "/laptop";
}

function getCustomFilterOverrides(cf: CatalogCustomFilter): Partial<CatalogFilterParams> {
  switch (cf.conditionType) {
    case "price":
      return { minPrice: cf.minPrice || "", maxPrice: cf.maxPrice || "" };
    case "inStock":
      return { inStock: cf.value === "0" ? "" : "1" };
    case "brand":
      return { brand: cf.value };
    case "ram":
      return { ram: cf.value };
    case "gpu":
      return { gpu: cf.value };
    case "useCase":
      return { useCase: cf.value };
    case "weight":
      return { weight: cf.value };
    case "screenSize":
      return { screenSize: cf.value };
    case "panel":
      return { panel: cf.value };
    case "q":
      return { q: cf.value };
    default:
      return {};
  }
}

export function CatalogClient({
  allLaptops,
  categories,
  brands,
  initialParams,
  catalogFiltersCfg,
  seoLandingPages,
  storeName,
  storeAddress,
}: CatalogClientProps) {
  const searchParams = useSearchParams();
  const [params, setParams] = useState<CatalogFilterParams>(initialParams);
  const [searchDraft, setSearchDraft] = useState(initialParams.q || "");
  const gridTopRef = useRef<HTMLDivElement | null>(null);
  const lastSyncedSearchRef = useRef(searchParams.toString());

  // Sync state if user navigates to /laptop?... via Next.js Link (e.g., from Header/Footer)
  useEffect(() => {
    const qs = searchParams.toString();
    if (qs !== lastSyncedSearchRef.current) {
      lastSyncedSearchRef.current = qs;
      const parsed = parseParamsFromSearch(new URLSearchParams(qs));
      setParams(parsed);
      setSearchDraft(parsed.q || "");
    }
  }, [searchParams]);

  // Keep browser Back/Forward working cleanly
  useEffect(() => {
    const onPopState = () => {
      const sp = new URLSearchParams(window.location.search);
      const parsed = parseParamsFromSearch(sp);
      lastSyncedSearchRef.current = sp.toString();
      setParams(parsed);
      setSearchDraft(parsed.q || "");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const mergeParams = useCallback(
    (base: CatalogFilterParams, overrides: Partial<CatalogFilterParams>): CatalogFilterParams => ({
      category: base.category || "",
      brand: base.brand || "",
      q: base.q || "",
      sort: base.sort === "newest" ? "" : base.sort || "",
      minPrice: base.minPrice || "",
      maxPrice: base.maxPrice || "",
      ram: base.ram || "",
      gpu: base.gpu || "",
      useCase: base.useCase || "",
      weight: base.weight || "",
      screenSize: base.screenSize || "",
      panel: base.panel || "",
      inStock: base.inStock === "1" ? "1" : "",
      flashSale: base.flashSale === "1" ? "1" : "",
      page: "",
      ...overrides,
    }),
    []
  );

  const applyOverrides = useCallback(
    (overrides: Partial<CatalogFilterParams>, options?: { scrollToGrid?: boolean }) => {
      setParams((prev) => {
        const next = mergeParams(prev, overrides);
        const nextUrl = serializeCatalogUrl(next);
        if (typeof window !== "undefined") {
          const qs = nextUrl.includes("?") ? nextUrl.split("?")[1] : "";
          lastSyncedSearchRef.current = qs;
          window.history.replaceState(null, "", nextUrl);
        }
        if (overrides.q !== undefined) {
          setSearchDraft(overrides.q);
        }
        return next;
      });
      if (options?.scrollToGrid && gridTopRef.current) {
        gridTopRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [mergeParams]
  );

  const clearAllFilters = useCallback(() => {
    const empty: CatalogFilterParams = {};
    setParams(empty);
    setSearchDraft("");
    if (typeof window !== "undefined") {
      lastSyncedSearchRef.current = "";
      window.history.replaceState(null, "", "/laptop");
    }
  }, []);

  const buildUrl = useCallback(
    (overrides: Partial<CatalogFilterParams>) =>
      serializeCatalogUrl(mergeParams(params, overrides)),
    [mergeParams, params]
  );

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

  const minPrice =
    minPriceStr && Number.isFinite(Number(minPriceStr)) ? Number(minPriceStr) : null;
  const maxPrice =
    maxPriceStr && Number.isFinite(Number(maxPriceStr)) ? Number(maxPriceStr) : null;

  // Instant 0ms in-memory filtering & sorting
  const { laptops, totalCount, totalPages, currentPage } = useMemo(() => {
    const nowMs = Date.now();
    const matched = filterAndSortLaptopsClient(
      allLaptops,
      {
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
      },
      nowMs
    );
    const total = matched.length;
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const safePage = Math.min(requestedPage, pages);
    const slice = matched
      .slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
      .map((item) => normalizeLaptopDisplayPricing(item, nowMs));
    return {
      laptops: slice,
      totalCount: total,
      totalPages: pages,
      currentPage: safePage,
    };
  }, [
    allLaptops,
    activeCat,
    activeBrand,
    query,
    sort,
    minPrice,
    maxPrice,
    activeRam,
    activeGpu,
    activeUseCase,
    activeWeight,
    activeScreenSize,
    activePanel,
    inStockOnly,
    flashSaleOnly,
    requestedPage,
  ]);

  const activeBrandLower = activeBrand.trim().toLowerCase();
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
  const activeCategoryObj = categories.find((c) => c.slug === activeCat);

  const filterSections = catalogFiltersCfg.sections;
  const activePriceBuckets = catalogFiltersCfg.priceBuckets.filter((b) => b.enabled);
  const activeCustomFilters = catalogFiltersCfg.customFilters.filter((f) => f.enabled);
  const visibleCategories = filterSections.hideEmptyCategories
    ? categories.filter((c) => c.count > 0 || activeCat === c.slug)
    : categories;
  const hasAdvancedSelection = Boolean(
    activeUseCase || activeWeight || activeScreenSize || activePanel
  );
  const advancedSelectionCount = [
    activeUseCase,
    activeWeight,
    activeScreenSize,
    activePanel,
  ].filter(Boolean).length;

  const activeChips: Array<{
    label: string;
    overrides: Partial<CatalogFilterParams>;
  }> = [
    ...(activeUseCaseObj
      ? [{ label: `Tác vụ: ${activeUseCaseObj.shortLabel}`, overrides: { useCase: "" } }]
      : []),
    ...(activeCat
      ? [
          {
            label: `Danh mục: ${activeCategoryObj?.name || activeCat}`,
            overrides: { category: "" },
          },
        ]
      : []),
    ...(activeBrand ? [{ label: `Hãng: ${activeBrand}`, overrides: { brand: "" } }] : []),
    ...(minPriceStr || maxPriceStr
      ? [
          {
            label: `Giá: ${
              activePriceBuckets.find((b) => b.min === minPriceStr && b.max === maxPriceStr)
                ?.label ||
              FALLBACK_PRICE_BUCKETS.find(
                (b) => b.min === minPriceStr && b.max === maxPriceStr
              )?.label ||
              `${minPriceStr || "0"}–${maxPriceStr || "max"}`
            }`,
            overrides: { minPrice: "", maxPrice: "" },
          },
        ]
      : []),
    ...(activeRam ? [{ label: `RAM: ${activeRam}`, overrides: { ram: "" } }] : []),
    ...(activeGpu ? [{ label: `GPU: ${activeGpu}`, overrides: { gpu: "" } }] : []),
    ...(activeWeightObj
      ? [{ label: `Nặng: ${activeWeightObj.label}`, overrides: { weight: "" } }]
      : []),
    ...(activeScreenObj
      ? [{ label: `Màn: ${activeScreenObj.label}`, overrides: { screenSize: "" } }]
      : []),
    ...(activePanelObj
      ? [{ label: `Tấm nền: ${activePanelObj.label}`, overrides: { panel: "" } }]
      : []),
    ...(inStockOnly
      ? [{ label: "Chỉ xem còn hàng", overrides: { inStock: "" } }]
      : []),
    ...(flashSaleOnly
      ? [{ label: "Đang Flash Sale", overrides: { flashSale: "" } }]
      : []),
    ...(query ? [{ label: `Từ khóa: "${query}"`, overrides: { q: "" } }] : []),
  ];

  const startIdx = totalCount === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(currentPage * PAGE_SIZE, totalCount);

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
    ? `Danh sách ${activeCategoryObj.name} kiểm tra kỹ 15 bước, bảo hành đến 12 tháng tại ${storeName}.`
    : activeUseCaseObj
    ? `${activeUseCaseObj.hint} Kiểm tra kỹ 15 bước, bao test 7 ngày tại ${storeName}.`
    : `Danh sách đầy đủ laptop văn phòng, laptop gaming, đồ họa, MacBook tuyển chọn giá tốt tại ${storeAddress}.`;

  const handleInstantLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    overrides: Partial<CatalogFilterParams>,
    options?: { scrollToGrid?: boolean }
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    applyOverrides(overrides, options);
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 pt-5 sm:pt-6">
      <div className="hud-frame hud-chamfer p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border)] pb-3">
          <div>
            <h1 className="text-lg sm:text-2xl font-extrabold hud-gradient-text">
              {catalogH1}
            </h1>
            <p className="mt-0.5 text-xs text-[var(--muted)]">{catalogDescription}</p>
          </div>

          <form
            action="/laptop"
            method="GET"
            onSubmit={(e) => {
              e.preventDefault();
              applyOverrides({ q: searchDraft.trim() });
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-cyan-400" />
              <input
                type="text"
                name="q"
                value={searchDraft}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchDraft(val);
                  applyOverrides({ q: val.trim() });
                }}
                placeholder="Tìm tên máy, CPU, GPU..."
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] pl-9 pr-8 py-2 text-xs sm:text-sm text-[var(--text)] outline-none focus:border-cyan-400"
              />
              {searchDraft && (
                <button
                  type="button"
                  onClick={() => applyOverrides({ q: "" })}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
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
          totalCount={totalCount}
          inStockOnly={inStockOnly}
          inStockHref={buildUrl({ inStock: inStockOnly ? "" : "1" })}
          flashSaleOnly={flashSaleOnly}
          flashSaleHref={buildUrl({ flashSale: flashSaleOnly ? "" : "1" })}
          clearAllHref="/laptop"
          quickCategories={visibleCategories}
          activeCat={activeCat}
          onSelectCategory={(slug) => applyOverrides({ category: slug })}
          onToggleInStock={() => applyOverrides({ inStock: inStockOnly ? "" : "1" })}
          onToggleFlashSale={() => applyOverrides({ flashSale: flashSaleOnly ? "" : "1" })}
          onClearAll={clearAllFilters}
        >
          {/* Danh mục gọn */}
          {filterSections.showCategories && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
              <span className="inline-flex shrink-0 items-center gap-1 font-hud text-[11px] text-[var(--muted)] mr-1">
                Danh mục:
              </span>
              <a
                href={buildUrl({ category: "" })}
                onClick={(e) => handleInstantLinkClick(e, { category: "" })}
                className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                  !activeCat
                    ? "liquid-glass-pill-gold font-bold"
                    : "liquid-glass-pill text-[var(--muted)]"
                }`}
              >
                Tất cả
              </a>
              {visibleCategories.map((c) => {
                const overrides = { category: activeCat === c.slug ? "" : c.slug };
                return (
                  <a
                    key={c.id}
                    href={buildUrl(overrides)}
                    onClick={(e) => handleInstantLinkClick(e, overrides)}
                    className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                      activeCat === c.slug
                        ? "liquid-glass-pill-active font-bold"
                        : "liquid-glass-pill text-[var(--muted)]"
                    }`}
                  >
                    {c.name} ({c.count})
                  </a>
                );
              })}
            </div>
          )}

          {/* Khoảng giá + Lọc nhanh gọn */}
          {(filterSections.showPriceBuckets || filterSections.showQuickSpecs) && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
              {filterSections.showPriceBuckets && activePriceBuckets.length > 0 && (
                <>
                  <span className="shrink-0 font-hud text-[11px] text-[var(--muted)] mr-1">
                    Tầm giá:
                  </span>
                  {activePriceBuckets.map((b) => {
                    const isSelected = minPriceStr === b.min && maxPriceStr === b.max;
                    const overrides = {
                      minPrice: isSelected ? "" : b.min,
                      maxPrice: isSelected ? "" : b.max,
                    };
                    return (
                      <a
                        key={b.id}
                        href={buildUrl(overrides)}
                        onClick={(e) => handleInstantLinkClick(e, overrides)}
                        className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                          isSelected
                            ? "liquid-glass-pill-gold font-bold"
                            : "liquid-glass-pill text-[var(--text)]"
                        }`}
                      >
                        {b.label}
                      </a>
                    );
                  })}
                </>
              )}

              {filterSections.showQuickSpecs && (
                <>
                  <a
                    href={buildUrl({ ram: activeRam === "16GB" ? "" : "16GB" })}
                    onClick={(e) =>
                      handleInstantLinkClick(e, {
                        ram: activeRam === "16GB" ? "" : "16GB",
                      })
                    }
                    className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                      activeRam === "16GB"
                        ? "liquid-glass-pill-active font-bold"
                        : "liquid-glass-pill text-[var(--text)]"
                    }`}
                  >
                    RAM 16GB+
                  </a>
                  <a
                    href={buildUrl({ gpu: activeGpu === "RTX" ? "" : "RTX" })}
                    onClick={(e) =>
                      handleInstantLinkClick(e, {
                        gpu: activeGpu === "RTX" ? "" : "RTX",
                      })
                    }
                    className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                      activeGpu === "RTX"
                        ? "liquid-glass-pill-active font-bold"
                        : "liquid-glass-pill text-[var(--text)]"
                    }`}
                  >
                    Card RTX
                  </a>
                  <a
                    href={buildUrl({ inStock: inStockOnly ? "" : "1" })}
                    onClick={(e) =>
                      handleInstantLinkClick(e, {
                        inStock: inStockOnly ? "" : "1",
                      })
                    }
                    className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                      inStockOnly
                        ? "badge-stock border font-bold shadow-sm"
                        : "liquid-glass-pill text-[var(--text)]"
                    }`}
                  >
                    • Còn hàng
                  </a>
                  <a
                    href={buildUrl({ flashSale: flashSaleOnly ? "" : "1" })}
                    onClick={(e) =>
                      handleInstantLinkClick(e, {
                        flashSale: flashSaleOnly ? "" : "1",
                      })
                    }
                    className={`shrink-0 rounded-full px-2.5 py-1 font-hud text-xs ${
                      flashSaleOnly
                        ? "bg-gradient-to-r from-rose-600 to-amber-500 text-white font-bold shadow-sm"
                        : "liquid-glass-pill text-[var(--text)] hover:border-rose-400/50"
                    }`}
                  >
                    🔥 Flash Sale
                  </a>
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

                const clearOverrides: Partial<CatalogFilterParams> =
                  cf.conditionType === "price"
                    ? { minPrice: "", maxPrice: "" }
                    : cf.conditionType === "inStock"
                    ? { inStock: "" }
                    : { [cf.conditionType]: "" };
                const nextOverrides = isSelected
                  ? clearOverrides
                  : getCustomFilterOverrides(cf);
                const href = isSelected
                  ? buildUrl(clearOverrides)
                  : buildCatalogCustomFilterHref(cf, (ov) => buildUrl(ov));

                return (
                  <a
                    key={cf.id}
                    href={href}
                    onClick={(e) => handleInstantLinkClick(e, nextOverrides)}
                    className={`shrink-0 rounded-full px-3 py-1 font-hud text-xs ${
                      isSelected
                        ? "liquid-glass-pill-active font-bold"
                        : "liquid-glass-pill text-[var(--text)]"
                    }`}
                  >
                    {cf.label}
                  </a>
                );
              })}
            </div>
          )}

          {/* Bộ lọc theo nhu cầu & thông số chuyên sâu (thu gọn mặc định giúp thấy danh sách máy ngay đầu trang) */}
          {(filterSections.showUseCases || filterSections.showAdvancedRow || hasAdvancedSelection) && (
            <details
              open={hasAdvancedSelection}
              className="group rounded-xl border border-[var(--border)]/70 bg-[var(--surface-2)]/30 px-3 py-2"
            >
              <summary className="cursor-pointer list-none flex items-center justify-between font-hud text-[11px] font-semibold text-[var(--cyan)]">
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>
                    Lọc theo nhu cầu &amp; thông số chuyên sâu (Tác vụ • Trọng lượng • Màn hình • Tấm nền)
                  </span>
                  {advancedSelectionCount > 0 && (
                    <span className="rounded-full bg-[var(--amber)] px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                      {advancedSelectionCount}
                    </span>
                  )}
                </span>
                <span className="text-[10px] text-[var(--muted)] group-open:hidden shrink-0 ml-2">
                  Mở rộng ▾
                </span>
                <span className="hidden text-[10px] text-[var(--muted)] group-open:inline shrink-0 ml-2">
                  Thu gọn ▴
                </span>
              </summary>

              <div className="mt-2.5 pt-2.5 border-t hairline-border space-y-2.5">
                {filterSections.showUseCases && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-hud text-[11px] font-bold text-[var(--muted)]">
                        Nhu cầu sử dụng:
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
                        const overrides = { useCase: selected ? "" : task.key };
                        return (
                          <a
                            key={task.key}
                            href={buildUrl(overrides)}
                            onClick={(e) => handleInstantLinkClick(e, overrides)}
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
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(filterSections.showAdvancedRow || hasAdvancedSelection) && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t hairline-border">
                    <span className="shrink-0 font-hud text-[11px] text-[var(--muted)]">
                      Trọng lượng:
                    </span>
                    {WEIGHT_OPTIONS.map((opt) => {
                      const selected = activeWeight === opt.key;
                      const overrides = { weight: selected ? "" : opt.key };
                      return (
                        <a
                          key={opt.key}
                          href={buildUrl(overrides)}
                          onClick={(e) => handleInstantLinkClick(e, overrides)}
                          className={`shrink-0 rounded-full px-2.5 py-0.5 font-hud text-[11px] ${
                            selected
                              ? "liquid-glass-pill-active font-bold"
                              : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                          }`}
                        >
                          {opt.label}
                        </a>
                      );
                    })}

                    <span className="shrink-0 font-hud text-[11px] text-[var(--muted)] ml-2">
                      Màn hình:
                    </span>
                    {SCREEN_SIZE_OPTIONS.map((opt) => {
                      const selected = activeScreenSize === opt.key;
                      const overrides = { screenSize: selected ? "" : opt.key };
                      return (
                        <a
                          key={opt.key}
                          href={buildUrl(overrides)}
                          onClick={(e) => handleInstantLinkClick(e, overrides)}
                          className={`shrink-0 rounded-full px-2.5 py-0.5 font-hud text-[11px] ${
                            selected
                              ? "liquid-glass-pill-active font-bold"
                              : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                          }`}
                        >
                          {opt.label}
                        </a>
                      );
                    })}

                    <span className="shrink-0 font-hud text-[11px] text-[var(--muted)] ml-2">
                      Tấm nền:
                    </span>
                    {PANEL_OPTIONS.map((opt) => {
                      const selected = activePanel === opt.key;
                      const overrides = { panel: selected ? "" : opt.key };
                      return (
                        <a
                          key={opt.key}
                          href={buildUrl(overrides)}
                          onClick={(e) => handleInstantLinkClick(e, overrides)}
                          className={`shrink-0 rounded-full px-2.5 py-0.5 font-hud text-[11px] ${
                            selected
                              ? "liquid-glass-pill-active font-bold"
                              : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                          }`}
                        >
                          {opt.label}
                        </a>
                      );
                    })}
                  </div>
                )}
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
              <a
                key={chip.label}
                href={buildUrl(chip.overrides)}
                onClick={(e) => handleInstantLinkClick(e, chip.overrides)}
                className="liquid-glass-pill-active inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-hud text-[11px] hover:border-red-400 hover:text-red-400 transition-colors"
              >
                <span>{chip.label}</span>
                <span aria-hidden="true" className="font-bold">
                  ×
                </span>
              </a>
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
                const overrides = { brand: isSelected ? "" : b };
                return (
                  <a
                    key={b}
                    href={buildUrl(overrides)}
                    onClick={(e) => handleInstantLinkClick(e, overrides)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 font-hud text-[11px] ${
                      isSelected
                        ? "liquid-glass-pill-gold font-bold"
                        : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {b}
                  </a>
                );
              })}
              {hasAnyFilter && (
                <a
                  href="/laptop"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                      e.preventDefault();
                      clearAllFilters();
                    }
                  }}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-red-500/45 bg-red-500/10 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--red)]"
                >
                  <RotateCcw className="h-3 w-3" /> Xóa lọc
                </a>
              )}
            </div>
          ) : (
            <div>
              {hasAnyFilter && (
                <a
                  href="/laptop"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                      e.preventDefault();
                      clearAllFilters();
                    }
                  }}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-red-500/45 bg-red-500/10 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--red)]"
                >
                  <RotateCcw className="h-3 w-3" /> Xóa lọc
                </a>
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
            ].map((s) => {
              const overrides = { sort: s.key === "newest" ? "" : s.key };
              return (
                <a
                  key={s.key}
                  href={buildUrl(overrides)}
                  onClick={(e) => handleInstantLinkClick(e, overrides)}
                  className={`shrink-0 rounded-lg px-2.5 py-1 font-hud text-[11px] ${
                    sort === s.key
                      ? "liquid-glass-pill-active font-bold"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {s.label}
                </a>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grid Results (instant 0ms updates without remount flash) */}
      <div ref={gridTopRef} className="scroll-mt-24">
        {laptops.length === 0 ? (
          <div className="mt-8 hud-frame hud-chamfer p-10 text-center space-y-3">
            <p className="text-base font-bold text-[var(--text)]">
              Chưa có laptop nào khớp bộ lọc hiện tại.
            </p>
            <a
              href="/laptop"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                  e.preventDefault();
                  clearAllFilters();
                }
              }}
              className="hud-btn-gold hud-chamfer-sm inline-block px-5 py-2.5 font-hud text-xs"
            >
              Xem lại tất cả laptop
            </a>
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-5">
              {laptops.map((laptop) => (
                <LaptopCard key={laptop.id} laptop={laptop} />
              ))}
            </div>

            {/* Pagination Bar */}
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
                    <a
                      href={buildUrl({ page: String(currentPage - 1) })}
                      onClick={(e) =>
                        handleInstantLinkClick(
                          e,
                          { page: String(currentPage - 1) },
                          { scrollToGrid: true }
                        )
                      }
                      className="liquid-glass-pill inline-flex h-9 items-center gap-1 rounded-xl px-3 font-hud text-xs text-[var(--text)]"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" /> Trước
                    </a>
                  ) : (
                    <span className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 font-hud text-xs text-[var(--muted)] opacity-45">
                      <ChevronLeft className="h-3.5 w-3.5" /> Trước
                    </span>
                  )}

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                    const active = pageNum === currentPage;
                    return (
                      <a
                        key={pageNum}
                        href={buildUrl({ page: String(pageNum) })}
                        onClick={(e) =>
                          handleInstantLinkClick(
                            e,
                            { page: String(pageNum) },
                            { scrollToGrid: true }
                          )
                        }
                        aria-current={active ? "page" : undefined}
                        className={`flex h-9 min-w-[36px] items-center justify-center rounded-xl px-2.5 font-hud text-xs font-bold transition-all ${
                          active ? "hud-btn-gold" : "liquid-glass-pill text-[var(--text)]"
                        }`}
                      >
                        {pageNum}
                      </a>
                    );
                  })}

                  {currentPage < totalPages ? (
                    <a
                      href={buildUrl({ page: String(currentPage + 1) })}
                      onClick={(e) =>
                        handleInstantLinkClick(
                          e,
                          { page: String(currentPage + 1) },
                          { scrollToGrid: true }
                        )
                      }
                      className="liquid-glass-pill inline-flex h-9 items-center gap-1 rounded-xl px-3 font-hud text-xs text-[var(--text)]"
                    >
                      Sau <ChevronRight className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 font-hud text-xs text-[var(--muted)] opacity-45">
                      Sau <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              )}
            </nav>
          </>
        )}
      </div>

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
  );
}
