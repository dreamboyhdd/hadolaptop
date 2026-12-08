import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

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
