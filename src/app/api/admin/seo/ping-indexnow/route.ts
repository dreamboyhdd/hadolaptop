import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { pingIndexNow } from "@/lib/indexnow";
import { getAllSeoLandingPagesFromDb } from "@/lib/seo-landing-pages";

export async function POST() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [setting, laptops, posts, seoLandingPages] = await Promise.all([
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { siteUrl: true },
    }),
    prisma.laptopPost.findMany({
      where: { status: { not: "HIDDEN" } },
      select: { slug: true },
    }),
    prisma.blogPost.findMany({
      where: { published: true },
      select: { slug: true },
    }),
    getAllSeoLandingPagesFromDb(),
  ]);

  const paths = [
    "/",
    "/laptop",
    "/thu-cu-doi-moi",
    "/dat-lich",
    "/tra-cuu-don-hang",
    "/quy-trinh-test",
    "/tin-tuc",
    ...seoLandingPages.map((p) => `/mua-laptop/${p.slug}`),
    ...laptops.map((l) => `/laptop/${l.slug}`),
    ...posts.map((p) => `/tin-tuc/${p.slug}`),
  ];

  const result = await pingIndexNow(paths, setting?.siteUrl);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error || "Ping IndexNow thất bại", result },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, result });
}
