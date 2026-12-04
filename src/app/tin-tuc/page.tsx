import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Eye } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreShellData } from "@/lib/store-data";
import { formatDateTimeVi } from "@/lib/format";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SmartMedia } from "@/components/SmartMedia";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tin tức & Cẩm nang chọn Laptop",
  description:
    "Kinh nghiệm chọn mua laptop, đánh giá chi tiết, hướng dẫn tối ưu pin và hiệu năng từ đội ngũ kỹ thuật Laptop Tân Bình.",
  alternates: {
    canonical: "/tin-tuc",
  },
};

export default async function BlogListPage() {
  const [shell, posts] = await Promise.all([
    getStoreShellData(),
    prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);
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
      numberOfItems: posts.length,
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
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-8 sm:py-10 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/45 bg-cyan-500/12 px-3 py-1 font-hud text-xs font-bold text-[var(--cyan)]">
            <BookOpen className="h-3.5 w-3.5" />
            CẨM NANG & REVIEW THỰC TẾ
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
            Tin Tức & Kinh Nghiệm Chọn Laptop
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)]">
            Kiến thức kiểm tra máy, so sánh cấu hình và mẹo sử dụng laptop bền bỉ
            từ kỹ thuật viên {shell.setting.storeName}.
          </p>
        </div>

        {posts.length === 0 ? (
          <div className="hud-frame hud-chamfer p-12 text-center space-y-3">
            <BookOpen className="mx-auto h-10 w-10 text-[var(--muted)]" />
            <p className="text-sm font-bold text-[var(--text)]">
              Chưa có bài viết tin tức nào được xuất bản.
            </p>
            <p className="text-xs text-[var(--muted)]">
              Admin có thể đăng bài cẩm nang SEO & gắn sản phẩm trực tiếp trong mục Tin tức Admin.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/tin-tuc/${post.slug}`}
                className="group hud-card hud-chamfer-sm flex flex-col overflow-hidden border border-[var(--border)] bg-[var(--surface)] hover:border-cyan-400/70 transition-all"
              >
                <div className="aspect-video w-full overflow-hidden bg-black/30">
                  <SmartMedia
                    src={post.coverImageUrl}
                    alt={post.title}
                    placeholderColor="#102a43"
                    placeholderLabel="Cẩm nang Laptop"
                    className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <div>
                    <div className="flex items-center gap-3 text-[11px] text-[var(--muted)] mb-1.5">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-[var(--cyan)]" />
                        {formatDateTimeVi(post.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3 w-3 text-[var(--amber)]" />
                        {post.views}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-[var(--text)] line-clamp-2 group-hover:text-[var(--cyan)] transition-colors">
                      {post.title}
                    </h2>
                    <p className="mt-1.5 text-xs text-[var(--muted)] line-clamp-3 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-hud text-xs font-bold text-[var(--amber)]">
                    Đọc chi tiết <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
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
