import React from "react";
import type { Metadata } from "next";
import { getStoreShellData } from "@/lib/store-data";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { ConnectivityTesterClient } from "@/components/diagnostics/ConnectivityTesterClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting } = await getStoreShellData();
  return {
    title: "Test Wi-Fi & Bluetooth Laptop Online (Đo Ping, Jitter & Quét Bluetooth)",
    description: `Kiểm tra độ ổn định Wi-Fi (Ping, Jitter, Packet Loss) và test card Bluetooth laptop trực tuyến tại ${setting.storeName}.`,
    alternates: {
      canonical: "/test/ket-noi",
    },
  };
}

export default async function ConnectivityTestPage() {
  const { setting } = await getStoreShellData();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Test Laptop Online", path: "/test" },
      { name: "Wi-Fi & Bluetooth", path: "/test/ket-noi" },
    ],
    setting.siteUrl
  );

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <ConnectivityTesterClient />
    </>
  );
}
