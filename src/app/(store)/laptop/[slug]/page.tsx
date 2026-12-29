import React, { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, Calendar, ChevronRight, Scale, AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  getCachedStorefrontLaptops,
  getStoreShellData,
} from "@/lib/store-data";
import {
  LaptopActionBox,
  LaptopDetailMedia,
  LaptopFaqAccordion,
} from "@/components/LaptopDetailClient";
import { LaptopReviewsSection } from "@/components/LaptopReviewsSection";
import { BlogArticleContent } from "@/components/BlogArticleContent";
import { StockAlertButton } from "@/components/StockAlertButton";
import { SocialShareBar } from "@/components/SocialShareBar";
import { LaptopCard } from "@/components/LaptopCard";
import { formatDateTimeVi, formatVnd, parseJsonSafe, slugifyVi } from "@/lib/format";
import { JsonLd } from "@/components/JsonLd";
import {
  CyberReveal,
  CyberStaggerGrid,
  CyberStaggerItem,
} from "@/components/CyberMotion";
import {
  buildBreadcrumbJsonLd,
  buildCtrLaptopMeta,
  buildFaqJsonLd,
  buildProductJsonLd,
  inferOgImageMimeType,
  resolveOgImageUrl,
  toAbsoluteUrl,
} from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import {
  ensureAutoFlashSaleSynced,
  normalizeLaptopDisplayPricing,
} from "@/lib/auto-flash-sale";

export const dynamic = "force-dynamic";

