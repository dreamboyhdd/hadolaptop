import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AppointmentClient } from "@/components/AppointmentClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Đặt lịch hẹn xem máy & Nâng cấp phần cứng",
    description: `Đặt lịch ghé cửa hàng ${setting.storeName} (${setting.address}) để test máy trực tiếp hoặc vệ sinh, nâng cấp RAM/SSD.`,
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
        <AppointmentClient
          laptops={laptops}
          initialLaptopId={sp.laptopId || ""}
          storeAddress={shell.setting.address}
          storePhone={shell.setting.phone}
          workingHours={shell.setting.workingHours}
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
