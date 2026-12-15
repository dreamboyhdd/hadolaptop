import React from "react";
import type { Metadata } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { SpeakerTesterClient } from "@/components/diagnostics/SpeakerTesterClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Test Loa Laptop Trái Phải & Nhạc Không Quảng Cáo Online",
    description: `Kiểm tra loa laptop miễn phí tại ${setting.storeName}: test riêng loa trái/phải, quét tần số 40Hz–16kHz phát hiện rè loa và phát nhạc test sạch 100% không quảng cáo.`,
    alternates: {
      canonical: "/test/loa",
    },
  };
}

export default async function SpeakerTestPage() {
  const { setting } = await getStoreShellData();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Test Laptop Online", path: "/test" },
      { name: "Test Loa", path: "/test/loa" },
    ],
    setting.siteUrl
  );

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <SpeakerTesterClient />
    </>
  );
}
