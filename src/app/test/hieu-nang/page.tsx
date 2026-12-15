import React from "react";
import type { Metadata } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { PerformanceTesterClient } from "@/components/diagnostics/PerformanceTesterClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Test Hiệu Năng CPU, GPU, RAM & SSD Laptop Online (Stress Test Quạt & FPS)",
    description: `Công cụ kiểm tra hiệu năng laptop online tại ${setting.storeName}: stress test CPU đa luồng test quạt tản nhiệt, benchmark GPU WebGL 3D FPS, đo băng thông RAM và tốc độ đọc/ghi SSD.`,
    alternates: {
      canonical: "/test/hieu-nang",
    },
  };
}

export default async function PerformanceTestPage() {
  const { setting } = await getStoreShellData();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Test Laptop Online", path: "/test" },
      { name: "CPU, GPU, RAM & SSD", path: "/test/hieu-nang" },
    ],
    setting.siteUrl
  );

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <PerformanceTesterClient />
    </>
  );
}
