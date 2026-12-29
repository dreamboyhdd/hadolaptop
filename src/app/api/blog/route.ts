import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeStringsDeep, slugifyVi, truncateSafe } from "@/lib/format";
import { stripHtmlAndBase64ToText } from "@/lib/html-content";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";
import { enqueueJob } from "@/lib/job-queue";
import { invalidateBlogsCache } from "@/lib/store-data";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";

const blogSchema = z.object({
  title: z.string().trim().min(5, "Tiêu đề bài viết tối thiểu 5 ký tự").max(200),
  slug: z.string().trim().max(150).optional().default(""),
  excerpt: z.string().trim().max(400).optional().default(""),
  content: z.string().trim().min(20, "Nội dung tối thiểu 20 ký tự"),
  coverImageUrl: z.string().trim().nullable().optional(),
  tags: z.string().trim().max(200).optional().default(""),
  relatedLaptopIds: z.array(z.string()).optional().default([]),
  metaTitle: z.string().trim().max(100).nullable().optional(),
  metaDescription: z.string().trim().max(220).nullable().optional(),
  published: z.boolean().optional().default(true),
});

async function generateUniqueBlogSlug(rawSlug: string, fallbackTitle: string) {
  const base = slugifyVi(rawSlug || fallbackTitle) || `bai-viet-${Date.now()}`;
  let candidate = base;
  let counter = 2;
  while (await prisma.blogPost.findUnique({ where: { slug: candidate } })) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const includeDrafts = searchParams.get("includeDrafts") === "1";
  let showAll = false;
  if (includeDrafts) {
    const session = await getAdminSession();
    showAll = Boolean(session);
  }

  const q = (searchParams.get("q") || "").trim();
  const sort = searchParams.get("sort") === "views" ? "views" : "newest";
  const skipParam = searchParams.get("skip");
  const takeParam = searchParams.get("take");

  const where = showAll
    ? undefined
    : {
        published: true,
        ...(q
          ? {
              OR: [
                { title: { contains: q } },
                { excerpt: { contains: q } },
                { tags: { contains: q } },
              ],
            }
          : {}),
      };

  const skip = skipParam ? Math.max(0, Number.parseInt(skipParam, 10) || 0) : 0;
  const take = takeParam
    ? Math.min(50, Math.max(1, Number.parseInt(takeParam, 10) || 12))
    : showAll
      ? undefined
      : 100;

  const posts = await prisma.blogPost.findMany({
    where,
    orderBy: sort === "views" ? { views: "desc" } : { createdAt: "desc" },
    ...(skip > 0 ? { skip } : {}),
    ...(take !== undefined ? { take } : {}),
  });
  return NextResponse.json({ posts });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = blogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu bài viết chưa hợp lệ" },
      { status: 400 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);
  const [slug, setting] = await Promise.all([
    generateUniqueBlogSlug(data.slug, data.title),
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { storeName: true },
    }),
  ]);
  const storeName = setting?.storeName || DEFAULT_BRAND.storeName;

  const post = await prisma.blogPost.create({
    data: {
      title: data.title,
      slug,
      excerpt: data.excerpt || truncateSafe(stripHtmlAndBase64ToText(data.content), 180),
      content: data.content,
      coverImageUrl:
        data.coverImageUrl?.trim() || DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
      tags: data.tags,
      relatedLaptopIds: JSON.stringify(data.relatedLaptopIds),
      metaTitle: data.metaTitle || `${data.title} | ${storeName}`,
      metaDescription: data.metaDescription || truncateSafe(data.excerpt || data.content, 155),
      published: data.published,
    },
  });

  invalidateBlogsCache();

  if (post.published) {
    prisma.siteSetting
      .findUnique({ where: { id: "default" }, select: { siteUrl: true } })
      .then((s) =>
        enqueueJob("seo.ping_indexnow", {
          paths: [`/tin-tuc/${post.slug}`, "/tin-tuc"],
          siteUrl: s?.siteUrl,
        })
      )
      .catch(() => undefined);
  }

  return NextResponse.json({ post }, { status: 201 });
}
