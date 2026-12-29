import React from "react";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default async function StorefrontGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { setting, slotMap, categories, recentLaptops } =
    await getStoreShellData();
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
      {children}
      <SiteFooter
        setting={setting}
        categories={categories}
        recentLaptops={recentLaptops}
      />
    </div>
  );
}
