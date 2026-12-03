import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TradeInClient } from "@/components/TradeInClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Thu cũ đổi mới Laptop & Định giá online",
  description:
    "Định giá laptop cũ nhanh chóng, trợ giá lên đời laptop tuyển chọn tại Laptop Tân Bình.",
};

export default async function TradeInPage({
  searchParams,
}: {
  searchParams: Promise<{ target?: string }>;
}) {
  const sp = await searchParams;
  const [shell, availableLaptops] = await Promise.all([
    getStoreShellData(),
    prisma.laptopPost.findMany({
      where: { status: "AVAILABLE" },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: { id: true, title: true, slug: true, price: true },
      take: 40,
    }),
  ]);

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
          initialTargetId={sp.target || ""}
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
