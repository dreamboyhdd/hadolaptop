import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";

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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Laptop Tân Bình | Laptop Tuyển Chọn Giá Tốt – 30/7 Nguyễn Hiến Lê",
    template: "%s | Laptop Tân Bình",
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
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "Laptop Tân Bình",
    title: "Laptop Tân Bình | Laptop Tuyển Chọn Giá Tốt",
    description:
      "Laptop nguyên zin tuyển chọn, bảo hành 12 tháng tại 30/7 Nguyễn Hiến Lê, P.13, Tân Bình. Gọi 0817762211.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" data-theme="dark" suppressHydrationWarning>
      <body className={`${inter.variable} ${jetbrainsMono.variable} antialiased min-h-screen`}>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
