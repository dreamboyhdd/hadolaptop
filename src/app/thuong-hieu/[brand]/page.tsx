import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, HelpCircle, ShieldCheck, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreShellData, LAPTOP_SUMMARY_SELECT } from "@/lib/store-data";
import { ensureAutoFlashSaleSynced, normalizeLaptopDisplayPricing } from "@/lib/auto-flash-sale";
import { getActiveBrandsFromDb, resolveBrandSeoProfile } from "@/lib/brand-seo";
import { slugifyVi } from "@/lib/format";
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
  params: Promise<{ brand: string }>;
}): Promise<Metadata> {
  const { brand } = await params;
  const normalizedSlug = slugifyVi(brand);
  const [{ setting, slotMap }, activeBrands] = await Promise.all([
    getStoreShellData(),
    getActiveBrandsFromDb(),
  ]);
  const matchedBrand = activeBrands.find((b) => b.slug === normalizedSlug);
  if (!matchedBrand) {
    return { title: "Không tìm thấy thương hiệu laptop" };
  }

  const profile = resolveBrandSeoProfile(normalizedSlug, matchedBrand.name, setting);
  const canonicalPath = `/thuong-hieu/${profile.slug}`;
  const activeSiteUrl = await resolvePublicSiteUrl(setting.siteUrl);
  const ogImage = resolveOgImageUrl(
    slotMap.get("seo_og_default")?.imageUrl,
    DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
    activeSiteUrl
  );

  return {
    title: profile.metaTitle,
    description: profile.metaDescription,
    alternates: { canonical: toAbsoluteUrl(canonicalPath, activeSiteUrl) },
    openGraph: {
      title: profile.h1 || profile.metaTitle,
      description: profile.metaDescription,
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
              alt: profile.h1 || profile.metaTitle,
              type: inferOgImageMimeType(ogImage),
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: profile.metaTitle,
      description: profile.metaDescription,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function BrandLandingPage({
  params,
}: {
  params: Promise<{ brand: string }>;
}) {
  const { brand } = await params;
  const normalizedSlug = slugifyVi(brand);

  await ensureAutoFlashSaleSynced().catch(() => null);

  const [{ setting, slotMap, categories, recentLaptops }, activeBrands, allVisibleLaptops] =
    await Promise.all([
      getStoreShellData(),
      getActiveBrandsFromDb(),
      prisma.laptopPost.findMany({
        where: { status: { not: "HIDDEN" } },
        select: LAPTOP_SUMMARY_SELECT,
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      }),
    ]);

  const matchedBrand = activeBrands.find((b) => b.slug === normalizedSlug);
  if (!matchedBrand) notFound();

  const nowMs = Date.now();
  const brandLaptops = allVisibleLaptops
    .filter((l) => slugifyVi(l.brand) === normalizedSlug)
    .map((l) => normalizeLaptopDisplayPricing(l, nowMs));

  const availableCount = brandLaptops.filter((l) => l.status === "AVAILABLE").length;
  const profile = resolveBrandSeoProfile(normalizedSlug, matchedBrand.name, setting);
  const logoSlot = slotMap.get("store_logo");

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Kho Laptop", path: "/laptop" },
      { name: `Laptop ${profile.name}`, path: `/thuong-hieu/${profile.slug}` },
    ],
    setting.siteUrl
  );
  const itemListJsonLd = buildCatalogItemListJsonLd({
    pageTitle: profile.h1,
    pageDescription: profile.metaDescription,
    pagePath: `/thuong-hieu/${profile.slug}`,
    siteUrl: setting.siteUrl,
    items: brandLaptops,
  });
  const faqJsonLd = buildFaqJsonLd(profile.faqs);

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
        <section className="hud-frame hud-chamfer p-4 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/12 px-3 py-0.5 font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--cyan)]">
              <Sparkles className="h-3.5 w-3.5" />
              {profile.badge}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 font-hud text-[11px] font-semibold text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              {availableCount} máy sẵn kho / {brandLaptops.length} mẫu
            </span>
          </div>

          <h1 className="text-xl sm:text-3xl font-extrabold leading-tight hud-gradient-text">
            {profile.h1}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed max-w-3xl">
            {profile.intro}
          </p>

          {profile.highlights.length > 0 && (
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
              {profile.highlights.map((item) => (
                <li
                  key={item}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3 py-2 text-xs text-[var(--text)] flex items-start gap-2"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--amber)] mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link
              href="/so-sanh"
              className="liquid-glass-pill-active hud-chamfer-sm inline-flex h-8 items-center gap-1.5 px-3 font-hud text-[11.5px] font-bold"
            >
              So sánh cấu hình <ArrowRight className="h-3 w-3" />
            </Link>
            <Link
              href="/tu-van-cau-hinh"
              className="liquid-glass-pill-gold hud-chamfer-sm inline-flex h-8 items-center gap-1.5 px-3 font-hud text-[11.5px] font-bold"
            >
              Tư vấn theo game/app
            </Link>
            <SocialShareBar
              compact
              title={profile.h1}
              description={profile.metaDescription}
              path={`/thuong-hieu/${profile.slug}`}
            />
          </div>
        </section>

        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4">
          {brandLaptops.map((laptop) => (
            <LaptopCard key={laptop.id} laptop={laptop} />
          ))}
        </section>

        {profile.faqs.length > 0 && (
          <section className="hud-frame hud-chamfer p-4 sm:p-6 space-y-3">
            <h2 className="font-hud text-sm sm:text-base font-bold text-[var(--amber)] flex items-center gap-2">
              <HelpCircle className="h-4 w-4" />
              Câu hỏi thường gặp về Laptop {profile.name}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {profile.faqs.map((faq) => (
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

        <section className="hud-frame rounded-2xl p-4 space-y-2.5">
          <div className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
            Xem laptop theo thương hiệu khác
          </div>
          <div className="flex flex-wrap gap-2">
            {activeBrands.map((b) => (
              <Link
                key={b.slug}
                href={`/thuong-hieu/${b.slug}`}
                className={`rounded-full px-3 py-1 font-hud text-[11px] font-semibold border transition-colors ${
                  b.slug === profile.slug
                    ? "border-[var(--amber)] bg-[var(--amber)]/15 text-[var(--amber)]"
                    : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
                }`}
              >
                {b.name} ({b.count})
              </Link>
            ))}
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
