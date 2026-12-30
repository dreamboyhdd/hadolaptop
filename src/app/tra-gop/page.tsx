import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getStoreShellData } from "@/lib/store-data";
import { ensureAutoFlashSaleSynced, normalizeLaptopDisplayPricing } from "@/lib/auto-flash-sale";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { InstallmentCalculatorClient } from "@/components/InstallmentCalculatorClient";
import { SocialShareBar } from "@/components/SocialShareBar";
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
import { parseInstallmentConfigJson } from "@/lib/site-tools-config";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting, slotMap } = await getStoreShellData();
  const title = "Ước Tính Trả Góp Mua Laptop — Tính Nhanh Khoản Góp Hàng Tháng";
  const description = `Công cụ tính nhanh khoản trả trước và số tiền góp hàng tháng (3, 6, 9, 12 tháng) khi mua laptop tại ${setting.storeName}.`;
  const canonicalPath = "/tra-gop";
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

export default async function InstallmentPage({
  searchParams,
}: {
  searchParams: Promise<{ price?: string }>;
}) {
  const sp = await searchParams;
  await ensureAutoFlashSaleSynced().catch(() => null);

  const [shell, rawLaptops, rawInstallmentRow] = await Promise.all([
    getStoreShellData(),
    prisma.laptopPost.findMany({
      where: { status: "AVAILABLE" },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        badgeText: true,
        price: true,
        originalPrice: true,
        flashSalePrice: true,
        flashSaleEndsAt: true,
      },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    }),
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { installmentConfigJson: true },
    }),
  ]);
  const installmentConfig = parseInstallmentConfigJson(
    rawInstallmentRow?.installmentConfigJson
  );

  const nowMs = Date.now();
  const laptops = rawLaptops.map((l) => {
    const norm = normalizeLaptopDisplayPricing(l, nowMs);
    return {
      id: l.id,
      title: l.title,
      slug: l.slug,
      price: norm.price,
    };
  });

  const parsedPrice = Number(sp.price);
  const initialPrice =
    Number.isFinite(parsedPrice) && parsedPrice >= 1_000_000
      ? parsedPrice
      : laptops[0]?.price || 15_000_000;

  const logoSlot = shell.slotMap.get("store_logo");
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Ước tính trả góp", path: "/tra-gop" },
    ],
    shell.setting.siteUrl
  );
  const webAppJsonLd = buildWebApplicationJsonLd({
    name: "Công Cụ Ước Tính Trả Góp Laptop",
    description: `Tính nhanh tiền trả trước và khoản góp hàng tháng khi mua laptop tại ${shell.setting.storeName}.`,
    path: "/tra-gop",
    storeName: shell.setting.storeName,
    siteUrl: shell.setting.siteUrl,
  });
  const faqJsonLd = buildFaqJsonLd([
    {
      question: "Có thể dùng laptop cũ đang xài để bù vào khoản trả trước không?",
      answer:
        "Hoàn toàn được. Bạn có thể mang máy cũ đến shop để định giá thu cũ đổi mới và trừ thẳng vào phần tiền trả trước.",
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

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 sm:px-6 py-6 sm:py-8 space-y-4">
        <InstallmentCalculatorClient
          laptops={laptops}
          initialPrice={initialPrice}
          storePhone={shell.setting.phone}
          config={installmentConfig}
        />
        <div className="flex justify-end">
          <SocialShareBar
            compact
            title="Công cụ ước tính trả góp mua laptop"
            path="/tra-gop"
          />
        </div>
      </main>

      <SiteFooter
        setting={shell.setting}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />
    </div>
  );
}
