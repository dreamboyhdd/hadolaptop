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
import { buildLaptopQueryArgs } from "@/lib/laptop-filter";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LaptopCard } from "@/components/LaptopCard";
import { JsonLd } from "@/components/JsonLd";
import {
  CyberReveal,
  CyberStaggerGrid,
  CyberStaggerItem,
} from "@/components/CyberMotion";
import { buildBreadcrumbJsonLd, buildCatalogItemListJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<CatalogParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  const activeCat = params.category?.trim() || "";
  if (activeCat) {
    const category = await prisma.category.findUnique({
      where: { slug: activeCat },
      select: { name: true, description: true, slug: true },
    });
    if (category) {
      const title = `${category.name} Tuyển Chọn Giá Tốt`;
      const description =
        category.description ||
        `Danh sách ${category.name} kiểm tra kỹ 15 bước, bảo hành đến 12 tháng tại Laptop Tân Bình.`;
      return {
        title,
        description,
        alternates: {
          canonical: `/laptop?category=${category.slug}`,
        },
        openGraph: {
          title,
          description,
        },
      };
    }
  }

  return {
    title: "Kho Laptop Đang Bán",
    description:
      "Danh sách đầy đủ laptop văn phòng, laptop gaming, đồ họa, MacBook tuyển chọn giá tốt tại 30/7 Nguyễn Hiến Lê, P.13, Tân Bình.",
    alternates: {
      canonical: "/laptop",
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
  inStock?: string;
  page?: string;
}

const PAGE_SIZE = 12;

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
  const inStockOnly = params.inStock === "1";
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
    inStock: inStockOnly,
  });

  const [
    { setting, slotMap, categories, recentLaptops },
    totalCount,
    brandRows,
    initialLaptops,
  ] = await Promise.all([
    getStoreShellData(),
    prisma.laptopPost.count({ where }),
    prisma.laptopPost.findMany({
      where: { status: { not: "HIDDEN" } },
      select: { brand: true },
      distinct: ["brand"],
    }),
    prisma.laptopPost.findMany({
      where,
      select: LAPTOP_SUMMARY_SELECT,
      orderBy,
      skip: (requestedPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const laptops =
    currentPage === requestedPage
      ? initialLaptops
      : await prisma.laptopPost.findMany({
          where,
          select: LAPTOP_SUMMARY_SELECT,
          orderBy,
          skip: (currentPage - 1) * PAGE_SIZE,
          take: PAGE_SIZE,
        });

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
    inStockOnly ? "1" : "0",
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
      inStock: inStockOnly ? "1" : "",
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
      inStockOnly
  );

  const startIdx = totalCount === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(currentPage * PAGE_SIZE, totalCount);

  const activeCategoryObj = categories.find((c) => c.slug === activeCat);
  const catalogPath = activeCategoryObj
    ? `/laptop?category=${activeCategoryObj.slug}`
    : "/laptop";
  const catalogTitle = activeCategoryObj
    ? `${activeCategoryObj.name} - Laptop Tân Bình`
    : "Kho Laptop Đang Bán";
  const catalogDescription = activeCategoryObj
    ? `Danh sách ${activeCategoryObj.name} kiểm tra kỹ 15 bước, bảo hành đến 12 tháng tại Laptop Tân Bình.`
    : "Danh sách đầy đủ laptop văn phòng, laptop gaming, đồ họa, MacBook tuyển chọn giá tốt tại 30/7 Nguyễn Hiến Lê, P.13, Tân Bình.";

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Trang chủ", path: "/" },
    { name: "Kho Laptop", path: "/laptop" },
    ...(activeCategoryObj
      ? [{ name: activeCategoryObj.name, path: `/laptop?category=${activeCategoryObj.slug}` }]
      : []),
  ]);
  const catalogJsonLd = buildCatalogItemListJsonLd({
    pageTitle: catalogTitle,
    pageDescription: catalogDescription,
    pagePath: catalogPath,
    items: laptops,
  });

  return (
    <div className="min-h-screen flex flex-col">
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
          <div className="hud-frame hud-chamfer p-4 sm:p-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border)] pb-3.5">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold hud-gradient-text">
                Kho Laptop Đang Bán ({totalCount} máy)
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-[var(--muted)]">
                Lọc nhanh theo tầm giá, RAM, hãng máy hoặc nhu cầu sử dụng.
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

          {/* Danh mục (cuộn ngang mượt trên Mobile) */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
            <span className="inline-flex shrink-0 items-center gap-1 font-hud text-xs text-[var(--muted)] mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Nhu cầu:
            </span>
            <Link
              href={buildUrl({ category: "" })}
              className={`shrink-0 rounded-full border px-3 py-1 font-hud text-xs ${
                !activeCat
                  ? "border-[var(--amber)] bg-[var(--amber)]/15 text-[var(--amber)]"
                  : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
              }`}
            >
              Tất cả
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={buildUrl({ category: activeCat === c.slug ? "" : c.slug })}
                className={`shrink-0 rounded-full border px-3 py-1 font-hud text-xs ${
                  activeCat === c.slug
                    ? "border-cyan-400 bg-cyan-500/15 text-cyan-300"
                    : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                }`}
              >
                {c.name} ({c.count})
              </Link>
            ))}
          </div>

          {/* Khoảng giá + RAM + RTX + Còn hàng (Mobile 1-tap horizontal strip) */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
            <span className="shrink-0 font-hud text-xs text-[var(--muted)] mr-1">Tầm giá:</span>
            {PRICE_BUCKETS.map((b) => {
              const isSelected = minPriceStr === b.min && maxPriceStr === b.max;
              return (
                <Link
                  key={b.key}
                  href={buildUrl({
                    minPrice: isSelected ? "" : b.min,
                    maxPrice: isSelected ? "" : b.max,
                  })}
                  className={`shrink-0 rounded-full border px-3 py-1 font-hud text-xs ${
                    isSelected
                      ? "border-[var(--amber)] bg-[var(--amber)]/15 text-[var(--amber)] font-bold"
                      : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
                  }`}
                >
                  {b.label}
                </Link>
              );
            })}

            {["8GB", "16GB", "32GB"].map((ramOpt) => {
              const isSelected = activeRam === ramOpt;
              return (
                <Link
                  key={ramOpt}
                  href={buildUrl({ ram: isSelected ? "" : ramOpt })}
                  className={`shrink-0 rounded-full border px-3 py-1 font-hud text-xs ${
                    isSelected
                      ? "border-cyan-400 bg-cyan-500/15 text-cyan-300 font-bold"
                      : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
                  }`}
                >
                  RAM {ramOpt}
                </Link>
              );
            })}

            <Link
              href={buildUrl({ gpu: activeGpu === "RTX" ? "" : "RTX" })}
              className={`shrink-0 rounded-full border px-3 py-1 font-hud text-xs ${
                activeGpu === "RTX"
                  ? "border-purple-400 bg-purple-500/20 text-purple-300 font-bold"
                  : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
              }`}
            >
              Card rời RTX
            </Link>

            <Link
              href={buildUrl({ inStock: inStockOnly ? "" : "1" })}
              className={`shrink-0 rounded-full border px-3 py-1 font-hud text-xs ${
                inStockOnly
                  ? "border-[var(--teal)] bg-[var(--teal)]/20 text-[var(--teal)] font-bold"
                  : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
              }`}
            >
              • Còn hàng
            </Link>
          </div>

          {/* Hãng & Sắp xếp */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border)]/60">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
              <span className="shrink-0 font-hud text-xs text-[var(--muted)] mr-1">Hãng:</span>
              {brands.map((b) => {
                const isSelected = activeBrandLower === b.toLowerCase();
                return (
                  <Link
                    key={b}
                    href={buildUrl({ brand: isSelected ? "" : b })}
                    className={`shrink-0 rounded border px-2.5 py-1 font-hud text-[11px] ${
                      isSelected
                        ? "border-[var(--amber)] bg-[var(--amber)]/15 text-[var(--amber)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                    }`}
                  >
                    {b}
                  </Link>
                );
              })}
              {hasAnyFilter && (
                <Link
                  href="/laptop"
                  className="shrink-0 inline-flex items-center gap-1 rounded border border-[var(--red)]/40 bg-[var(--red)]/10 px-2.5 py-1 font-hud text-[11px] text-[var(--red)]"
                >
                  <RotateCcw className="h-3 w-3" /> Xóa lọc
                </Link>
              )}
            </div>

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
                  className={`shrink-0 rounded px-2.5 py-1 font-hud text-[11px] ${
                    sort === s.key
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/50"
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
              className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
            >
              {laptops.map((laptop) => (
                <CyberStaggerItem key={laptop.id}>
                  <LaptopCard laptop={laptop} />
                </CyberStaggerItem>
              ))}
            </CyberStaggerGrid>

            {/* Pagination Bar */}
            <CyberReveal delay={0.05}>
              <nav
                aria-label="Phân trang danh sách laptop"
                className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
              >
              <p className="font-hud text-xs text-[var(--muted)]">
                Hiển thị <strong className="text-[var(--text)]">{startIdx}–{endIdx}</strong> trong{" "}
                <strong className="text-[var(--amber)]">{totalCount}</strong> máy • Trang{" "}
                <strong className="text-cyan-300">
                  {currentPage}/{totalPages}
                </strong>
              </p>

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {currentPage > 1 ? (
                    <Link
                      href={buildUrl({ page: String(currentPage - 1) })}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 font-hud text-xs text-[var(--text)] hover:border-cyan-400"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" /> Trước
                    </Link>
                  ) : (
                    <span className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border)]/50 bg-[var(--surface-2)]/40 px-3 font-hud text-xs text-[var(--muted)] opacity-50">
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
                        className={`flex h-9 min-w-[36px] items-center justify-center rounded-lg border px-2.5 font-hud text-xs font-bold transition-colors ${
                          active
                            ? "border-[var(--amber)] bg-[var(--amber)] text-black"
                            : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-cyan-400"
                        }`}
                      >
                        {pageNum}
                      </Link>
                    );
                  })}

                  {currentPage < totalPages ? (
                    <Link
                      href={buildUrl({ page: String(currentPage + 1) })}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 font-hud text-xs text-[var(--text)] hover:border-cyan-400"
                    >
                      Sau <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <span className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border)]/50 bg-[var(--surface-2)]/40 px-3 font-hud text-xs text-[var(--muted)] opacity-50">
                      Sau <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              )}
              </nav>
            </CyberReveal>
          </>
        )}
      </main>

      <SiteFooter setting={setting} categories={categories} recentLaptops={recentLaptops} />
    </div>
  );
}
