import React, { cache } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Eye, Tag } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreShellData } from "@/lib/store-data";
import {
  extractClientIpFromHeaders,
  shouldIgnoreIpTracking,
} from "@/lib/visit-analytics";
import { formatDateTimeVi, parseJsonSafe } from "@/lib/format";
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  extractFaqsFromHtml,
  resolveOgImageUrl,
  toAbsoluteUrl,
} from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { getAllSeoLandingPagesFromDb } from "@/lib/seo-landing-pages";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SmartMedia } from "@/components/SmartMedia";
import { LaptopCard } from "@/components/LaptopCard";
import { BlogArticleContent } from "@/components/BlogArticleContent";
import { BlogReadingProgress } from "@/components/BlogReadingProgress";
import { SocialShareBar } from "@/components/SocialShareBar";
import { JsonLd } from "@/components/JsonLd";

export const dynamic = "force-dynamic";

const getBlogPostBySlug = cache(async (slug: string) => {
  return prisma.blogPost.findUnique({ where: { slug } });
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [post, { setting, slotMap }] = await Promise.all([
    getBlogPostBySlug(slug),
    getStoreShellData(),
  ]);
  if (!post || !post.published) return { title: "Không tìm thấy bài viết" };
  const title = post.metaTitle?.trim() || post.title;
  const description = post.metaDescription?.trim() || post.excerpt?.trim() || post.title;
  const canonicalPath = `/tin-tuc/${post.slug}`;
  const activeSiteUrl = await resolvePublicSiteUrl(setting.siteUrl);
  const ogImage = resolveOgImageUrl(
    post.coverImageUrl,
    slotMap.get("seo_og_default")?.imageUrl || DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
    activeSiteUrl
  );

  return {
    title,
    description,
    alternates: {
      canonical: toAbsoluteUrl(canonicalPath, activeSiteUrl),
    },
    openGraph: {
      title,
      description,
      type: "article",
      locale: "vi_VN",
      siteName: setting.storeName,
      url: toAbsoluteUrl(canonicalPath, activeSiteUrl),
      publishedTime: post.createdAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      images: ogImage
        ? [
            {
              url: ogImage,
              width: 1200,
              height: 630,
              alt: title,
              type:
                ogImage.includes("/api/og-image") || /\.jpe?g$/i.test(ogImage)
                  ? "image/jpeg"
                  : "image/png",
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [shell, post, seoLandingPages] = await Promise.all([
    getStoreShellData(),
    getBlogPostBySlug(slug),
    getAllSeoLandingPagesFromDb(),
  ]);

  if (!post || !post.published) notFound();

  const clientIp = extractClientIpFromHeaders(await headers());
  if (!(await shouldIgnoreIpTracking(clientIp))) {
    prisma.blogPost
      .update({ where: { id: post.id }, data: { views: { increment: 1 } } })
      .catch(() => undefined);
  }

  const relatedIds = parseJsonSafe<string[]>(post.relatedLaptopIds, []);
  const relatedLaptops =
    relatedIds.length > 0
      ? await prisma.laptopPost.findMany({
          where: { id: { in: relatedIds }, status: { not: "HIDDEN" } },
          include: { category: true },
        })
      : [];

  const logoSlot = shell.slotMap.get("store_logo");
  const tags = post.tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const blogJsonLd = buildBlogPostingJsonLd({
    title: post.title,
    slug: post.slug,
    description: post.metaDescription || post.excerpt || post.title,
    coverImageUrl: post.coverImageUrl,
    tags,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    storeName: shell.setting.storeName,
    siteUrl: shell.setting.siteUrl,
    logoUrl: logoSlot?.imageUrl,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Tin tức & Cẩm nang", path: "/tin-tuc" },
      { name: post.title, path: `/tin-tuc/${post.slug}` },
    ],
    shell.setting.siteUrl
  );
  const blogFaqs = extractFaqsFromHtml(post.content);
  const blogFaqJsonLd = buildFaqJsonLd(blogFaqs);

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <BlogReadingProgress />
      <JsonLd data={blogJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {blogFaqJsonLd && <JsonLd data={blogFaqJsonLd} />}
      <SiteHeader
        setting={shell.setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />
      <main className="flex-1 mx-auto max-w-5xl w-full px-3 sm:px-6 py-5 sm:py-9 space-y-6 sm:space-y-8">
        <div>
          <Link
            href="/tin-tuc"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cyan)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Quay lại Tin tức & Cẩm nang
          </Link>
        </div>

        <article className="hud-frame hud-chamfer p-5 sm:p-8 space-y-5">
          <div className="space-y-3 border-b border-[var(--border)] pb-5">
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight text-[var(--text)]">
              {post.title}
            </h1>
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--muted)]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[var(--cyan)]" />
                  {formatDateTimeVi(post.createdAt)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 text-[var(--amber)]" />
                  {post.views + 1} lượt đọc
                </span>
                {tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-[var(--teal)]" />
                    {tags.map((t) => (
                      <span
                        key={t}
                        className="liquid-glass-pill rounded-md px-2 py-0.5 text-[11px]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <SocialShareBar
                compact
                title={post.title}
                description={post.excerpt || undefined}
                path={`/tin-tuc/${post.slug}`}
              />
            </div>
          </div>

          {post.coverImageUrl && (
            <div className="overflow-hidden rounded-xl border border-[var(--border)] aspect-video max-h-[440px]">
              <SmartMedia
                src={post.coverImageUrl}
                alt={post.title}
                className="h-full w-full"
              />
            </div>
          )}

          {post.excerpt && (
            <p className="cyber-hologram-card rounded-xl border-l-2 border-l-[var(--amber)] p-4 text-sm font-medium text-[var(--text)] leading-relaxed">
              {post.excerpt}
            </p>
          )}

          <BlogArticleContent content={post.content} />

          <div className="flex justify-end pt-2">
            <SocialShareBar
              compact
              title={post.title}
              description={post.excerpt || undefined}
              path={`/tin-tuc/${post.slug}`}
            />
          </div>

          {/* Internal SEO Silo Links */}
          <div className="mt-6 pt-5 border-t border-[var(--border)] space-y-2.5">
            <div className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Chuyên mục gợi ý &amp; Dịch vụ tại {shell.setting.storeName}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {seoLandingPages.slice(0, 5).map((lp) => (
                <Link
                  key={lp.slug}
                  href={`/mua-laptop/${lp.slug}`}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-hud text-[11px] font-semibold text-[var(--text)] hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-colors"
                >
                  {lp.label}
                </Link>
              ))}
              <Link
                href="/quy-trinh-test"
                className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 font-hud text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
              >
                Quy trình test 15 bước
              </Link>
              <Link
                href="/thu-cu-doi-moi"
                className="rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 font-hud text-[11px] font-semibold text-[var(--amber)] hover:bg-amber-500/20 transition-colors"
              >
                Thu cũ đổi mới
              </Link>
            </div>
          </div>
        </article>

        {relatedLaptops.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-hud text-lg font-bold text-[var(--amber)]">
              LAPTOP ĐƯỢC NHẮC ĐẾN TRONG BÀI VIẾT
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
              {relatedLaptops.map((l) => (
                <LaptopCard key={l.id} laptop={l} />
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter
        setting={shell.setting}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />
    </div>
  );
}
