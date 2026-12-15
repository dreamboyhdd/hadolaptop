import React from "react";
import type { Metadata } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { BatteryTesterClient } from "@/components/diagnostics/BatteryTesterClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Kiểm Tra Pin Laptop & Độ Chai Pin Online (Đọc Battery Report)",
    description: `Công cụ kiểm tra pin laptop tại ${setting.storeName}: theo dõi tốc độ tụt pin trực tiếp và phân tích file battery-report.html để biết chính xác % chai pin và số lần sạc.`,
    alternates: {
      canonical: "/test/pin",
    },
  };
}

export default async function BatteryTestPage() {
  const { setting } = await getStoreShellData();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Test Laptop Online", path: "/test" },
      { name: "Kiểm Tra Pin", path: "/test/pin" },
    ],
    setting.siteUrl
  );

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <BatteryTesterClient />
    </>
  );
}
