import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Phone, Trophy, Eye, ShieldCheck, RefreshCw, CheckCircle2, SlidersHorizontal, BookOpen } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreShellData, LAPTOP_SUMMARY_SELECT } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroShowcase } from "@/components/HeroShowcase";
import { FlashSaleBanner } from "@/components/FlashSaleBanner";
import { CategoryShelf } from "@/components/CategoryShelf";
import { BlogPostCard } from "@/components/BlogPostCard";
import { SmartMedia } from "@/components/SmartMedia";
import { JsonLd } from "@/components/JsonLd";
import {
  CyberReveal,
  CyberStaggerGrid,
  CyberStaggerItem,
  NeonPulseBeacon,
} from "@/components/CyberMotion";
import { buildGoogleMapEmbedUrl, formatVnd } from "@/lib/format";
import { parseHomeQuickPicks } from "@/lib/storefront-config";
import { buildComputerStoreJsonLd, buildWebSiteJsonLd } from "@/lib/seo";
import {
  ensureAutoFlashSaleSynced,
  normalizeLaptopDisplayPricing,
} from "@/lib/auto-flash-sale";
import { deriveShortArea } from "@/lib/brand-defaults";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default async function HomePage() {
  await ensureAutoFlashSaleSynced();

  const [{ setting, slotMap, categories, recentLaptops }, rawLaptops, latestBlogs] = await Promise.all([
    getStoreShellData(),
    prisma.laptopPost.findMany({
      where: { status: { not: "HIDDEN" } },
      select: LAPTOP_SUMMARY_SELECT,
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    }),
    prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        content: true,
        coverImageUrl: true,
        tags: true,
        views: true,
        createdAt: true,
      },
    }),
  ]);

  const logoSlot = slotMap.get("store_logo");
  const heroSlot = slotMap.get("hero_banner");
  const promoSlot = slotMap.get("promo_banner");

  const nowDate = new Date();
  const nowMs = nowDate.getTime();
  const flashSaleItems = rawLaptops
    .filter(
      (l) =>
        l.status === "AVAILABLE" &&
        l.flashSalePrice != null &&
        l.flashSalePrice > 0 &&
        l.flashSalePrice < l.price &&
        l.flashSaleEndsAt != null &&
        l.flashSaleEndsAt > nowDate
    )
    .map((l) => ({
      ...l,
      flashSalePrice: l.flashSalePrice as number,
      flashSaleEndsAt: (l.flashSaleEndsAt as Date).toISOString(),
    }));

  // Đồng bộ giá Flash Sale trên toàn bộ kệ sản phẩm Trang chủ (Hero, Danh mục, Máy mới, Xem nhiều)
  const allLaptops = rawLaptops.map((l) => normalizeLaptopDisplayPricing(l, nowMs));
  const shortArea = deriveShortArea(
    setting.shortArea,
    setting.address,
    setting.storeName
  );

  const availableCount = allLaptops.filter((l) => l.status === "AVAILABLE").length;
  const totalViews = allLaptops.reduce((sum, l) => sum + l.views, 0);
  const totalOrders = allLaptops.reduce((sum, l) => sum + l.ordersCount, 0);

  const pinnedLaptops = allLaptops.filter((l) => l.featured);
  const featuredLaptops = pinnedLaptops.length > 0 ? pinnedLaptops : allLaptops;

  const newestAvailable = allLaptops
    .filter((l) => l.status === "AVAILABLE")
    .slice(0, 5);
  const topViews = [...allLaptops].sort((a, b) => b.views - a.views).slice(0, 5);

  const storeJsonLd = buildComputerStoreJsonLd(setting, {
    logoUrl: logoSlot?.imageUrl,
    heroImageUrl: heroSlot?.imageUrl,
  });
  const webSiteJsonLd = buildWebSiteJsonLd(setting);

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <JsonLd data={storeJsonLd} />
      <JsonLd data={webSiteJsonLd} />

      <SiteHeader
        setting={setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={categories}
        recentLaptops={recentLaptops}
      />

      <main className="flex-1">
        {/* Hero HUD Section */}
        <HeroShowcase
          setting={setting}
          heroImageUrl={heroSlot?.imageUrl || null}
          heroPlaceholderColor={heroSlot?.placeholderColor || "#172554"}
          categories={categories}
          featuredLaptops={featuredLaptops}
          stats={{
            totalLaptops: allLaptops.length,
            availableCount,
            totalViews,
            totalOrders,
          }}
        />

        {/* Trust Bar + Quick Budget & Specs Strip */}
        <section className="mx-auto max-w-7xl px-3 sm:px-6 mt-5 space-y-4">
          <CyberStaggerGrid className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {[
              { icon: CheckCircle2, title: "Máy nguyên zin 100%", sub: "Kiểm tra kỹ 15 bước →", color: "text-[var(--teal)]", bg: "bg-emerald-500/12", href: "/quy-trinh-test" },
              { icon: RefreshCw, title: "Bao test 7 ngày", sub: "Lỗi đổi máy hoặc hoàn tiền", color: "text-[var(--cyan)]", bg: "bg-[var(--cyan-soft)]", href: "/quy-trinh-test" },
              { icon: ShieldCheck, title: "Bảo hành 1 - 12 tháng", sub: "Hỗ trợ phần mềm trọn đời", color: "text-[var(--amber)]", bg: "bg-amber-500/12", href: "/quy-trinh-test" },
              { icon: MapPin, title: "Xem máy trực tiếp", sub: setting.address, color: "text-purple-400", bg: "bg-purple-500/12", href: "/dat-lich" },
            ].map((trust) => {
              const Icon = trust.icon;
              return (
                <CyberStaggerItem key={trust.title}>
                  <Link
                    href={trust.href}
                    className="liquid-glass group flex h-full items-center gap-3 rounded-2xl px-3.5 py-2.5 hover:border-[var(--cyan)] hover:shadow-[0_8px_24px_var(--neon-shadow)] transition-[border-color,box-shadow] duration-200"
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${trust.bg}`}>
                      <Icon className={`h-4.5 w-4.5 ${trust.color} group-hover:scale-110 transition-transform`} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-bold text-[var(--text)] truncate group-hover:text-[var(--cyan)] transition-colors">
                        {trust.title}
                      </div>
                      <div className="text-[11px] text-[var(--muted)] truncate">
                        {trust.sub}
                      </div>
                    </div>
                  </Link>
                </CyberStaggerItem>
              );
            })}
          </CyberStaggerGrid>

          {(() => {
            const quickPicks = parseHomeQuickPicks(
              setting?.homeQuickPicksJson
            ).filter((c) => c.enabled);
            if (quickPicks.length === 0) return null;
            return (
              <CyberReveal delay={0.05}>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1.5 px-0.5">
                  <span className="inline-flex shrink-0 items-center gap-1.5 font-hud text-xs font-bold text-[var(--amber)]">
                    <SlidersHorizontal className="h-3.5 w-3.5" /> Chọn nhanh:
                  </span>
                  {quickPicks.map((chip) => (
                    <Link
                      key={chip.id || chip.label}
                      href={chip.href}
                      className="liquid-glass-pill shrink-0 rounded-full px-3.5 py-1.5 font-hud text-xs font-medium text-[var(--text)] hover:text-[var(--cyan)]"
                    >
                      {chip.label}
                    </Link>
                  ))}
                </div>
              </CyberReveal>
            );
          })()}
        </section>

        {/* Flash Sale Countdown Banner */}
        <FlashSaleBanner items={flashSaleItems} />

        {/* Dedicated Category HUD Shelves (vhcatteam.com style) */}
        {categories.map((cat) => {
          const catLaptops = allLaptops.filter((l) => l.category.slug === cat.slug);
          return (
            <CategoryShelf
              key={cat.id}
              title={cat.name}
              badgeLabel="MÁY"
              count={catLaptops.length}
              categorySlug={cat.slug}
              laptops={catLaptops}
            />
          );
        })}

        {/* Bảng Xếp Hạng / Khám Phá Nhanh */}
        <CyberReveal className="mx-auto max-w-7xl px-3 sm:px-6 mt-10">
          <section>
            <div className="hud-frame hud-chamfer p-4 sm:p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-[var(--amber)]" />
                  <h2 className="font-hud text-base sm:text-lg font-bold text-[var(--text)]">
                    KHÁM PHÁ NHANH — TOP LAPTOP ĐƯỢC QUAN TÂM
                  </h2>
                </div>
                <Link
                  href="/laptop"
                  className="font-hud text-xs font-bold text-cyan-300 hover:underline"
                >
                  Xem toàn bộ kho máy →
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Máy mới lên kệ & Sẵn kho */}
                <div className="space-y-3">
                  <h3 className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--amber)]">
                    ✦ MÁY MỚI LÊN KỆ & SẴN KHO
                  </h3>
                  <CyberStaggerGrid className="space-y-2.5" stagger={0.05}>
                    {newestAvailable.map((item, idx) => (
                      <CyberStaggerItem key={item.id}>
                        <Link
                          href={`/laptop/${item.slug}`}
                          className="liquid-glass group flex items-center gap-3 rounded-xl p-2.5 hover:border-[var(--amber)] hover:translate-x-1 hover:shadow-[0_6px_18px_rgba(242,177,52,0.18)] transition-all duration-200"
                        >
                          <span
                            className={`hud-chamfer-sm flex h-8 w-8 shrink-0 items-center justify-center font-hud text-xs font-extrabold ${
                              idx === 0
                                ? "bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 text-slate-950 shadow-[0_0_14px_rgba(242,177,52,0.5)]"
                                : idx === 1
                                ? "bg-gradient-to-br from-slate-100 via-slate-300 to-slate-400 text-slate-950 shadow-sm"
                                : idx === 2
                                ? "bg-gradient-to-br from-amber-600 to-orange-800 text-white shadow-sm"
                                : "bg-[var(--surface-2)] text-[var(--muted)] border border-[var(--border)]"
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <SmartMedia
                            src={item.coverImageUrl}
                            alt={item.title}
                            placeholderColor={item.placeholderColor}
                            compact
                            className="h-12 w-20 shrink-0 rounded"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-hud text-xs font-bold text-[var(--text)] line-clamp-1 group-hover:text-[var(--amber)] transition-colors">
                              {item.title}
                            </div>
                            <div className="mt-1 flex items-center gap-3 text-[11px] text-[var(--muted)]">
                              <span className="font-hud font-bold text-[var(--amber)]">
                                {formatVnd(item.price)}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[var(--teal)]">
                                <CheckCircle2 className="h-3 w-3" />
                                Sẵn kho
                              </span>
                            </div>
                          </div>
                        </Link>
                      </CyberStaggerItem>
                    ))}
                  </CyberStaggerGrid>
                </div>

                {/* Top Xem Nhiều */}
                <div className="space-y-3">
                  <h3 className="font-hud text-xs font-bold uppercase tracking-wider text-cyan-300">
                    ✦ XEM NHIỀU NHẤT TUẦN
                  </h3>
                  <CyberStaggerGrid className="space-y-2.5" stagger={0.05}>
                    {topViews.map((item, idx) => (
                      <CyberStaggerItem key={item.id}>
                        <Link
                          href={`/laptop/${item.slug}`}
                          className="liquid-glass group flex items-center gap-3 rounded-xl p-2.5 hover:border-[var(--cyan)] hover:translate-x-1 hover:shadow-[0_6px_18px_var(--neon-shadow)] transition-all duration-200"
                        >
                          <span className="liquid-glass-pill-active hud-chamfer-sm flex h-8 w-8 shrink-0 items-center justify-center font-hud text-xs font-bold">
                            0{idx + 1}
                          </span>
                          <SmartMedia
                            src={item.coverImageUrl}
                            alt={item.title}
                            placeholderColor={item.placeholderColor}
                            compact
                            className="h-12 w-20 shrink-0 rounded"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-hud text-xs font-bold text-[var(--text)] line-clamp-1 group-hover:text-cyan-300 transition-colors">
                              {item.title}
                            </div>
                            <div className="mt-1 flex items-center gap-3 text-[11px] text-[var(--muted)]">
                              <span className="font-hud font-bold text-[var(--amber)]">
                                {formatVnd(item.price)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Eye className="h-3 w-3 text-cyan-400" />
                                {item.views} lượt xem
                              </span>
                            </div>
                          </div>
                        </Link>
                      </CyberStaggerItem>
                    ))}
                  </CyberStaggerGrid>
                </div>
              </div>
            </div>
          </section>
        </CyberReveal>

        {/* Latest Blog & Review Showcase */}
        {latestBlogs.length > 0 && (
          <CyberReveal className="mx-auto max-w-7xl px-3 sm:px-6 mt-8 sm:mt-10">
            <section className="hud-frame hud-chamfer p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-[var(--cyan)]" />
                  <h2 className="font-hud text-base sm:text-lg font-bold text-[var(--text)]">
                    CẨM NANG &amp; REVIEW LAPTOP MỚI NHẤT
                  </h2>
                </div>
                <Link
                  href="/tin-tuc"
                  className="font-hud text-xs font-bold text-[var(--amber)] hover:underline"
                >
                  Xem tất cả bài viết →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {latestBlogs.map((post) => (
                  <BlogPostCard key={post.id} post={post} />
                ))}
              </div>
            </section>
          </CyberReveal>
        )}

        {/* Promo / Store Visit Banner */}
        <CyberReveal className="mx-auto max-w-7xl px-3 sm:px-6 mt-10">
          <section>
            <div className="hud-frame hud-chamfer overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-5 min-h-[200px] hud-scanline">
                  <SmartMedia
                    src={promoSlot?.imageUrl || null}
                    alt={`Cửa hàng ${setting.storeName}`}
                    placeholderColor={promoSlot?.placeholderColor || "#1e1b4b"}
                    placeholderLabel="Ảnh Cửa Hàng / Ưu Đãi • Cập nhật trong Admin"
                    className="h-full w-full min-h-[200px]"
                  />
                </div>
                <div className="lg:col-span-7 hud-hex-bg p-5 sm:p-8 flex flex-col justify-center space-y-4">
                  <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--teal)]/50 bg-[var(--teal)]/15 px-3 py-1 font-hud text-xs text-[var(--teal)]">
                    <NeonPulseBeacon />
                    <ShieldCheck className="h-4 w-4" />
                    ĐẾN TRẢI NGHIỆM MÁY TRỰC TIẾP TẠI {shortArea.toUpperCase()}
                  </div>
                  <h2 className="font-hud text-xl sm:text-2xl font-bold text-[var(--text)]">
                    {setting.address}
                  </h2>
                  <p className="text-sm text-[var(--muted)] leading-relaxed">
                    Khách ghé cửa hàng được test máy thoải mái, kiểm tra cấu hình thực tế, vệ sinh
                    máy & cài phần mềm miễn phí. Giờ mở cửa: <strong className="text-[var(--text)]">{setting.workingHours}</strong>.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <a
                      href={`tel:${setting.phone}`}
                      className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs uppercase"
                    >
                      <Phone className="h-4 w-4" />
                      Gọi {setting.phone}
                    </a>
                    <a
                      href={setting.googleMapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hud-btn-purple hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs uppercase"
                    >
                      <MapPin className="h-4 w-4" />
                      Mở Google Map
                    </a>
                  </div>
                </div>
              </div>
              <div className="border-t border-[var(--border)] bg-[var(--surface-2)]">
                <iframe
                  title={`Bản đồ cửa hàng ${setting.storeName}`}
                  src={buildGoogleMapEmbedUrl(setting.googleMapUrl, setting.address)}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-80 sm:h-96 lg:h-[420px] w-full border-0"
                />
              </div>
            </div>
          </section>
        </CyberReveal>
      </main>

      <SiteFooter setting={setting} categories={categories} recentLaptops={recentLaptops} />
    </div>
  );
}
