import React from "react";
import type { Metadata } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { OrderLookupClient } from "@/components/OrderLookupClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tra cứu đơn hàng công khai",
  description:
    "Kiểm tra tình trạng đơn hàng laptop bằng mã đơn hàng và số điện thoại.",
};

export default async function OrderLookupPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const sp = await searchParams;
  const shell = await getStoreShellData();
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
        <OrderLookupClient
          initialCode={sp.code || ""}
          storePhone={shell.setting.phone}
          bankId={shell.setting.bankId}
          bankAccountNo={shell.setting.bankAccountNo}
          bankAccountName={shell.setting.bankAccountName}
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