const getLaptopBySlug = cache(async (slug: string) => {
  await ensureAutoFlashSaleSynced();
  return prisma.laptopPost.findUnique({
    where: { slug },
    include: { category: true },
  });
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [laptop, { setting, slotMap }] = await Promise.all([
    getLaptopBySlug(slug),
    getStoreShellData(),
  ]);
  if (!laptop) {
    return { title: "Không tìm thấy laptop" };
  }
  const ctrFallback = buildCtrLaptopMeta(laptop, setting);
  const title = laptop.metaTitle?.trim() || ctrFallback.title;
  const shareTitle = laptop.title?.trim() || title;
  const description = laptop.metaDescription?.trim() || ctrFallback.description;
  const canonicalPath = `/laptop/${laptop.slug}`;
  const activeSiteUrl = await resolvePublicSiteUrl(setting.siteUrl);
  const ogImage = resolveOgImageUrl(
    laptop.coverImageUrl,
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
      type: "article",
      locale: "vi_VN",
      url: toAbsoluteUrl(canonicalPath, activeSiteUrl),
      siteName: setting.storeName,
      title: shareTitle,
      description,
      images: ogImage
        ? [
            {
              url: ogImage,
              width: 1200,
              height: 630,
              alt: laptop.title,
              type: inferOgImageMimeType(ogImage),
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function LaptopDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ setting }, laptop, cachedAllLaptops] = await Promise.all([
    getStoreShellData(),
    getLaptopBySlug(slug),
    getCachedStorefrontLaptops(),
  ]);

  if (!laptop || laptop.status === "HIDDEN") {
    notFound();
  }

  const [reviews, relatedBlogs] = await Promise.all([
    prisma.laptopReview.findMany({
      where: { laptopId: laptop.id, isApproved: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.blogPost.findMany({
      where: {
        published: true,
        OR: [
          { relatedLaptopIds: { contains: laptop.id } },
          { title: { contains: laptop.brand } },
          { tags: { contains: laptop.brand } },
        ],
      },
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        coverImageUrl: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);

  const nowMs = Date.now();
  const normalizedAll = cachedAllLaptops.map((item) =>
    normalizeLaptopDisplayPricing(item, nowMs)
  );

  // Compute related & alternative laptops from cached catalog (saves 2 DB queries per visit)
  const relatedLaptops = normalizedAll
    .filter((item) => item.id !== laptop.id && item.category.slug === laptop.category.slug)
    .slice(0, 4);

  const minAltPrice = Math.max(0, Math.floor(laptop.price * 0.75));
  const maxAltPrice = Math.ceil(laptop.price * 1.25);
  const availableAlternatives =
    laptop.status === "SOLD"
      ? normalizedAll
          .filter(
            (item) =>
              item.status === "AVAILABLE" &&
              item.id !== laptop.id &&
              (item.category.slug === laptop.category.slug ||
                (item.price >= minAltPrice && item.price <= maxAltPrice))
          )
          .slice(0, 4)
      : [];

  const galleryImages = parseJsonSafe<string[]>(laptop.galleryImages, []);
  const faqs = parseJsonSafe<Array<{ question: string; answer: string }>>(laptop.faqs, []);
  const upgradeOptions = parseJsonSafe<
    Array<{ id: string; label: string; price: number }>
  >(laptop.upgradeOptions, []);

  const productJsonLd = buildProductJsonLd({
    id: laptop.id,
    title: laptop.title,
    slug: laptop.slug,
    brand: laptop.brand,
    modelCode: laptop.modelCode,
    categoryName: laptop.category.name,
    price: laptop.price,
    flashSalePrice: laptop.flashSalePrice,
    flashSaleEndsAt: laptop.flashSaleEndsAt,
    status: laptop.status,
    condition: laptop.condition,
    warranty: laptop.warranty,
    shortSummary: laptop.shortSummary,
    cpu: laptop.cpu,
    ram: laptop.ram,
    ssd: laptop.ssd,
    gpu: laptop.gpu,
    screen: laptop.screen,
    coverImageUrl: laptop.coverImageUrl,
    galleryImages,
    storeName: setting.storeName,
    siteUrl: setting.siteUrl,
    reviews,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      {
        name: laptop.category.name,
        path: `/laptop?category=${laptop.category.slug}`,
      },
      { name: laptop.title, path: `/laptop/${laptop.slug}` },
    ],
    setting.siteUrl
  );

  const faqJsonLd = buildFaqJsonLd(faqs);

  const clientLaptop = {
    id: laptop.id,
    title: laptop.title,
    slug: laptop.slug,
    brand: laptop.brand,
    modelCode: laptop.modelCode,
    price: laptop.price,
    originalPrice: laptop.originalPrice,
    flashSalePrice: laptop.flashSalePrice,
    flashSaleEndsAt: laptop.flashSaleEndsAt
      ? laptop.flashSaleEndsAt.toISOString()
      : null,
    upgradeOptions,
    status: laptop.status,
    condition: laptop.condition,
    warranty: laptop.warranty,
    badgeText: laptop.badgeText,
    cpu: laptop.cpu,
    ram: laptop.ram,
    ssd: laptop.ssd,
    gpu: laptop.gpu,
    screen: laptop.screen,
    gifts: laptop.gifts,
    coverImageUrl: laptop.coverImageUrl,
    galleryImages,
    placeholderColor: laptop.placeholderColor,
    views: laptop.views,
    ordersCount: laptop.ordersCount,
    createdAtFormatted: formatDateTimeVi(laptop.createdAt),
    category: {
      name: laptop.category.name,
      slug: laptop.category.slug,
      badgeLabel: laptop.category.badgeLabel,
    },
    faqs,
  };

  const specRows = [
    { label: "Hãng sản xuất", value: laptop.brand },
    { label: "Dòng máy", value: laptop.modelCode || laptop.brand },
    { label: "Vi xử lý (CPU)", value: laptop.cpu },
    { label: "Bộ nhớ (RAM)", value: laptop.ram },
    { label: "Ổ cứng (SSD)", value: laptop.ssd },
    { label: "Card đồ họa (GPU)", value: laptop.gpu },
    { label: "Màn hình", value: laptop.screen },
    { label: "Pin", value: laptop.battery },
    { label: "Trọng lượng", value: laptop.weight },
    { label: "Cổng kết nối", value: laptop.ports },
    { label: "Hệ điều hành", value: laptop.os },
    { label: "Tình trạng", value: laptop.condition },
  ].filter((row) => row.value && row.value.trim() !== "" && row.value.trim() !== "-");

  return (
    <>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={faqJsonLd} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 pt-4 sm:pt-6 pb-24 md:pb-8 space-y-6">
        {/* Compact Product Header */}
        <header className="border-b border-[var(--border)] pb-4 space-y-2">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted)]"
          >
            <Link href="/" className="hover:text-cyan-300 transition-colors">
              Trang chủ
            </Link>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <Link
              href={`/laptop?category=${laptop.category.slug}`}
              className="hover:text-cyan-300 transition-colors"
            >
              {laptop.category.name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <Link
              href={`/thuong-hieu/${slugifyVi(laptop.brand)}`}
              className="font-medium text-[var(--text)] hover:text-cyan-300 transition-colors"
            >
              {laptop.brand}
            </Link>
          </nav>

          <h1 className="font-hud text-xl sm:text-2xl lg:text-[26px] font-bold leading-snug text-[var(--text)]">
            {laptop.title}
          </h1>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
              {laptop.modelCode && (
                <span className="font-hud text-[11px] font-semibold text-cyan-300">
                  Mã: {laptop.modelCode}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3.5 w-3.5 text-cyan-400" />
                {laptop.views} lượt xem
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[var(--amber)]" />
                {formatDateTimeVi(laptop.createdAt)}
              </span>
            </div>

            <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar sm:overflow-visible">
              <Link
                href={`/so-sanh?ids=${laptop.slug}`}
                className="liquid-glass-pill-active hud-chamfer-sm inline-flex h-8 shrink-0 items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 font-hud text-[11px] sm:text-[11.5px] font-bold whitespace-nowrap"
              >
                <Scale className="h-3.5 w-3.5 shrink-0" />
                <span>So sánh</span>
              </Link>
              <StockAlertButton
                laptopId={laptop.id}
                laptopTitle={laptop.title}
                isSold={laptop.status === "SOLD"}
              />
              <SocialShareBar
                compact
                title={laptop.title}
                path={`/laptop/${laptop.slug}`}
                shareText={`🔥 ${laptop.title} (${laptop.cpu.split("(")[0].trim()} • ${laptop.ram.split("(")[0].trim()} • ${laptop.gpu.split("(")[0].trim()}) — Giá ${formatVnd(laptop.price)} tại ${setting.storeName}`}
              />
            </div>
          </div>
        </header>

        {/* Above-the-fold Alternative Suggestions when SOLD */}
        {laptop.status === "SOLD" && availableAlternatives.length > 0 && (
          <section className="hud-frame hud-chamfer border-amber-400/45 bg-amber-500/8 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/25 pb-2.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[var(--amber)] shrink-0" />
                <h2 className="font-hud text-sm sm:text-base font-bold text-[var(--amber)]">
                  MÁY NÀY ĐÃ BÁN — GỢI Ý {availableAlternatives.length} MẪU TƯƠNG ĐƯƠNG ĐANG SẴN KHO
                </h2>
              </div>
              <Link
                href={`/laptop?category=${laptop.category.slug}&inStock=1`}
                className="font-hud text-xs font-bold text-[var(--cyan)] hover:underline"
              >
                Xem tất cả máy còn hàng →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
              {availableAlternatives.map((alt) => (
                <LaptopCard key={alt.id} laptop={alt} />
              ))}
            </div>
          </section>
        )}

        {/* Top 2-Column Hero: Media Gallery (7 cols) + Action Box (5 cols) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <LaptopDetailMedia laptop={clientLaptop} />
          </div>

          <div className="lg:col-span-5">
            <LaptopActionBox laptop={clientLaptop} setting={setting} />
          </div>
        </div>

        {/* Section Quick-Jump Anchor Bar */}
        <nav
          aria-label="Chuyển nhanh mục chi tiết sản phẩm"
          className="liquid-glass flex items-center gap-2 overflow-x-auto no-scrollbar rounded-2xl px-3 py-2"
        >
          <a
            href="#thong-so-ky-thuat"
            className="liquid-glass-pill-active inline-flex min-h-[34px] shrink-0 items-center rounded-full px-3 py-1 font-hud text-xs font-bold"
          >
            Thông số kỹ thuật
          </a>
          <a
            href="#mo-ta-chi-tiet"
            className="liquid-glass-pill inline-flex min-h-[34px] shrink-0 items-center rounded-full px-3 py-1 font-hud text-xs font-semibold text-[var(--text)]"
          >
            Mô tả &amp; Đánh giá
          </a>
          {faqs.length > 0 && (
            <a
              href="#hoi-dap-san-pham"
              className="liquid-glass-pill inline-flex min-h-[34px] shrink-0 items-center rounded-full px-3 py-1 font-hud text-xs font-semibold text-[var(--text)]"
            >
              Hỏi đáp ({faqs.length})
            </a>
          )}
          <a
            href="#danh-gia-khach-hang"
            className="liquid-glass-pill inline-flex min-h-[34px] shrink-0 items-center rounded-full px-3 py-1 font-hud text-xs font-semibold text-[var(--text)]"
          >
            Nhận xét ({reviews.length})
          </a>
          {relatedLaptops.length > 0 && (
            <a
              href="#laptop-tuong-tu"
              className="liquid-glass-pill inline-flex min-h-[34px] shrink-0 items-center rounded-full px-3 py-1 font-hud text-xs font-semibold text-[var(--text)]"
            >
              Máy tương tự
            </a>
          )}
        </nav>

        {/* Main Content + Sticky Specs Sidebar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-6">
            <CyberReveal>
              <article id="mo-ta-chi-tiet" className="scroll-mt-24 hud-frame hud-chamfer p-5 sm:p-6">
                <h2 className="font-hud text-base sm:text-lg font-bold text-[var(--amber)] border-b border-[var(--border)] pb-3 mb-4">
                  ĐÁNH GIÁ &amp; MÔ TẢ CHI TIẾT
                </h2>

                {(laptop as { richDescription?: string }).richDescription?.trim() ? (
                  <BlogArticleContent
                    content={(laptop as { richDescription?: string }).richDescription || ""}
                  />
                ) : (
                  <div className="space-y-3 text-sm sm:text-[15px] text-[var(--text)] leading-relaxed whitespace-pre-line">
                    {laptop.content}
                  </div>
                )}
              </article>
            </CyberReveal>

            <CyberReveal delay={0.05}>
              <div id="hoi-dap-san-pham" className="scroll-mt-24">
                <LaptopFaqAccordion faqs={faqs} />
              </div>
            </CyberReveal>

            <CyberReveal delay={0.08}>
              <div id="danh-gia-khach-hang" className="scroll-mt-24">
                <LaptopReviewsSection
                  laptopId={laptop.id}
                  laptopTitle={laptop.title}
                  initialReviews={reviews}
                />
              </div>
            </CyberReveal>
          </div>

          <aside id="thong-so-ky-thuat" className="scroll-mt-24 lg:col-span-5 lg:sticky lg:top-24">
            <CyberReveal delay={0.06}>
              <div className="hud-frame hud-chamfer p-4 sm:p-5">
                <h2 className="font-hud text-base font-bold text-cyan-300 border-b border-[var(--border)] pb-2.5 mb-3">
                  THÔNG SỐ KỸ THUẬT
                </h2>
                <div className="overflow-hidden rounded-lg border border-[var(--border)] text-xs sm:text-sm">
                  {specRows.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-12 gap-2 px-3 py-2.5 odd:bg-[var(--surface-2)]/55 even:bg-transparent border-b hairline-border last:border-b-0"
                    >
                      <div className="col-span-5 font-hud text-[var(--muted)]">
                        {row.label}
                      </div>
                      <div className="col-span-7 font-medium text-[var(--text)]">
                        {row.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CyberReveal>
          </aside>
        </div>

        {/* Related Laptops */}
        {relatedLaptops.length > 0 && (
          <CyberReveal>
            <section id="laptop-tuong-tu" className="scroll-mt-24 hud-frame hud-chamfer p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="font-hud text-base sm:text-lg font-bold text-[var(--text)]">
                  LAPTOP TƯƠNG TỰ CÓ THỂ BẠN THÍCH
                </h2>
                <Link
                  href={`/laptop?category=${laptop.category.slug}`}
                  className="font-hud text-xs text-cyan-300 hover:underline"
                >
                  Xem thêm →
                </Link>
              </div>
              <CyberStaggerGrid className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                {relatedLaptops.map((item) => (
                  <CyberStaggerItem key={item.id}>
                    <LaptopCard laptop={item} />
                  </CyberStaggerItem>
                ))}
              </CyberStaggerGrid>
            </section>
          </CyberReveal>
        )}

        {/* Related Blog Posts */}
        {relatedBlogs.length > 0 && (
          <CyberReveal>
            <section className="hud-frame hud-chamfer p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="font-hud text-base sm:text-lg font-bold text-[var(--amber)]">
                  CẨM NANG &amp; ĐÁNH GIÁ LIÊN QUAN
                </h2>
                <Link
                  href="/tin-tuc"
                  className="font-hud text-xs text-cyan-300 hover:underline"
                >
                  Xem tất cả bài viết →
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {relatedBlogs.map((post) => (
                  <Link
                    key={post.id}
                    href={`/tin-tuc/${post.slug}`}
                    className="liquid-glass group rounded-xl p-3.5 hover:border-[var(--cyan)] transition-colors space-y-1.5"
                  >
                    <h3 className="font-hud text-xs sm:text-sm font-bold text-[var(--text)] line-clamp-2 group-hover:text-[var(--cyan)] transition-colors">
                      {post.title}
                    </h3>
                    {post.excerpt && (
                      <p className="text-xs text-[var(--muted)] line-clamp-2">
                        {post.excerpt}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            </section>
          </CyberReveal>
        )}
      </main>
    </>
  );
}
