import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { AnalyticsAndMonitoring } from "@/components/AnalyticsAndMonitoring";
import { getStoreShellData } from "@/lib/store-data";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import { getSiteUrl, resolveOgImageUrl } from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import {
  DEFAULT_BRAND,
  deriveShortArea,
  resolveEffectiveSeoMeta,
} from "@/lib/brand-defaults";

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

export async function generateMetadata(): Promise<Metadata> {
  let settingData: Partial<typeof DEFAULT_BRAND> = DEFAULT_BRAND;
  let ogImageRaw = DEFAULT_SLOT_IMAGE_MAP.seo_og_default;
  let faviconUrl = DEFAULT_SLOT_IMAGE_MAP.store_favicon;

  try {
    const { setting, slotMap } = await getStoreShellData();
    settingData = setting;
    ogImageRaw =
      slotMap.get("seo_og_default")?.imageUrl ||
      DEFAULT_SLOT_IMAGE_MAP.seo_og_default;
    faviconUrl =
      slotMap.get("store_favicon")?.imageUrl ||
      DEFAULT_SLOT_IMAGE_MAP.store_favicon;
  } catch {
    // fallback gracefully during static pre-render if DB is unavailable
  }

  const activeSiteUrl = await resolvePublicSiteUrl(settingData.siteUrl);
  const storeName = settingData.storeName || DEFAULT_BRAND.storeName;
  const seoMeta = resolveEffectiveSeoMeta(settingData);
  const ogImage = resolveOgImageUrl(
    ogImageRaw,
    DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
    activeSiteUrl
  );

  return {
    metadataBase: new URL(activeSiteUrl),
    title: {
      default: seoMeta.title,
      template: `%s | ${storeName}`,
    },
    description: seoMeta.description,
    keywords: seoMeta.keywords,
    icons: {
      icon: faviconUrl,
      shortcut: faviconUrl,
      apple: faviconUrl,
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      url: activeSiteUrl,
      siteName: storeName,
      title: seoMeta.ogTitle,
      description: seoMeta.ogDescription,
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
      title: seoMeta.ogTitle,
      description: seoMeta.ogDescription,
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
  let storeName = DEFAULT_BRAND.storeName;
  let storeShortArea = DEFAULT_BRAND.shortArea;
  let storeAddress = DEFAULT_BRAND.address;
  let storePhone = DEFAULT_BRAND.phone;
  let storeZaloUrl = DEFAULT_BRAND.zaloUrl;
  let storeFacebookUrl = DEFAULT_BRAND.facebookUrl;
  try {
    const { setting } = await getStoreShellData();
    if (setting?.storeName) storeName = setting.storeName;
    if (setting?.address) storeAddress = setting.address;
    if (setting?.phone) storePhone = setting.phone;
    storeShortArea = deriveShortArea(
      setting?.shortArea,
      storeAddress,
      storeName
    );
    if (setting?.zaloUrl) {
      storeZaloUrl = setting.zaloUrl;
    } else if (setting?.phone) {
      storeZaloUrl = `https://zalo.me/${setting.phone}`;
    }
    if (typeof setting?.facebookUrl === "string") {
      storeFacebookUrl = setting.facebookUrl;
    }
  } catch {
    // fallback if DB unavailable during static build
  }

  const turnstileSiteKey =
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ||
    process.env.TURNSTILE_SITE_KEY?.trim() ||
    "";

  return (
    <html lang="vi" data-theme="dark" suppressHydrationWarning>
      <body className={`${inter.variable} ${jetbrainsMono.variable} antialiased min-h-screen`}>
        <StoreProvider
          brand={{
            storeName,
            shortArea: storeShortArea,
            address: storeAddress,
            phone: storePhone,
            facebookUrl: storeFacebookUrl,
            turnstileSiteKey,
          }}
        >
          {children}
          <MobileBottomNav phone={storePhone} zaloUrl={storeZaloUrl} />
          <AnalyticsAndMonitoring />
        </StoreProvider>
      </body>
    </html>
  );
}
