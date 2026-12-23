import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { resolvePublicSiteUrl } from "@/lib/seo-server";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "default" },
    select: { siteUrl: true },
  });
  const siteUrl = await resolvePublicSiteUrl(setting?.siteUrl);

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/laptop",
          "/laptop/*",
          "/mua-laptop/*",
          "/thuong-hieu/*",
          "/so-sanh",
          "/tu-van-cau-hinh",
          "/bang-gia-nang-cap",
          "/chinh-sach-bao-hanh",
          "/tra-cuu-bao-hanh",
          "/tra-gop",
          "/tin-tuc",
          "/tin-tuc/*",
          "/test",
          "/test/*",
          "/feed/*",
          "/og-image.jpg",
          "/api/og-image",
        ],
        disallow: [
          "/admin",
          "/admin/*",
          "/api/*",
          "/tai-khoan",
          "/tai-khoan/*",
          "/gio-hang",
          "/thanh-toan",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
