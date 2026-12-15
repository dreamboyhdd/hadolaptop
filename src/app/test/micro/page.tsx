import React from "react";
import type { Metadata } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { MicTesterClient } from "@/components/diagnostics/MicTesterClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Test Micro Laptop Online Miễn Phí (Sóng Âm Real-time & Ghi Âm Nghe Lại)",
    description: `Công cụ test micro laptop online tại ${setting.storeName}: xem sóng âm, đo cường độ dB, tắt lọc ồn kiểm tra mic gốc và ghi âm nghe lại ngay lập tức.`,
    alternates: {
      canonical: "/test/micro",
    },
  };
}

export default async function MicTestPage() {
  const { setting } = await getStoreShellData();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Test Laptop Online", path: "/test" },
      { name: "Test Micro", path: "/test/micro" },
    ],
    setting.siteUrl
  );

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <MicTesterClient />
    </>
  );
}
