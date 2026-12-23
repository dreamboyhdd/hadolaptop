import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Cpu,
  Flame,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BlogFeedClient } from "@/components/BlogFeedClient";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, getSiteUrl, resolveOgImageUrl, toAbsoluteUrl } from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

export async function generateMetadata(): Promise<Metadata> {
  const { setting, slotMap } = await getStoreShellData();
  const activeSiteUrl = await resolvePublicSiteUrl(setting.siteUrl);
  const ogImage = resolveOgImageUrl(
    slotMap.get("seo_og_default")?.imageUrl,
    DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
    activeSiteUrl
  );
  const title = "Tin tức & Cẩm nang chọn Laptop";
  const description = `Kinh nghiệm chọn mua laptop, đánh giá chi tiết, hướng dẫn tối ưu pin và hiệu năng từ đội ngũ kỹ thuật ${setting.storeName}.`;
  return {
    title,
    description,
    alternates: {
      canonical: toAbsoluteUrl("/tin-tuc", activeSiteUrl),
    },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "vi_VN",
      siteName: setting.storeName,
      url: toAbsoluteUrl("/tin-tuc", activeSiteUrl),
      images: ogImage ? [{ url: ogImage, width: 1200, height: 630, alt: title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

function buildPageHref(_page: number, q: string, sort: string): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (sort && sort !== "newest") params.set("sort", sort);
  const qs = params.toString();
  return qs ? `/tin-tuc?${qs}` : "/tin-tuc";
}

export default async function BlogListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string }>;
}) {
  const resolvedParams = await searchParams;
  const q = (resolvedParams?.q || "").trim();
  const sort = resolvedParams?.sort === "views" ? "views" : "newest";

  const where = {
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

  const [shell, totalPosts, posts] = await Promise.all([
    getStoreShellData(),
    prisma.blogPost.count({ where }),
    prisma.blogPost.findMany({
      where,
      orderBy: sort === "views" ? { views: "desc" } : { createdAt: "desc" },
      take: PAGE_SIZE,
    }),
  ]);

  const popularTopics = [
    ...new Set(
      posts.flatMap((post) =>
        post.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean)
      )
    ),
  ].slice(0, 6);

  const logoSlot = shell.slotMap.get("store_logo");
  const siteUrl = getSiteUrl(shell.setting.siteUrl);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Tin tức & Cẩm nang", path: "/tin-tuc" },
    ],
    shell.setting.siteUrl
  );
  const blogCollectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Tin tức & Cẩm nang chọn Laptop",
    description:
      "Kinh nghiệm chọn mua laptop, đánh giá chi tiết, hướng dẫn tối ưu pin và hiệu năng.",
    url: `${siteUrl}/tin-tuc`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: totalPosts,
      itemListElement: posts.map((post, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `${siteUrl}/tin-tuc/${post.slug}`,
        name: post.title,
      })),
    },
  };

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={blogCollectionJsonLd} />
      <SiteHeader
        setting={shell.setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />

      <main className="flex-1 mx-auto max-w-7xl w-full px-3 sm:px-6 py-5 sm:py-8 space-y-6 sm:space-y-8">
        {/* Compact Liquid Glass Editorial Hero Header */}
        <section className="hud-frame hud-chamfer relative isolate overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 left-1/3 -z-10 h-64 w-64 rounded-full bg-amber-400/8 blur-3xl"
          />

          <div className="grid gap-5 p-4 sm:p-7 lg:grid-cols-12 lg:items-center lg:gap-8">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-1 font-hud text-[10px] sm:text-xs font-bold tracking-wider text-[var(--cyan)]">
                <BookOpen className="h-3.5 w-3.5" />
                BLOG &amp; CẨM NANG CHỌN LAPTOP · {totalPosts} BÀI VIẾT
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-tight tracking-tight text-[var(--text)]">
                  Đánh giá thực tế &amp;{" "}
                  <span className="hud-gradient-text">Kinh nghiệm chọn máy</span>
                </h1>
                <p className="max-w-2xl text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                  Review chuyên sâu từng dòng laptop, hướng dẫn kiểm tra máy và mẹo sử dụng bền bỉ từ kỹ thuật viên{" "}
                  <strong className="text-[var(--text)]">{shell.setting.storeName}</strong>.
                </p>
              </div>

              <form
                action="/tin-tuc"
                method="GET"
                role="search"
                className="flex w-full max-w-xl items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--input-bg)] backdrop-blur-md p-1.5 focus-within:border-[var(--cyan)] shadow-[inset_0_1px_0_var(--glass-specular)]"
              >
                {sort !== "newest" && <input type="hidden" name="sort" value={sort} />}
                <Search className="ml-2 h-4 w-4 shrink-0 text-[var(--cyan)]" />
                <input
                  type="search"
                  name="q"
                  defaultValue={q}
                  aria-label="Tìm bài viết"
                  placeholder="Tìm tên laptop, CPU, kinh nghiệm test máy..."
                  className="min-w-0 flex-1 bg-transparent px-1 py-1.5 text-xs sm:text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="hud-btn-gold inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 font-hud text-xs font-extrabold uppercase"
                >
                  Tìm
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>

            {/* Quick Guides Strip (2x2 on Mobile/Tablet, clean stack on Desktop) */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2">
              <Link
                href="/tin-tuc?q=ki%E1%BB%83m%20tra"
                className="liquid-glass-pill group flex items-center gap-3 rounded-xl px-3.5 py-2.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-[var(--teal)]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-[var(--text)] group-hover:text-[var(--cyan)]">
                    Checklist kiểm tra máy cũ
                  </div>
                  <div className="truncate text-[10.5px] text-[var(--muted)]">
                    15 bước test chuẩn kỹ thuật
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)] group-hover:text-[var(--cyan)]" />
              </Link>

              <Link
                href="/tin-tuc?q=h%E1%BB%87u%20n%C4%83ng"
                className="liquid-glass-pill group flex items-center gap-3 rounded-xl px-3.5 py-2.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-500/15 text-purple-400">
                  <Cpu className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-[var(--text)] group-hover:text-[var(--cyan)]">
                    Đánh giá hiệu năng &amp; GPU
                  </div>
                  <div className="truncate text-[10.5px] text-[var(--muted)]">
                    So sánh thực chiến theo tác vụ
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)] group-hover:text-[var(--cyan)]" />
              </Link>

              <Link
                href="/tin-tuc?q=n%C3%A2ng%20c%E1%BA%A5p"
                className="liquid-glass-pill group flex items-center gap-3 rounded-xl px-3.5 py-2.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-[var(--amber)]">
                  <Wrench className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-[var(--text)] group-hover:text-[var(--cyan)]">
                    Mẹo tối ưu pin &amp; nâng cấp
                  </div>
                  <div className="truncate text-[10.5px] text-[var(--muted)]">
                    Gợi ý nâng RAM / SSD tiết kiệm
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)] group-hover:text-[var(--cyan)]" />
              </Link>
            </div>
          </div>
        </section>

        {/* Scrollable Topics + Sort Control Bar (Clean 1-line Mobile Strip) */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b hairline-border pb-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <Link
              href={buildPageHref(1, "", sort)}
              className={`shrink-0 rounded-full px-3 py-1 font-hud text-xs font-bold ${
                !q
                  ? "liquid-glass-pill-active"
                  : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              Tất cả
            </Link>
            {popularTopics.map((topic) => {
              const active = q.toLowerCase() === topic.toLowerCase();
              return (
                <Link
                  key={topic}
                  href={buildPageHref(1, active ? "" : topic, sort)}
                  className={`shrink-0 rounded-full px-3 py-1 font-hud text-xs font-semibold ${
                    active
                      ? "liquid-glass-pill-gold font-bold"
                      : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {topic}
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            <span className="text-xs text-[var(--muted)]">
              Tổng <strong className="text-[var(--text)]">{totalPosts}</strong> bài viết
            </span>

            <div className="liquid-glass inline-flex items-center rounded-xl p-0.5 text-xs">
              <Link
                href={buildPageHref(1, q, "newest")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-hud font-bold transition-colors ${
                  sort === "newest"
                    ? "liquid-glass-pill-active"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                <Sparkles className="h-3 w-3" /> Mới nhất
              </Link>
              <Link
                href={buildPageHref(1, q, "views")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-hud font-bold transition-colors ${
                  sort === "views"
                    ? "liquid-glass-pill-gold"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                <Flame className="h-3 w-3" /> Đọc nhiều
              </Link>
            </div>
          </div>
        </div>

        {/* Articles Feed */}
        {posts.length === 0 ? (
          <div className="hud-frame rounded-2xl px-5 py-14 text-center sm:px-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--cyan)]">
              <BookOpen className="h-6 w-6" />
            </span>
            <p className="mt-4 text-base font-bold text-[var(--text)]">
              {q
                ? `Không tìm thấy bài viết nào khớp với "${q}".`
                : "Chưa có bài viết tin tức nào được xuất bản."}
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs sm:text-sm leading-6 text-[var(--muted)]">
              {q
                ? "Thử từ khóa ngắn hơn hoặc chọn một chủ đề khác để tiếp tục khám phá."
                : "Các bài hướng dẫn và chia sẻ kinh nghiệm sẽ xuất hiện tại đây."}
            </p>
            {q && (
              <Link
                href="/tin-tuc"
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-cyan-400/45 bg-cyan-500/12 px-4 py-2 font-hud text-xs font-bold text-[var(--cyan)] transition hover:bg-cyan-500/20"
              >
                Xoá tìm kiếm · Xem tất cả
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        ) : (
          <BlogFeedClient
            initialPosts={posts}
            totalPosts={totalPosts}
            q={q}
            sort={sort}
            pageSize={PAGE_SIZE}
          />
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
