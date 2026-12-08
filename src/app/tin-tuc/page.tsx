import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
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
import { BlogPostCard } from "@/components/BlogPostCard";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

export const metadata: Metadata = {
  title: "Tin tức & Cẩm nang chọn Laptop",
  description:
    "Kinh nghiệm chọn mua laptop, đánh giá chi tiết, hướng dẫn tối ưu pin và hiệu năng từ đội ngũ kỹ thuật Laptop Tân Bình.",
  alternates: {
    canonical: "/tin-tuc",
  },
};

function buildPageHref(page: number, q: string, sort: string): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (sort && sort !== "newest") params.set("sort", sort);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/tin-tuc?${qs}` : "/tin-tuc";
}

function getVisiblePages(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export default async function BlogListPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; sort?: string }>;
}) {
  const resolvedParams = await searchParams;
  const q = (resolvedParams?.q || "").trim();
  const sort = resolvedParams?.sort === "views" ? "views" : "newest";
  const requestedPage = Math.max(1, Number.parseInt(resolvedParams?.page || "1", 10) || 1);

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

  const [shell, totalPosts] = await Promise.all([
    getStoreShellData(),
    prisma.blogPost.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalPosts / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const posts = await prisma.blogPost.findMany({
    where,
    orderBy: sort === "views" ? { views: "desc" } : { createdAt: "desc" },
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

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

  const startIndex = totalPosts === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(totalPosts, currentPage * PAGE_SIZE);
  const visiblePages = getVisiblePages(currentPage, totalPages);

  const logoSlot = shell.slotMap.get("store_logo");
  const siteUrl = getSiteUrl();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Trang chủ", path: "/" },
    { name: "Tin tức & Cẩm nang", path: "/tin-tuc" },
  ]);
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
        position: startIndex + idx,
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
        {/* Compact Dark-Editorial Hero Header */}
        <section className="relative isolate overflow-hidden rounded-2xl sm:rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_16px_44px_rgba(0,0,0,0.28)]">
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
                className="flex w-full max-w-xl items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/80 p-1.5 focus-within:border-cyan-400/70"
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
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--amber)] px-3.5 py-2 font-hud text-xs font-extrabold uppercase text-slate-950 transition hover:brightness-110"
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
                className="group flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3.5 py-2.5 transition-colors hover:border-cyan-400/60"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-400">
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
                className="group flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3.5 py-2.5 transition-colors hover:border-cyan-400/60"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-500/12 text-purple-300">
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
                className="group flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3.5 py-2.5 transition-colors hover:border-cyan-400/60"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-[var(--amber)]">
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
              className={`shrink-0 rounded-full border px-3 py-1 font-hud text-xs font-bold transition-colors ${
                !q
                  ? "border-cyan-400 bg-cyan-500/15 text-[var(--cyan)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]"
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
                  className={`shrink-0 rounded-full border px-3 py-1 font-hud text-xs font-semibold transition-colors ${
                    active
                      ? "border-[var(--amber)] bg-amber-500/15 text-[var(--amber)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-cyan-400/50 hover:text-[var(--text)]"
                  }`}
                >
                  {topic}
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
            <span className="text-xs text-[var(--muted)]">
              <strong className="text-[var(--text)]">
                {startIndex}–{endIndex}
              </strong>{" "}
              / {totalPosts} bài
            </span>

            <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs">
              <Link
                href={buildPageHref(1, q, "newest")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-hud font-bold transition-colors ${
                  sort === "newest"
                    ? "bg-cyan-500/20 text-[var(--cyan)]"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                <Sparkles className="h-3 w-3" /> Mới nhất
              </Link>
              <Link
                href={buildPageHref(1, q, "views")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-hud font-bold transition-colors ${
                  sort === "views"
                    ? "bg-amber-500/20 text-[var(--amber)]"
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
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {posts.map((post) => (
                <BlogPostCard key={post.id} post={post} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Phân trang bài viết"
                className="flex flex-wrap items-center justify-center gap-1.5 pt-2"
              >
                {currentPage > 1 ? (
                  <Link
                    href={buildPageHref(currentPage - 1, q, sort)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-hud text-xs font-bold text-[var(--text)] hover:border-cyan-400/70 hover:text-[var(--cyan)] transition-colors"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Trước
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-hud text-xs font-bold text-[var(--muted)] opacity-45 cursor-not-allowed">
                    <ChevronLeft className="h-3.5 w-3.5" /> Trước
                  </span>
                )}

                {visiblePages.map((item, idx) =>
                  item === "ellipsis" ? (
                    <span
                      key={`el-${idx}`}
                      className="px-2 py-2 text-xs text-[var(--muted)]"
                    >
                      ...
                    </span>
                  ) : (
                    <Link
                      key={item}
                      href={buildPageHref(item, q, sort)}
                      aria-current={item === currentPage ? "page" : undefined}
                      className={`min-w-[36px] text-center rounded-xl border px-2.5 py-2 font-hud text-xs font-bold transition-colors ${
                        item === currentPage
                          ? "border-cyan-400 bg-cyan-500/20 text-[var(--cyan)]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-cyan-400/60 hover:text-[var(--cyan)]"
                      }`}
                    >
                      {item}
                    </Link>
                  )
                )}

                {currentPage < totalPages ? (
                  <Link
                    href={buildPageHref(currentPage + 1, q, sort)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-hud text-xs font-bold text-[var(--text)] hover:border-cyan-400/70 hover:text-[var(--cyan)] transition-colors"
                  >
                    Sau <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-hud text-xs font-bold text-[var(--muted)] opacity-45 cursor-not-allowed">
                    Sau <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </nav>
            )}
          </div>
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
