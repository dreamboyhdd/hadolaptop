import React from "react";
import type { Metadata } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { KeyboardTesterClient } from "@/components/diagnostics/KeyboardTesterClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Test Bàn Phím Laptop Online Miễn Phí (Keyboard Test Không Quảng Cáo)",
    description: `Công cụ kiểm tra bàn phím laptop online tại ${setting.storeName}: test liệt phím, kẹt phím, lỗi nhảy đúp (chattering) và đa phím NKRO cho Windows & MacBook.`,
    alternates: {
      canonical: "/test/ban-phim",
    },
  };
}

export default async function KeyboardTestPage() {
  const { setting } = await getStoreShellData();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Test Laptop Online", path: "/test" },
      { name: "Test Bàn Phím", path: "/test/ban-phim" },
    ],
    setting.siteUrl
  );

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <KeyboardTesterClient />
    </>
  );
}
