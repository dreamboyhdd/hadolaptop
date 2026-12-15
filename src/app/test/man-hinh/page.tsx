import React from "react";
import type { Metadata } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { ScreenTesterClient } from "@/components/diagnostics/ScreenTesterClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Test Màn Hình Laptop & Cảm Ứng Đa Điểm Online (Soi Điểm Chết, Hở Sáng, Đo Hz)",
    description: `Công cụ kiểm tra màn hình laptop online miễn phí tại ${setting.storeName}: soi điểm chết, hở sáng, ám màu, gradient, ghosting, đo tần số quét Hz thực tế và test cảm ứng đa điểm.`,
    alternates: {
      canonical: "/test/man-hinh",
    },
  };
}

export default async function ScreenTestPage() {
  const { setting } = await getStoreShellData();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Test Laptop Online", path: "/test" },
      { name: "Màn Hình & Cảm Ứng", path: "/test/man-hinh" },
    ],
    setting.siteUrl
  );

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <ScreenTesterClient />
    </>
  );
}
