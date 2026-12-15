import React from "react";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

export default async function TestLaptopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { setting, slotMap, categories, recentLaptops } = await getStoreShellData();
  const logoSlot = slotMap.get("store_logo");

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <SiteHeader
        setting={setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={categories}
        recentLaptops={recentLaptops}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 py-5 sm:py-8">
        {children}
      </main>
      <SiteFooter
        setting={setting}
        categories={categories}
        recentLaptops={recentLaptops}
      />
    </div>
  );
}
