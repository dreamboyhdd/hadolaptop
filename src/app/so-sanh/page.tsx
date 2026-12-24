import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getStoreShellData } from "@/lib/store-data";
import { ensureAutoFlashSaleSynced, normalizeLaptopDisplayPricing } from "@/lib/auto-flash-sale";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CompareLaptopClient, type CompareLaptopItem } from "@/components/CompareLaptopClient";
import { JsonLd } from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildWebApplicationJsonLd,
  inferOgImageMimeType,
  resolveOgImageUrl,
  toAbsoluteUrl,
} from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}): Promise<Metadata> {
  const [sp, { setting, slotMap }] = await Promise.all([
    searchParams,
    getStoreShellData(),
  ]);
  const slugs = (sp.ids || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  let title = "So Sánh Cấu Hình & Giá Laptop Trực Tuyến";
  let description = `Đặt cạnh nhau tối đa 3 mẫu laptop để so sánh chi tiết CPU, GPU RTX, RAM, SSD, màn hình và giá bán thực tế tại ${setting.storeName}.`;
  let firstCoverImage: string | null = null;

  if (slugs.length >= 2) {
    const matched = await prisma.laptopPost.findMany({
      where: { slug: { in: slugs }, status: { not: "HIDDEN" } },
      select: { title: true, slug: true, coverImageUrl: true },
    });
    const ordered = slugs
      .map((s) => matched.find((m) => m.slug === s))
      .filter(
        (m): m is { title: string; slug: string; coverImageUrl: string | null } =>
          Boolean(m)
      );
    if (ordered.length >= 2) {
      title = `So sánh ${ordered[0].title} vs ${ordered[1].title}`;
      description = `So sánh chi tiết cấu hình CPU, GPU, RAM, màn hình và giá bán giữa ${ordered
        .map((m) => m.title)
        .join(" và ")} tại ${setting.storeName}.`;
      firstCoverImage = ordered.find((m) => Boolean(m.coverImageUrl))?.coverImageUrl || null;
    }
  }

  const canonicalPath = slugs.length >= 2 ? `/so-sanh?ids=${slugs.join(",")}` : "/so-sanh";
  const activeSiteUrl = await resolvePublicSiteUrl(setting.siteUrl);
  const ogImage = resolveOgImageUrl(
    firstCoverImage || slotMap.get("seo_og_default")?.imageUrl,
    DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
    activeSiteUrl
  );

  return {
    title,
    description,
    alternates: { canonical: toAbsoluteUrl("/so-sanh", activeSiteUrl) },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "vi_VN",
      siteName: setting.storeName,
      url: toAbsoluteUrl(canonicalPath, activeSiteUrl),
      images: ogImage
        ? [
            {
              url: ogImage,
              width: 1200,
              height: 630,
              alt: title,
              type: inferOgImageMimeType(ogImage),
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function CompareLaptopPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const sp = await searchParams;
  await ensureAutoFlashSaleSynced().catch(() => null);

  const [shell, rawLaptops] = await Promise.all([
    getStoreShellData(),
    prisma.laptopPost.findMany({
      where: { status: { not: "HIDDEN" } },
      include: { category: { select: { name: true } } },
      orderBy: [{ status: "asc" }, { featured: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  const nowMs = Date.now();
  const allLaptops: CompareLaptopItem[] = rawLaptops.map((l) => {
    const norm = normalizeLaptopDisplayPricing(l, nowMs);
    return {
      id: l.id,
      slug: l.slug,
      title: l.title,
      brand: l.brand,
      categoryName: l.category.name,
      price: norm.price,
      originalPrice: norm.originalPrice ?? null,
      status: l.status,
      condition: l.condition,
      warranty: l.warranty,
      cpu: l.cpu,
      ram: l.ram,
      ssd: l.ssd,
      gpu: l.gpu,
      screen: l.screen,
      battery: l.battery,
      weight: l.weight,
      ports: l.ports,
      os: l.os,
      coverImageUrl: l.coverImageUrl,
      placeholderColor: l.placeholderColor,
    };
  });

  const initialSlugs = (sp.ids || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  const logoSlot = shell.slotMap.get("store_logo");
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "So sánh Laptop", path: "/so-sanh" },
    ],
    shell.setting.siteUrl
  );
  const webAppJsonLd = buildWebApplicationJsonLd({
    name: "Công Cụ So Sánh Cấu Hình Laptop Trực Tuyến",
    description: `So sánh trực tiếp thông số CPU, GPU, RAM, màn hình và giá bán giữa các mẫu laptop tại ${shell.setting.storeName}.`,
    path: "/so-sanh",
    storeName: shell.setting.storeName,
    siteUrl: shell.setting.siteUrl,
  });

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={webAppJsonLd} />

      <SiteHeader
        setting={shell.setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 pt-5 pb-24 md:py-8">
        <CompareLaptopClient allLaptops={allLaptops} initialSlugs={initialSlugs} />
      </main>

      <SiteFooter
        setting={shell.setting}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />
    </div>
  );
}
