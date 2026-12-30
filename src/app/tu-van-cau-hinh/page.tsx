import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getStoreShellData } from "@/lib/store-data";
import { ensureAutoFlashSaleSynced, normalizeLaptopDisplayPricing } from "@/lib/auto-flash-sale";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ConfigAdvisorClient, type AdvisorLaptopItem } from "@/components/ConfigAdvisorClient";
import { JsonLd } from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildWebApplicationJsonLd,
  resolveOgImageUrl,
  toAbsoluteUrl,
} from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import { parseConfigAdvisorJson } from "@/lib/site-tools-config";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting, slotMap } = await getStoreShellData();
  const title = "Tư Vấn Chọn Cấu Hình Laptop Theo Game & Phần Mềm";
  const description = `Công cụ chọn laptop miễn phí tại ${setting.storeName}: nhập tựa game (Valorant, GTA V, CS2) hoặc phần mềm (AutoCAD, Premiere, lập trình IT) và ngân sách để gợi ý máy sẵn kho chuẩn nhất.`;
  const canonicalPath = "/tu-van-cau-hinh";
  const activeSiteUrl = await resolvePublicSiteUrl(setting.siteUrl);
  const ogImage = resolveOgImageUrl(
    slotMap.get("seo_og_default")?.imageUrl,
    DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
    activeSiteUrl
  );

  return {
    title,
    description,
    alternates: { canonical: toAbsoluteUrl(canonicalPath, activeSiteUrl) },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "vi_VN",
      siteName: setting.storeName,
      url: toAbsoluteUrl(canonicalPath, activeSiteUrl),
      images: ogImage ? [{ url: ogImage, width: 1200, height: 630, alt: title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function ConfigAdvisorPage() {
  await ensureAutoFlashSaleSynced().catch(() => null);

  const [shell, rawLaptops, rawAdvisorRow] = await Promise.all([
    getStoreShellData(),
    prisma.laptopPost.findMany({
      where: { status: "AVAILABLE" },
      include: { category: { select: { name: true } } },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    }),
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { configAdvisorJson: true },
    }),
  ]);
  const advisorConfig = parseConfigAdvisorJson(rawAdvisorRow?.configAdvisorJson);

  const nowMs = Date.now();
  const laptops: AdvisorLaptopItem[] = rawLaptops.map((l) => {
    const norm = normalizeLaptopDisplayPricing(l, nowMs);
    return {
      id: l.id,
      slug: l.slug,
      title: l.title,
      brand: l.brand,
      categoryName: l.category.name,
      price: norm.price,
      cpu: l.cpu,
      ram: l.ram,
      ssd: l.ssd,
      gpu: l.gpu,
      screen: l.screen,
      weight: l.weight,
      condition: l.condition,
      warranty: l.warranty,
      coverImageUrl: l.coverImageUrl,
      placeholderColor: l.placeholderColor,
    };
  });

  const logoSlot = shell.slotMap.get("store_logo");
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Tư vấn cấu hình Laptop", path: "/tu-van-cau-hinh" },
    ],
    shell.setting.siteUrl
  );
  const webAppJsonLd = buildWebApplicationJsonLd({
    name: "Công Cụ Tư Vấn Cấu Hình Laptop Theo Game & Phần Mềm",
    description: `Gợi ý cấu hình laptop phù hợp nhất theo game, phần mềm đồ họa/lập trình và ngân sách tại ${shell.setting.storeName}.`,
    path: "/tu-van-cau-hinh",
    storeName: shell.setting.storeName,
    siteUrl: shell.setting.siteUrl,
  });
  const faqJsonLd = buildFaqJsonLd([
    {
      question: "Chơi Valorant, CS2, GTA V cần laptop cấu hình tối thiểu thế nào?",
      answer:
        "Nên chọn laptop có CPU Intel Core i5 Gen 10+ hoặc Ryzen 5 4600H+, RAM tối thiểu 16GB và card đồ họa rời GTX 1650 / RTX 2050 / RTX 3050 trở lên để giữ FPS ổn định.",
    },
    {
      question: "Học IT, AutoCAD hay dựng phim Premiere nên ưu tiên RAM hay GPU?",
      answer:
        "Lập trình IT nên ưu tiên RAM 16GB–32GB và CPU đa nhân; còn AutoCAD 3D, Blender, Premiere Pro cần kết hợp cả RAM 16GB+ và GPU rời RTX.",
    },
  ]);

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={webAppJsonLd} />
      {faqJsonLd && <JsonLd data={faqJsonLd} />}

      <SiteHeader
        setting={shell.setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 py-6 sm:py-8">
        <ConfigAdvisorClient laptops={laptops} config={advisorConfig} />
      </main>

      <SiteFooter
        setting={shell.setting}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />
    </div>
  );
}
