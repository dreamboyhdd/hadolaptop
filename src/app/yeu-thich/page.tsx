import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Heart } from "lucide-react";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { WishlistGridClient } from "@/components/WishlistGridClient";
import { buildShareMetadata } from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting, slotMap } = await getStoreShellData();
  const activeSiteUrl = await resolvePublicSiteUrl(setting.siteUrl);
  return buildShareMetadata({
    title: "Sản phẩm yêu thích",
    description: `Danh sách laptop bạn đã lưu vào mục yêu thích để theo dõi giá và so sánh tại ${setting.storeName}.`,
    canonicalPath: "/yeu-thich",
    siteUrl: activeSiteUrl,
    storeName: setting.storeName,
    defaultImageUrl:
      slotMap.get("seo_og_default")?.imageUrl || DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
    robots: { index: false, follow: true },
  });
}

export default async function WishlistPage() {
  const { setting, slotMap, categories, recentLaptops } = await getStoreShellData();
  const logoSlot = slotMap.get("store_logo");

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <SiteHeader
        setting={setting}
        categories={categories}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        recentLaptops={recentLaptops}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 space-y-5">
        <nav className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
          <Link href="/" className="hover:text-[var(--cyan)]">
            Trang chủ
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-[var(--text)] font-semibold">Sản phẩm yêu thích</span>
        </nav>

        <header className="hud-frame hud-chamfer p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/40 bg-rose-500/15 text-rose-400">
              <Heart className="h-5 w-5 fill-rose-400" />
            </div>
            <div>
              <h1 className="font-hud text-lg sm:text-xl font-extrabold text-[var(--text)]">
                Danh sách Laptop Yêu thích
              </h1>
              <p className="text-xs text-[var(--muted)]">
                Lưu lại các mẫu máy bạn ưng ý để dễ dàng xem lại hoặc đặt lịch test máy.
              </p>
            </div>
          </div>
        </header>

        <WishlistGridClient />
      </main>

      <SiteFooter
        setting={setting}
        categories={categories}
        recentLaptops={recentLaptops}
      />
    </div>
  );
}
