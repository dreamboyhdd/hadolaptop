import React from "react";
import type { Metadata } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { CameraTesterClient } from "@/components/diagnostics/CameraTesterClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Test Camera / Webcam Laptop Online Miễn Phí (Đo Độ Phân Giải & FPS)",
    description: `Kiểm tra camera laptop trực tuyến miễn phí tại ${setting.storeName}: xem độ phân giải thực, FPS thực tế, chuyển nhiều webcam, lật gương và chụp ảnh test.`,
    alternates: {
      canonical: "/test/camera",
    },
  };
}

export default async function CameraTestPage() {
  const { setting } = await getStoreShellData();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Test Laptop Online", path: "/test" },
      { name: "Test Camera", path: "/test/camera" },
    ],
    setting.siteUrl
  );

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <CameraTesterClient />
    </>
  );
}
