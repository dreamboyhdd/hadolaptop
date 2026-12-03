import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/laptop", "/laptop/*"],
        disallow: ["/admin", "/admin/*", "/api/*", "/tai-khoan", "/tai-khoan/*"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
