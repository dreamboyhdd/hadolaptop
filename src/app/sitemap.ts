import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { getAllSeoLandingPagesFromDb } from "@/lib/seo-landing-pages";
import { getActiveBrandsFromDb } from "@/lib/brand-seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [setting, laptops, categories, blogPosts, seoLandingPages, activeBrands] = await Promise.all([
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { siteUrl: true },
    }),
    prisma.laptopPost.findMany({
      where: { status: { not: "HIDDEN" } },
      select: { slug: true, updatedAt: true },
    }),
    prisma.category.findMany({
      select: {
        slug: true,
        _count: {
          select: {
            laptops: { where: { status: { not: "HIDDEN" } } },
          },
        },
      },
    }),
    prisma.blogPost.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true },
    }),
    getAllSeoLandingPagesFromDb(),
    getActiveBrandsFromDb(),
  ]);
  const siteUrl = await resolvePublicSiteUrl(setting?.siteUrl);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/laptop`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/thu-cu-doi-moi`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/dat-lich`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/tra-cuu-don-hang`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${siteUrl}/tin-tuc`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/quy-trinh-test`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/so-sanh`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/tu-van-cau-hinh`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/bang-gia-nang-cap`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/chinh-sach-bao-hanh`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${siteUrl}/tra-cuu-bao-hanh`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/tra-gop`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/test`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/test/ban-phim`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/test/man-hinh`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/test/camera`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/test/micro`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/test/loa`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/test/pin`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/test/hieu-nang`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/test/ket-noi`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories
    .filter((cat) => cat._count.laptops > 0)
    .map((cat) => ({
      url: `${siteUrl}/laptop?category=${cat.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  const laptopRoutes: MetadataRoute.Sitemap = laptops.map((l) => ({
    url: `${siteUrl}/laptop/${l.slug}`,
    lastModified: l.updatedAt,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  const blogRoutes: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: `${siteUrl}/tin-tuc/${post.slug}`,
    lastModified: post.updatedAt,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const nicheLandingRoutes: MetadataRoute.Sitemap = seoLandingPages.map(
    (page) => ({
      url: `${siteUrl}/mua-laptop/${page.slug}`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.85,
    })
  );

  const brandRoutes: MetadataRoute.Sitemap = activeBrands.map((b) => ({
    url: `${siteUrl}/thuong-hieu/${b.slug}`,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: 0.85,
  }));

  return [
    ...staticRoutes,
    ...brandRoutes,
    ...nicheLandingRoutes,
    ...categoryRoutes,
    ...laptopRoutes,
    ...blogRoutes,
  ];
}
