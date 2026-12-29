import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AppointmentClient } from "@/components/AppointmentClient";
import { AntdProvider } from "@/components/AntdProvider";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, resolveOgImageUrl, toAbsoluteUrl } from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting, slotMap } = await getStoreShellData();
  const title = "Đặt lịch hẹn xem máy & Nâng cấp phần cứng";
  const description = `Đặt lịch ghé cửa hàng ${setting.storeName} (${setting.address}) để test máy trực tiếp hoặc vệ sinh, nâng cấp RAM/SSD.`;
  const canonicalPath = "/dat-lich";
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

export default async function AppointmentPage({
  searchParams,
}: {
  searchParams: Promise<{ laptopId?: string }>;
}) {
  const sp = await searchParams;
  const [shell, laptops] = await Promise.all([
    getStoreShellData(),
    prisma.laptopPost.findMany({
      where: { status: "AVAILABLE" },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        price: true,
        brand: true,
        cpu: true,
        ram: true,
        ssd: true,
        gpu: true,
        coverImageUrl: true,
      },
    }),
  ]);

  const logoSlot = shell.slotMap.get("store_logo");
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Đặt lịch xem máy", path: "/dat-lich" },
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
          <AppointmentClient
            laptops={laptops}
            initialLaptopId={sp.laptopId || ""}
            storeAddress={shell.setting.address}
            storePhone={shell.setting.phone}
            workingHours={shell.setting.workingHours}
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
