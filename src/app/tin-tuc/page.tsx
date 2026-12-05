import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Search,
  ShieldCheck,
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

function buildPageHref(page: number, q: string): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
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
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const resolvedParams = await searchParams;
  const q = (resolvedParams?.q || "").trim();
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
    orderBy: { createdAt: "desc" },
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
  ].slice(0, 4);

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
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-6 sm:py-10 space-y-8 sm:space-y-10">
        <section className="relative isolate overflow-hidden rounded-[26px] border border-cyan-400/20 bg-[var(--surface)] shadow-[0_24px_70px_rgba(0,0,0,0.24)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-32 -z-10 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-36 left-1/3 -z-10 h-80 w-80 rounded-full bg-purple-500/10 blur-3xl"
          />
          <div className="grid gap-7 p-5 sm:p-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-8 lg:p-8">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-1.5 font-hud text-[10px] font-bold tracking-[0.12em] text-[var(--cyan)] sm:text-xs">
                <BookOpen className="h-3.5 w-3.5" />
                CẨM NANG LAPTOP · {totalPosts} BÀI VIẾT
              </div>
              <div className="space-y-3">
                <h1 className="max-w-2xl text-3xl font-black leading-[1.14] tracking-[-0.045em] text-[var(--text)] sm:text-4xl lg:leading-[1.18] lg:text-[3.35rem]">
                  Chọn laptop{" "}
                  <span className="hud-gradient-text block">đúng nhu cầu.</span>
                </h1>
                <p className="max-w-xl text-sm leading-6 text-[var(--muted)] sm:text-base sm:leading-7">
                  Kinh nghiệm kiểm tra máy, so sánh cấu hình và mẹo sử dụng thực tế
                  được chia sẻ bởi đội ngũ kỹ thuật viên {shell.setting.storeName}.
                </p>
              </div>

              <form
                action="/tin-tuc"
                method="GET"
                role="search"
                className="flex w-full max-w-xl items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/75 p-1.5 shadow-inner shadow-black/10 focus-within:border-[var(--cyan)]/70"
              >
                <Search className="ml-2 h-4 w-4 shrink-0 text-[var(--cyan)]" />
                <input
                  type="search"
                  name="q"
                  defaultValue={q}
                  aria-label="Tìm bài viết"
                  placeholder="Tìm bài viết, tên máy, chủ đề..."
                  className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--cyan)] px-3.5 py-2.5 font-hud text-xs font-extrabold text-slate-950 transition hover:brightness-110 sm:px-4"
                >
                  Tìm kiếm
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>

              {popularTopics.length > 0 && !q && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-[11px] font-medium text-[var(--muted)]">
                    Chủ đề:
                  </span>
                  {popularTopics.map((topic) => (
                    <Link
                      key={topic}
                      href={`/tin-tuc?q=${encodeURIComponent(topic)}`}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface-2)]/70 px-3 py-1 font-hud text-[10px] font-semibold text-[var(--muted)] transition hover:border-[var(--cyan)]/60 hover:text-[var(--cyan)]"
                    >
                      {topic}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="relative hidden min-h-[320px] lg:block">
              <div className="absolute inset-4 rotate-[-3deg] rounded-[26px] border border-cyan-300/10 bg-cyan-400/[0.03]" />
              <div className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--bg)]/75 p-5 shadow-[0_18px_50px_rgba(0,0,0,0.2)] backdrop-blur-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-hud text-[10px] font-bold tracking-[0.16em] text-[var(--cyan)]">
                      CẨM NANG CHỌN MUA
                    </p>
                    <h2 className="mt-1.5 max-w-[250px] text-lg font-extrabold leading-tight text-[var(--text)]">
                      Chọn đúng máy. Dùng bền lâu.
                    </h2>
                  </div>
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-[var(--cyan)]">
                    <BookOpen className="h-5 w-5" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Link
                    href="/tin-tuc?q=ki%E1%BB%83m%20tra"
                    className="group flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 px-3.5 py-2.5 transition-colors hover:border-[var(--cyan)]/50 hover:bg-[var(--surface-2)]"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-semibold text-[var(--text)]">
                      Cách kiểm tra laptop cũ
                    </span>
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-[var(--muted)] transition-colors group-hover:text-[var(--cyan)]" />
                  </Link>
                  <Link
                    href="/tin-tuc?q=c%E1%BA%A5u%20h%C3%ACnh"
                    className="group flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 px-3.5 py-2.5 transition-colors hover:border-[var(--cyan)]/50 hover:bg-[var(--surface-2)]"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-400/10 text-purple-300">
                      <Cpu className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-semibold text-[var(--text)]">
                      Hiểu cấu hình trước khi chọn
                    </span>
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-[var(--muted)] transition-colors group-hover:text-[var(--cyan)]" />
                  </Link>
                  <Link
                    href="/tin-tuc?q=pin"
                    className="group flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 px-3.5 py-2.5 transition-colors hover:border-[var(--cyan)]/50 hover:bg-[var(--surface-2)]"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400/10 text-[var(--amber)]">
                      <Wrench className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-semibold text-[var(--text)]">
                      Mẹo chăm sóc và tối ưu máy
                    </span>
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-[var(--muted)] transition-colors group-hover:text-[var(--cyan)]" />
                  </Link>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[var(--muted)]">
                    Kiến thức thực tế từ kỹ thuật viên
                  </span>
                  <span className="font-hud text-xs font-bold text-[var(--cyan)]">
                    {totalPosts.toLocaleString("vi-VN")} BÀI
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {posts.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
            <div>
              <p className="font-hud text-[10px] font-bold tracking-[0.16em] text-[var(--cyan)]">
                GÓC CHIA SẺ {q ? "· KẾT QUẢ TÌM KIẾM" : "· CẬP NHẬT MỚI"}
              </p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[var(--text)] sm:text-2xl">
                {q ? "Bài viết phù hợp" : "Khám phá bài viết"}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
              <span>
                Hiển thị{" "}
                <strong className="text-[var(--text)]">
                  {startIndex}–{endIndex}
                </strong>{" "}
                trên tổng{" "}
                <strong className="text-[var(--cyan)]">{totalPosts}</strong> bài
                viết
                {q ? (
                  <>
                    {" "}cho từ khóa{" "}
                    <strong className="text-[var(--amber)]">
                      &ldquo;{q}&rdquo;
                    </strong>
                  </>
                ) : null}
              </span>
              {q && (
                <Link
                  href="/tin-tuc"
                  className="font-hud text-[10px] font-bold text-[var(--cyan)] hover:underline"
                >
                  Xoá bộ lọc
                </Link>
              )}
            </div>
          </div>
        )}

        {posts.length === 0 ? (
          <div className="hud-frame rounded-3xl px-5 py-14 text-center sm:px-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--cyan)]">
              <BookOpen className="h-6 w-6" />
            </span>
            <p className="mt-4 text-base font-bold text-[var(--text)]">
              {q
                ? `Không tìm thấy bài viết nào khớp với "${q}".`
                : "Chưa có bài viết tin tức nào được xuất bản."}
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
              {q
                ? "Thử từ khóa ngắn hơn hoặc chọn một chủ đề khác để tiếp tục khám phá."
                : "Các bài hướng dẫn và chia sẻ kinh nghiệm sẽ xuất hiện tại đây."}
            </p>
            {q ? (
              <Link
                href="/tin-tuc"
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[var(--cyan)]/40 bg-cyan-500/10 px-4 py-2.5 font-hud text-xs font-bold text-[var(--cyan)] transition hover:bg-cyan-500/15"
              >
                Xoá tìm kiếm · Xem tất cả
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <p className="mt-3 text-xs text-[var(--muted)]">
                Admin có thể đăng bài cẩm nang SEO &amp; gắn sản phẩm trực tiếp trong mục Tin tức Admin.
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <BlogPostCard key={post.id} post={post} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Phân trang bài viết"
                className="flex flex-wrap items-center justify-center gap-1.5 pt-4"
              >
                {currentPage > 1 ? (
                  <Link
                    href={buildPageHref(currentPage - 1, q)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-hud text-xs font-bold text-[var(--text)] hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-colors"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Trước
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)]/40 bg-[var(--surface)]/40 px-3 py-1.5 font-hud text-xs font-bold text-[var(--muted)]/50 cursor-not-allowed">
                    <ChevronLeft className="h-3.5 w-3.5" /> Trước
                  </span>
                )}

                {visiblePages.map((item, idx) =>
                  item === "ellipsis" ? (
                    <span
                      key={`el-${idx}`}
                      className="px-2 py-1.5 text-xs text-[var(--muted)]"
                    >
                      ...
                    </span>
                  ) : (
                    <Link
                      key={item}
                      href={buildPageHref(item, q)}
                      aria-current={item === currentPage ? "page" : undefined}
                      className={`min-w-[34px] text-center rounded-lg border px-2.5 py-1.5 font-hud text-xs font-bold transition-colors ${
                        item === currentPage
                          ? "border-[var(--cyan)] bg-cyan-500/20 text-[var(--cyan)]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--cyan)]/60 hover:text-[var(--cyan)]"
                      }`}
                    >
                      {item}
                    </Link>
                  )
                )}

                {currentPage < totalPages ? (
                  <Link
                    href={buildPageHref(currentPage + 1, q)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-hud text-xs font-bold text-[var(--text)] hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-colors"
                  >
                    Sau <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)]/40 bg-[var(--surface)]/40 px-3 py-1.5 font-hud text-xs font-bold text-[var(--muted)]/50 cursor-not-allowed">
                    Sau <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </nav>
            )}
          </>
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
