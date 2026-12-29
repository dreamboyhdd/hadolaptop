import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Phone, Trophy, Eye, ShieldCheck, CheckCircle2, BookOpen } from "lucide-react";
import {
  getCachedLatestBlogs,
  getCachedStorefrontLaptops,
  getStoreShellData,
} from "@/lib/store-data";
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

  const [{ setting, slotMap, categories }, rawLaptops, latestBlogs] = await Promise.all([
    getStoreShellData(),
    getCachedStorefrontLaptops(),
    getCachedLatestBlogs(),
  ]);

  const logoSlot = slotMap.get("store_logo");
  const heroSlot = slotMap.get("hero_banner");
  const promoSlot = slotMap.get("promo_banner");

  const nowMs = Date.now();
  const flashSaleItems = rawLaptops
    .filter(
      (l) =>
        l.status === "AVAILABLE" &&
        l.flashSalePrice != null &&
        l.flashSalePrice > 0 &&
        l.flashSalePrice < l.price &&
        l.flashSaleEndsAt != null &&
        new Date(l.flashSaleEndsAt).getTime() > nowMs
    )
    .map((l) => ({
      ...l,
      flashSalePrice: l.flashSalePrice as number,
      flashSaleEndsAt: l.flashSaleEndsAt as string,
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
    <>
      <JsonLd data={storeJsonLd} />
      <JsonLd data={webSiteJsonLd} />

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
                    ✦ MÁY MỚI LÊN KỆ &amp; SẴN KHO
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
        <section className="mx-auto max-w-7xl px-3 sm:px-6 mt-10 space-y-4">
          <CyberReveal>
            <div className="hud-frame hud-chamfer overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-5 min-h-[220px] hud-scanline">
                  <SmartMedia
                    src={promoSlot?.imageUrl || null}
                    alt={`Cửa hàng ${setting.storeName}`}
                    placeholderColor={promoSlot?.placeholderColor || "#1e1b4b"}
                    placeholderLabel="Ảnh Cửa Hàng / Ưu Đãi • Cập nhật trong Admin"
                    className="h-full w-full min-h-[220px]"
                  />
                </div>
                <div className="lg:col-span-7 hud-hex-bg p-5 sm:p-8 flex flex-col justify-center space-y-4">
                  <div className="badge-stock inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 font-hud text-xs font-bold">
                    <NeonPulseBeacon />
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    ĐẾN TRẢI NGHIỆM MÁY TRỰC TIẾP TẠI {shortArea.toUpperCase()}
                  </div>
                  <h2 className="font-hud text-xl sm:text-2xl font-bold text-[var(--text)]">
                    {setting.address}
                  </h2>
                  <p className="text-sm text-[var(--muted)] leading-relaxed">
                    Khách ghé cửa hàng được test máy thoải mái, kiểm tra cấu hình thực tế, vệ sinh
                    máy &amp; cài phần mềm miễn phí. Giờ mở cửa: <strong className="text-[var(--text)]">{setting.workingHours}</strong>.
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
                    {setting.facebookUrl?.trim() && (
                      <a
                        href={setting.facebookUrl.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hud-chamfer-sm inline-flex items-center gap-2 border border-[var(--fb-border)] bg-[var(--fb-bg)] px-5 py-2.5 font-hud text-xs font-bold uppercase text-[var(--fb-text)] hover:brightness-110 transition-all"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        >
                          <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                        </svg>
                        Facebook Shop
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </CyberReveal>

          {/* Standalone Map Container (no clip-path/backdrop-filter/transform ancestor so cross-origin iframe never glitches) */}
          <div className="isolate overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] shadow-[var(--glass-shadow)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text)] min-w-0">
                <MapPin className="h-4 w-4 shrink-0 text-[var(--cyan)]" />
                <span className="truncate">{setting.address}</span>
              </div>
              <a
                href={setting.googleMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-hud text-[11px] font-bold text-[var(--cyan)] hover:underline shrink-0"
              >
                Chỉ đường Google Maps →
              </a>
            </div>
            <div className="relative h-72 sm:h-96 lg:h-[400px] w-full bg-[var(--surface-2)]">
              {/* Fallback layer shown while map loads or if third-party iframe is blocked */}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-6 text-center">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--cyan-border)] bg-[var(--cyan-soft)] text-[var(--cyan)]">
                  <MapPin className="h-5 w-5" />
                </span>
                <p className="font-hud text-sm font-bold text-[var(--text)]">
                  {setting.storeName}
                </p>
                <p className="max-w-md text-xs text-[var(--muted)]">
                  {setting.address} • {setting.workingHours}
                </p>
                <a
                  href={setting.googleMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hud-btn-cyan hud-chamfer-sm mt-1 inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs uppercase"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Mở Google Maps
                </a>
              </div>
              <iframe
                title={`Bản đồ cửa hàng ${setting.storeName}`}
                src={buildGoogleMapEmbedUrl(setting.googleMapUrl, setting.address)}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="relative z-10 block h-full w-full border-0 bg-transparent"
              />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
