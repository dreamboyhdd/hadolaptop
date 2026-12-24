import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, HelpCircle, ShieldCheck, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreShellData, LAPTOP_SUMMARY_SELECT } from "@/lib/store-data";
import { buildLaptopQueryArgs, filterLaptopsBySpecs } from "@/lib/laptop-filter";
import { ensureAutoFlashSaleSynced } from "@/lib/auto-flash-sale";
import {
  getSeoLandingPageBySlugFromDb,
  resolveLandingPageCopy,
} from "@/lib/seo-landing-pages";
import {
  buildBreadcrumbJsonLd,
  buildCatalogItemListJsonLd,
  buildFaqJsonLd,
  inferOgImageMimeType,
  resolveOgImageUrl,
  toAbsoluteUrl,
} from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LaptopCard } from "@/components/LaptopCard";
import { SocialShareBar } from "@/components/SocialShareBar";
import { JsonLd } from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { page: rawConfig } = await getSeoLandingPageBySlugFromDb(slug);
  if (!rawConfig) {
    return { title: "Không tìm thấy chuyên mục" };
  }
  const { setting, slotMap } = await getStoreShellData();
  const page = resolveLandingPageCopy(rawConfig, setting);
  const canonicalPath = `/mua-laptop/${page.slug}`;
  const activeSiteUrl = await resolvePublicSiteUrl(setting.siteUrl);
  const ogImage = resolveOgImageUrl(
    slotMap.get("seo_og_default")?.imageUrl,
    DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
    activeSiteUrl
  );

  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: { canonical: toAbsoluteUrl(canonicalPath, activeSiteUrl) },
    openGraph: {
      title: page.h1 || page.metaTitle,
      description: page.metaDescription,
      type: "website",
      locale: "vi_VN",
      siteName: setting.storeName,
      url: toAbsoluteUrl(canonicalPath, activeSiteUrl),
      images: ogImage
        ? [
            {
              url: ogImage,
              width: 1200,
              height: 630,
              alt: page.h1 || page.metaTitle,
              type: inferOgImageMimeType(ogImage),
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: page.metaTitle,
      description: page.metaDescription,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function SeoNicheLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { page: rawConfig, allPages } = await getSeoLandingPageBySlugFromDb(slug);
  if (!rawConfig) notFound();

  await ensureAutoFlashSaleSynced().catch(() => null);

  const [{ setting, slotMap, categories, recentLaptops }, matchedRaw] =
    await Promise.all([
      getStoreShellData(),
      prisma.laptopPost.findMany({
        where: buildLaptopQueryArgs(rawConfig.filter).where,
        orderBy: buildLaptopQueryArgs(rawConfig.filter).orderBy,
        select: LAPTOP_SUMMARY_SELECT,
      }),
    ]);

  const page = resolveLandingPageCopy(rawConfig, setting);
  const laptops = filterLaptopsBySpecs(matchedRaw, rawConfig.filter);

  const logoSlot = slotMap.get("store_logo");
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Kho Laptop", path: "/laptop" },
      { name: page.label, path: `/mua-laptop/${page.slug}` },
    ],
    setting.siteUrl
  );
  const itemListJsonLd = buildCatalogItemListJsonLd({
    pageTitle: page.h1,
    pageDescription: page.metaDescription,
    pagePath: `/mua-laptop/${page.slug}`,
    siteUrl: setting.siteUrl,
    items: laptops,
  });
  const faqJsonLd = buildFaqJsonLd(page.faqs);

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={itemListJsonLd} />
      {faqJsonLd && <JsonLd data={faqJsonLd} />}

      <SiteHeader
        setting={setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={categories}
        recentLaptops={recentLaptops}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Hero SEO Header */}
        <section className="hud-frame hud-chamfer p-4 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/12 px-3 py-0.5 font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--cyan)]">
              <Sparkles className="h-3.5 w-3.5" />
              {page.badge}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 font-hud text-[11px] font-semibold text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              {laptops.length} máy sẵn kho phù hợp
            </span>
          </div>

          <h1 className="text-xl sm:text-3xl font-extrabold leading-tight hud-gradient-text">
            {page.h1}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed max-w-3xl">
            {page.intro}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[var(--muted)]">
            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--amber)]" />
              Kiểm tra 15 bước nguyên zin
            </span>
            <Link
              href="/laptop"
              className="liquid-glass-pill-active hud-chamfer-sm inline-flex h-8 items-center gap-1 px-3 font-hud text-[11.5px] font-bold"
            >
              Xem toàn bộ kho máy <ArrowRight className="h-3 w-3" />
            </Link>
            <SocialShareBar
              compact
              title={page.h1}
              description={page.metaDescription}
              path={`/mua-laptop/${page.slug}`}
            />
          </div>
        </section>

        {/* Product Grid */}
        {laptops.length > 0 ? (
          <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4">
            {laptops.map((laptop) => (
              <LaptopCard key={laptop.id} laptop={laptop} />
            ))}
          </section>
        ) : (
          <div className="hud-frame rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[var(--text)]">
              Hiện phân khúc này đang tạm hết máy sẵn kho — Shop đang nhập thêm máy tuyển chọn mới.
            </p>
            <Link
              href="/laptop"
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs uppercase"
            >
              Xem tất cả laptop đang bán <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* FAQ Section matching FAQPage JSON-LD */}
        {page.faqs.length > 0 && (
          <section className="hud-frame hud-chamfer p-4 sm:p-6 space-y-3">
            <h2 className="font-hud text-sm sm:text-base font-bold text-[var(--amber)] flex items-center gap-2">
              <HelpCircle className="h-4 w-4" />
              Câu hỏi thường gặp về {page.label}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {page.faqs.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3.5 space-y-1.5"
                >
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text)]">
                    {faq.question}
                  </h3>
                  <p className="text-xs text-[var(--muted)] leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Internal Links to Other SEO Niche Pages */}
        <section className="hud-frame rounded-2xl p-4 space-y-2.5">
          <div className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
            Gợi ý chuyên mục tìm kiếm phổ biến
          </div>
          <div className="flex flex-wrap gap-2">
            {allPages.map((other) => {
              const isCurrent = other.slug === page.slug;
              return (
                <Link
                  key={other.slug}
                  href={`/mua-laptop/${other.slug}`}
                  className={`rounded-full px-3 py-1 font-hud text-[11px] font-semibold border transition-colors ${
                    isCurrent
                      ? "border-[var(--amber)] bg-[var(--amber)]/15 text-[var(--amber)]"
                      : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                  }`}
                >
                  {other.label}
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <SiteFooter
        setting={setting}
        categories={categories}
        recentLaptops={recentLaptops}
      />
    </div>
  );
}
