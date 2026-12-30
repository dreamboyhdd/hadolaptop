import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getStoreShellData } from "@/lib/store-data";
import {
  ensureAutoFlashSaleSynced,
  normalizeLaptopDisplayPricing,
} from "@/lib/auto-flash-sale";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TradeInClient } from "@/components/TradeInClient";
import { AntdProvider } from "@/components/AntdProvider";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, resolveOgImageUrl, toAbsoluteUrl } from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import { parseTradeInPricingJson } from "@/lib/site-tools-config";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting, slotMap } = await getStoreShellData();
  const title = "Thu cũ đổi mới Laptop & Định giá online";
  const description = `Định giá laptop cũ nhanh chóng, đầy đủ cấu hình pin - sạc - màn hình - card đồ họa, trợ giá lên đời laptop sẵn hàng tại ${setting.storeName}.`;
  const canonicalPath = "/thu-cu-doi-moi";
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

export default async function TradeInPage({
  searchParams,
}: {
  searchParams: Promise<{ target?: string }>;
}) {
  const sp = await searchParams;
  await ensureAutoFlashSaleSynced();

  const [shell, rawAvailableLaptops, rawSetting] = await Promise.all([
    getStoreShellData(),
    prisma.laptopPost.findMany({
      where: { status: "AVAILABLE" },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        slug: true,
        brand: true,
        cpu: true,
        ram: true,
        ssd: true,
        gpu: true,
        price: true,
        originalPrice: true,
        coverImageUrl: true,
        status: true,
        flashSalePrice: true,
        flashSaleEndsAt: true,
        badgeText: true,
      },
    }),
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { tradeInPricingJson: true },
    }),
  ]);
  const tradeInPricing = parseTradeInPricingJson(rawSetting?.tradeInPricingJson);

  const availableLaptops = rawAvailableLaptops
    .filter((l) => l.status === "AVAILABLE")
    .map((item) => {
      const normalized = normalizeLaptopDisplayPricing(item);
      const effectivePrice =
        normalized.flashSalePrice && normalized.flashSalePrice > 0
          ? normalized.flashSalePrice
          : normalized.price;
      return {
        id: normalized.id,
        title: normalized.title,
        slug: normalized.slug,
        brand: normalized.brand,
        cpu: normalized.cpu,
        ram: normalized.ram,
        ssd: normalized.ssd,
        gpu: normalized.gpu,
        price: effectivePrice,
        coverImageUrl: item.coverImageUrl,
      };
    });

  const validInitialTargetId =
    sp.target && availableLaptops.some((l) => l.id === sp.target)
      ? sp.target
      : "";

  const logoSlot = shell.slotMap.get("store_logo");
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Thu cũ đổi mới", path: "/thu-cu-doi-moi" },
    ],
    shell.setting.siteUrl
  );

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <JsonLd data={breadcrumbJsonLd} />
      <SiteHeader
        setting={shell.setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />
      <main className="flex-1">
        <AntdProvider>
          <TradeInClient
            targetLaptops={availableLaptops}
            initialTargetId={validInitialTargetId}
            storePhone={shell.setting.phone}
            pricingConfig={tradeInPricing}
          />
        </AntdProvider>
      </main>
      <SiteFooter
        setting={shell.setting}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />
    </div>
  );
}
