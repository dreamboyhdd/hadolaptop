import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { getStoreShellData } from "@/lib/store-data";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import { getSiteUrl, resolveOgImageUrl } from "@/lib/seo";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-mono",
  display: "swap",
});

const siteUrl = getSiteUrl();

export async function generateMetadata(): Promise<Metadata> {
  let storeName = "Laptop Tân Bình";
  let ogImageRaw = DEFAULT_SLOT_IMAGE_MAP.seo_og_default;
  let faviconUrl = DEFAULT_SLOT_IMAGE_MAP.store_favicon;

  try {
    const { setting, slotMap } = await getStoreShellData();
    storeName = setting.storeName || storeName;
    ogImageRaw =
      slotMap.get("seo_og_default")?.imageUrl ||
      DEFAULT_SLOT_IMAGE_MAP.seo_og_default;
    faviconUrl =
      slotMap.get("store_favicon")?.imageUrl ||
      DEFAULT_SLOT_IMAGE_MAP.store_favicon;
  } catch {
    // fallback gracefully during static pre-render if DB is unavailable
  }

  const ogImage = resolveOgImageUrl(ogImageRaw, DEFAULT_SLOT_IMAGE_MAP.seo_og_default);
  const ogTitle = `${storeName} | Laptop Tuyển Chọn Giá Tốt`;
  const ogDescription =
    "Laptop nguyên zin tuyển chọn, bảo hành 12 tháng tại 30/7 Nguyễn Hiến Lê, P.13, Tân Bình. Gọi 0817762211.";

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${storeName} | Laptop Tuyển Chọn Giá Tốt – 30/7 Nguyễn Hiến Lê`,
      template: `%s | ${storeName}`,
    },
    description:
      "Cửa hàng kinh doanh laptop văn phòng, gaming, đồ họa, MacBook nguyên zin tại 30/7 Nguyễn Hiến Lê, Phường 13, Tân Bình. Bảo hành 12 tháng, bao test 7 ngày. Hotline 0817762211.",
    keywords: [
      "mua laptop tân bình",
      "laptop cũ uy tín tân bình",
      "laptop văn phòng giá rẻ",
      "laptop gaming tân bình",
      "laptop nguyễn hiến lê",
    ],
    icons: {
      icon: faviconUrl,
      shortcut: faviconUrl,
      apple: faviconUrl,
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      url: siteUrl,
      siteName: storeName,
      title: ogTitle,
      description: ogDescription,
      images: ogImage
        ? [
            {
              url: ogImage,
              width: 1200,
              height: 630,
              alt: storeName,
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: ogImage ? [ogImage] : undefined,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let storePhone = "0817762211";
  try {
    const { setting } = await getStoreShellData();
    if (setting?.phone) storePhone = setting.phone;
  } catch {
    // fallback if DB unavailable during static build
  }

  return (
    <html lang="vi" data-theme="dark" suppressHydrationWarning>
      <body className={`${inter.variable} ${jetbrainsMono.variable} antialiased min-h-screen`}>
        <StoreProvider>
          {children}
          <MobileBottomNav phone={storePhone} />
        </StoreProvider>
      </body>
    </html>
  );
}
