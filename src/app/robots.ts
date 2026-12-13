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
        allow: ["/", "/laptop", "/laptop/*", "/tin-tuc", "/tin-tuc/*"],
        disallow: ["/admin", "/admin/*", "/api/*", "/tai-khoan", "/tai-khoan/*"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
