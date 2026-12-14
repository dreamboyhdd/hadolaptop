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

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Thu cũ đổi mới Laptop & Định giá online",
    description: `Định giá laptop cũ nhanh chóng, đầy đủ cấu hình pin - sạc - màn hình - card đồ họa, trợ giá lên đời laptop sẵn hàng tại ${setting.storeName}.`,
  };
}

export default async function TradeInPage({
  searchParams,
}: {
  searchParams: Promise<{ target?: string }>;
}) {
  const sp = await searchParams;
  await ensureAutoFlashSaleSynced();

  const [shell, rawAvailableLaptops] = await Promise.all([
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
  ]);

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

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <SiteHeader
        setting={shell.setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />
      <main className="flex-1">
        <TradeInClient
          targetLaptops={availableLaptops}
          initialTargetId={validInitialTargetId}
          storePhone={shell.setting.phone}
        />
      </main>
      <SiteFooter
        setting={shell.setting}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />
    </div>
  );
}
