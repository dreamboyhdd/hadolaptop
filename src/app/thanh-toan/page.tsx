import React from "react";
import type { Metadata } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CheckoutPageClient } from "@/components/CheckoutPageClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Giỏ hàng & Thanh toán",
    description: `Kiểm tra giỏ hàng và đặt mua laptop nhanh chóng tại ${setting.storeName}.`,
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function CheckoutPage() {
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
        <CheckoutPageClient
          storePhone={shell.setting.phone}
          storeAddress={shell.setting.address}
          googleMapUrl={shell.setting.googleMapUrl}
          bankId={shell.setting.bankId}
          bankAccountNo={shell.setting.bankAccountNo}
          bankAccountName={shell.setting.bankAccountName}
          codDepositAmount={shell.setting.codDepositAmount}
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
