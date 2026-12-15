import React from "react";
import type { Metadata } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { DiagnosticHubClient } from "@/components/diagnostics/DiagnosticHubClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Công Cụ Kiểm Tra Laptop Online Miễn Phí (Bàn Phím, Màn Hình, Camera, Mic, Loa)",
    description: `Bộ công cụ test laptop online miễn phí, không quảng cáo tại ${setting.storeName}: kiểm tra bàn phím, màn hình điểm chết, cảm ứng, chuột/touchpad, camera, micro ghi âm và loa trái/phải.`,
    alternates: {
      canonical: "/test",
    },
  };
}

export default async function TestLaptopHubPage() {
  const { setting } = await getStoreShellData();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Công cụ Test Laptop Online", path: "/test" },
    ],
    setting.siteUrl
  );

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <DiagnosticHubClient storeName={setting.storeName} />
    </>
  );
}
