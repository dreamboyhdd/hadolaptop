import React, { Suspense } from "react";
import type { Metadata } from "next";
import {
  getCachedStorefrontLaptops,
  getStoreShellData,
} from "@/lib/store-data";
import {
  filterAndSortLaptopsClient,
  USE_CASE_OPTIONS,
} from "@/lib/laptop-filter";
import { getAllSeoLandingPagesFromDb } from "@/lib/seo-landing-pages";
import { JsonLd } from "@/components/JsonLd";
import { CatalogClient, type CatalogFilterParams } from "@/components/CatalogClient";
import { CatalogPageSkeleton } from "@/components/CyberSkeleton";
import {
  buildBreadcrumbJsonLd,
  buildCatalogItemListJsonLd,
  buildShareMetadata,
} from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import { parseCatalogFiltersConfig } from "@/lib/storefront-config";
import { ensureAutoFlashSaleSynced } from "@/lib/auto-flash-sale";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<CatalogFilterParams>;
}): Promise<Metadata> {
  const [params, { setting, slotMap, categories }] = await Promise.all([
    searchParams,
    getStoreShellData(),
  ]);
  const activeCat = params.category?.trim() || "";
  const activeUseCase = params.useCase?.trim() || "";
  const activeSiteUrl = await resolvePublicSiteUrl(setting.siteUrl);
  const defaultOgImg =
    slotMap.get("seo_og_default")?.imageUrl || DEFAULT_SLOT_IMAGE_MAP.seo_og_default;

  if (activeCat) {
    const category = categories.find((c) => c.slug === activeCat);
    if (category) {
      const title = `${category.name} Tuyển Chọn Giá Tốt`;
      const description = `Danh sách ${category.name} kiểm tra kỹ 15 bước, bảo hành từ 1 đến 12 tháng tại ${setting.storeName}.`;
      return buildShareMetadata({
        title,
        description,
        canonicalPath: `/laptop?category=${category.slug}`,
        siteUrl: activeSiteUrl,
        storeName: setting.storeName,
        defaultImageUrl: defaultOgImg,
      });
    }
  }

  const useCaseObj = USE_CASE_OPTIONS.find((u) => u.key === activeUseCase);
  if (useCaseObj) {
    const title = `Laptop ${useCaseObj.label} Tuyển Chọn`;
    return buildShareMetadata({
      title,
      description: `${useCaseObj.hint} Kiểm tra kỹ 15 bước tại ${setting.storeName}.`,
      canonicalPath: `/laptop?useCase=${useCaseObj.key}`,
      siteUrl: activeSiteUrl,
      storeName: setting.storeName,
      defaultImageUrl: defaultOgImg,
    });
  }

  const defaultCatalogDesc = `Danh sách đầy đủ laptop văn phòng, laptop gaming, đồ họa, MacBook tuyển chọn giá tốt tại ${setting.address}.`;

  return buildShareMetadata({
    title: "Kho Laptop Đang Bán",
    description: defaultCatalogDesc,
    canonicalPath: "/laptop",
    siteUrl: activeSiteUrl,
    storeName: setting.storeName,
    defaultImageUrl: defaultOgImg,
  });
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<CatalogFilterParams>;
}) {
  await ensureAutoFlashSaleSynced();

  const [params, { setting, categories }, allLaptops, seoLandingPages] =
    await Promise.all([
      searchParams,
      getStoreShellData(),
      getCachedStorefrontLaptops(),
      getAllSeoLandingPagesFromDb(),
    ]);

  const activeCat = params.category || "";
  const activeUseCase = params.useCase || "";
  const minPriceStr = params.minPrice || "";
  const maxPriceStr = params.maxPrice || "";
  const minPrice =
    minPriceStr && Number.isFinite(Number(minPriceStr)) ? Number(minPriceStr) : null;
  const maxPrice =
    maxPriceStr && Number.isFinite(Number(maxPriceStr)) ? Number(maxPriceStr) : null;

  // Deduplicate brands case-insensitively from cached catalog (0 extra DB queries)
  const brandMap = new Map<string, string>();
  for (const row of allLaptops) {
    const clean = row.brand.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!brandMap.has(key)) brandMap.set(key, clean);
  }
  const brands = Array.from(brandMap.values()).sort((a, b) => a.localeCompare(b, "vi"));

  const catalogFiltersCfg = parseCatalogFiltersConfig(
    (setting as { catalogFiltersJson?: string | null })?.catalogFiltersJson
  );

  const initialMatched = filterAndSortLaptopsClient(allLaptops, {
    category: activeCat || null,
    brand: params.brand || null,
    q: params.q?.trim() || null,
    sort: params.sort || "newest",
    minPrice,
    maxPrice,
    ram: params.ram || null,
    gpu: params.gpu || null,
    useCase: activeUseCase || null,
    weight: params.weight || null,
    screenSize: params.screenSize || null,
    panel: params.panel || null,
    inStock: params.inStock === "1",
    flashSale: params.flashSale === "1",
  });

  const activeCategoryObj = categories.find((c) => c.slug === activeCat);
  const activeUseCaseObj = USE_CASE_OPTIONS.find((u) => u.key === activeUseCase);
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
    items: initialMatched.slice(0, 20).map((item) => ({
      ...item,
      flashSaleEndsAt: item.flashSaleEndsAt ? new Date(item.flashSaleEndsAt) : null,
    })),
  });

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={catalogJsonLd} />
      <Suspense fallback={<CatalogPageSkeleton hideHeader />}>
        <CatalogClient
          allLaptops={allLaptops}
          categories={categories}
          brands={brands}
          initialParams={params}
          catalogFiltersCfg={catalogFiltersCfg}
          seoLandingPages={seoLandingPages.map((p) => ({
            slug: p.slug,
            label: p.label,
          }))}
          storeName={setting.storeName}
          storeAddress={setting.address}
        />
      </Suspense>
    </>
  );
}
