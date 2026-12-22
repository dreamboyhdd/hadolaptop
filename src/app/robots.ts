import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "default" },
    select: { siteUrl: true },
  });
  const siteUrl = getSiteUrl(setting?.siteUrl);

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/laptop", "/laptop/*", "/mua-laptop/*", "/tin-tuc", "/tin-tuc/*", "/test", "/test/*"],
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
