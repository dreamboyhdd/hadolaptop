"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Gamepad2,
  HardDrive,
  Laptop,
  Layers,
  MapPin,
  Monitor,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SmartMedia } from "./SmartMedia";
import { formatVnd } from "@/lib/format";
import {
  getShortCpu,
  getShortGpu,
  getShortRam,
  getShortScreen,
  getShortSsd,
} from "@/lib/laptop-specs";
import { parsePopularCategoriesConfig } from "@/lib/storefront-config";
import type { LaptopCardData } from "./LaptopCard";
import { NeonPulseBeacon } from "./CyberMotion";

interface HeroShowcaseProps {
  setting: {
    storeName: string;
    tagline: string;
    phone: string;
    address: string;
    googleMapUrl: string;
  };
  heroImageUrl: string | null;
  heroPlaceholderColor: string;
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    badgeLabel: string;
    count: number;
  }>;
  featuredLaptops: LaptopCardData[];
  stats: {
    totalLaptops?: number;
    availableCount: number;
    totalViews: number;
    totalOrders: number;
  };
}

const EASE_CYBER = [0.22, 1, 0.36, 1] as const;

export function HeroShowcase({
  setting,
  heroImageUrl,
  heroPlaceholderColor,
  categories,
  featuredLaptops,
  stats,
}: HeroShowcaseProps) {
  // Only showcase laptops with real cover images when available (prevents empty placeholder boxes)
  const showcaseList = useMemo(() => {
    const withCover = featuredLaptops.filter((l) => Boolean(l.coverImageUrl));
    if (withCover.length >= 2) {
      return withCover.slice(0, 6);
    }
    if (withCover.length === 1) {
      return withCover;
    }
    return featuredLaptops.slice(0, 4);
  }, [featuredLaptops]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const safeIdx = showcaseList.length > 0 ? activeIdx % showcaseList.length : 0;
  const activeLaptop = showcaseList[safeIdx] || null;

  useEffect(() => {
    if (showcaseList.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIdx((i) => (i + 1) % showcaseList.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [showcaseList.length, isPaused]);

  const prevSlide = () => {
    if (showcaseList.length === 0) return;
    setActiveIdx((i) => (i - 1 + showcaseList.length) % showcaseList.length);
  };
  const nextSlide = () => {
    if (showcaseList.length === 0) return;
    setActiveIdx((i) => (i + 1) % showcaseList.length);
  };

  return (
    <section className="mx-auto max-w-7xl px-3 sm:px-6 pt-5 sm:pt-7">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_CYBER }}
        className="hud-frame hud-chamfer hud-focal hud-hex-bg relative overflow-hidden p-4 sm:p-7 lg:p-9 shadow-[0_0_45px_rgba(37,244,238,0.08)]"
      >
        {/* Ambient Cyberpunk Neon Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-20 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-20 h-64 w-64 rounded-full bg-fuchsia-500/12 blur-3xl"
        />

        {/* Crisp Cyber Corner Brackets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-3 h-4 w-4 border-l-2 border-t-2 border-cyan-400/70"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 h-4 w-4 border-r-2 border-b-2 border-[var(--amber)]/70"
        />

        <div className="relative grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center">
          {/* Left Column (7 cols): Clear Hierarchy — 1 Primary CTA + 2 Glass Secondary CTAs + Categories */}
          <motion.div
            initial={{ opacity: 0, x: -14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.06, ease: EASE_CYBER }}
            className="lg:col-span-7 space-y-5"
          >
            {/* Neon Status Badge */}
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-cyan-400/45 bg-cyan-500/10 px-3.5 py-1 font-hud text-[11px] font-bold tracking-wide text-[var(--cyan)] shadow-[0_0_16px_rgba(34,211,238,0.16)]">
              <NeonPulseBeacon colorClass="bg-cyan-400" />
              <span className="uppercase">{setting.storeName}</span>
              <span className="opacity-45">//</span>
              <span className="text-[var(--amber)]">
                {stats.availableCount} MÁY SẴN KHO
              </span>
            </div>

            {/* Headline & Concise Value Prop */}
            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl lg:text-[42px] font-extrabold leading-[1.14] hud-gradient-text hud-neon-text">
                {setting.tagline}
              </h1>
              <p className="text-sm sm:text-[15px] text-[var(--muted)] leading-relaxed max-w-xl">
                Laptop nguyên zin kiểm tra kỹ từng chi tiết, trải nghiệm trực
                tiếp tại{" "}
                <strong className="text-[var(--text)]">{setting.address}</strong>{" "}
                hoặc đặt giao nhanh kiểm máy trước khi thanh toán.
              </p>
            </div>

            {/* Clear CTA Hierarchy: 1 Primary Gold + 2 Cohesive Cyber Glass Secondary */}
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <Link
                href="/laptop"
                className="hud-btn-gold hud-chamfer-sm inline-flex items-center justify-center gap-2 px-5 py-2.5 font-hud text-xs font-extrabold uppercase tracking-wider shadow-[0_0_22px_rgba(242,177,52,0.3)]"
              >
                <Sparkles className="h-4 w-4" />
                Xem tất cả Laptop
              </Link>
              <a
                href={`tel:${setting.phone}`}
                className="hud-chamfer-sm inline-flex items-center justify-center gap-2 border border-cyan-400/45 bg-[var(--surface-2)]/85 px-4 py-2.5 font-hud text-xs font-bold uppercase tracking-wider text-[var(--text)] hover:border-cyan-300 hover:bg-cyan-500/15 hover:text-[var(--cyan)] hover:shadow-[0_0_16px_rgba(37,244,238,0.2)] transition-all"
              >
                <Phone className="h-3.5 w-3.5 text-[var(--amber)]" />
                Gọi {setting.phone}
              </a>
              <a
                href={setting.googleMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hud-chamfer-sm inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--surface-2)]/65 px-4 py-2.5 font-hud text-xs font-bold uppercase tracking-wider text-[var(--muted)] hover:border-[var(--teal)] hover:bg-[var(--teal)]/15 hover:text-[var(--teal)] transition-all"
              >
                <MapPin className="h-3.5 w-3.5 text-[var(--teal)]" />
                Google Map
              </a>
            </div>

            {/* Category Quick Access */}
            {(() => {
              const popCfg = parsePopularCategoriesConfig(
                (setting as { homePopularCategoriesJson?: string | null })
                  ?.homePopularCategoriesJson
              );
              if (!popCfg.showSection) return null;
              const popularCats =
                popCfg.slugs.length > 0
                  ? popCfg.slugs
                      .map((s) => categories.find((c) => c.slug === s))
                      .filter((c): c is (typeof categories)[number] => Boolean(c))
                  : categories.slice(0, 6);
              if (popularCats.length === 0) return null;
              return (
                <div className="pt-3.5 border-t border-[var(--border)]/60 space-y-2">
                  <p className="font-hud text-[10px] uppercase tracking-widest text-[var(--muted)]">
                    // Danh mục phổ biến
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {popularCats.map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/laptop?category=${cat.slug}`}
                        className="group hud-chamfer-sm inline-flex items-center gap-2 border border-[var(--border)] bg-[var(--surface-2)]/80 px-3 py-1.5 font-hud text-xs font-bold text-[var(--text)] hover:border-cyan-400 hover:bg-cyan-500/10 hover:text-[var(--cyan)] hover:shadow-[0_0_16px_var(--neon-shadow)] transition-all duration-200"
                      >
                        <Laptop className="h-3.5 w-3.5 text-[var(--cyan)] group-hover:scale-110 transition-transform" />
                        <span>{cat.name}</span>
                        <span className="rounded bg-[var(--amber)]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--amber)]">
                          {cat.count}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })()}
          </motion.div>

          {/* Right Column (5 cols): Pro Cyberpunk Showcase with Specs + Real-Photo Selector */}
          <motion.div
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.12, ease: EASE_CYBER }}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="lg:col-span-5 space-y-3"
          >
            <div className="hud-chamfer hud-scanline relative overflow-hidden border border-cyan-400/50 bg-[var(--surface-2)] shadow-[0_0_32px_rgba(37,244,238,0.16)]">
              <div className="aspect-video w-full relative overflow-hidden bg-black/40">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeLaptop ? activeLaptop.id : "hero-static"}
                    initial={{ opacity: 0.3, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.3, scale: 0.99 }}
                    transition={{ duration: 0.32, ease: EASE_CYBER }}
                    className="h-full w-full"
                  >
                    <SmartMedia
                      src={activeLaptop?.coverImageUrl || heroImageUrl}
                      alt={activeLaptop ? activeLaptop.title : setting.storeName}
                      placeholderColor={
                        activeLaptop?.placeholderColor || heroPlaceholderColor
                      }
                      placeholderLabel={
                        activeLaptop?.title || setting.storeName
                      }
                      priority
                      className="h-full w-full"
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Floating Neon Prev / Next Controls */}
                {showcaseList.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={prevSlide}
                      aria-label="Laptop nổi bật trước"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-cyan-400/45 bg-black/60 text-cyan-300 backdrop-blur-md hover:border-cyan-300 hover:bg-cyan-500/25 hover:shadow-[0_0_12px_rgba(37,244,238,0.45)] transition-all"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={nextSlide}
                      aria-label="Laptop nổi bật tiếp theo"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-cyan-400/45 bg-black/60 text-cyan-300 backdrop-blur-md hover:border-cyan-300 hover:bg-cyan-500/25 hover:shadow-[0_0_12px_rgba(37,244,238,0.45)] transition-all"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>

              {activeLaptop && (() => {
                const hasOrig = Boolean(
                  activeLaptop.originalPrice &&
                    activeLaptop.originalPrice > activeLaptop.price
                );
                const savings =
                  hasOrig && activeLaptop.originalPrice
                    ? activeLaptop.originalPrice - activeLaptop.price
                    : 0;
                const pct =
                  hasOrig && activeLaptop.originalPrice
                    ? Math.round((savings / activeLaptop.originalPrice) * 100)
                    : 0;
                const isSold = activeLaptop.status === "SOLD";
                return (
                  <Link
                    href={`/laptop/${activeLaptop.slug}`}
                    className="block border-t border-cyan-400/25 bg-[var(--surface)]/95 p-3.5 group space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-500/12 px-2.5 py-0.5 font-hud text-[10px] font-bold tracking-wider text-[var(--cyan)]">
                          <NeonPulseBeacon colorClass="bg-cyan-400" />
                          {activeLaptop.brand || "LAPTOP NỔI BẬT"}
                        </span>
                        {pct > 0 && (
                          <span className="rounded-md bg-rose-500 px-1.5 py-0.5 font-hud text-[10px] font-extrabold text-white">
                            -{pct}%
                          </span>
                        )}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 font-hud text-[10px] font-bold ${
                          isSold ? "text-[var(--red)]" : "text-[var(--teal)]"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSold ? "bg-[var(--red)]" : "bg-[var(--teal)] animate-pulse"
                          }`}
                        />
                        {isSold ? "ĐÃ BÁN" : "SẴN KHO"}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2 min-h-[40px]">
                      <p className="text-sm font-bold leading-snug text-[var(--text)] line-clamp-2 group-hover:text-[var(--cyan)] transition-colors">
                        {activeLaptop.title}
                      </p>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted)] group-hover:text-[var(--amber)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2 min-h-[26px]">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-hud text-lg font-black leading-none text-[var(--amber)]">
                          {formatVnd(activeLaptop.price)}
                        </span>
                        {hasOrig && activeLaptop.originalPrice && (
                          <span className="text-[11px] text-[var(--muted)] line-through">
                            {formatVnd(activeLaptop.originalPrice)}
                          </span>
                        )}
                        {savings > 0 && (
                          <span className="text-[10.5px] font-semibold text-rose-400">
                            Tiết kiệm {formatVnd(savings)}
                          </span>
                        )}
                      </div>
                      {activeLaptop.warranty && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-400">
                          <ShieldCheck className="h-3 w-3 shrink-0" />
                          {activeLaptop.warranty.replace(/^Bảo hành\s*/i, "BH ")}
                        </span>
                      )}
                    </div>

                    {/* Full 5-Spec Telemetry Box */}
                    <div className="rounded-xl border hairline-border bg-[var(--surface-2)]/75 px-2.5 py-2 space-y-1.5 text-[11px] text-[var(--muted)] group-hover:text-[var(--text)] transition-colors">
                      <div className="grid grid-cols-2 gap-2 items-center">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Cpu className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)]" />
                          <span className="truncate font-semibold">
                            {getShortCpu(activeLaptop.cpu)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Monitor className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)]" />
                          <span className="truncate font-semibold">
                            {getShortScreen(activeLaptop.screen)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t hairline-border">
                        <div className="flex items-center gap-1.5 min-w-0 max-w-[46%]">
                          <Gamepad2 className="h-3.5 w-3.5 shrink-0 text-[var(--amber)]" />
                          <span className="truncate font-medium">
                            {getShortGpu(activeLaptop.gpu)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Layers className="h-3 w-3 shrink-0 text-emerald-400" />
                          <span className="font-semibold">
                            {getShortRam(activeLaptop.ram)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <HardDrive className="h-3 w-3 shrink-0 text-purple-300" />
                          <span className="font-semibold">
                            {getShortSsd(activeLaptop.ssd)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })()}
            </div>

            {/* Compact 2-Col Selector Grid (only real-photo featured laptops when available) */}
            {showcaseList.length > 1 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <span className="font-hud text-[11px] tracking-wider text-[var(--muted)]">
                    CHỌN MÁY NỔI BẬT{" "}
                    <strong className="text-[var(--cyan)]">
                      {String(safeIdx + 1).padStart(2, "0")}/
                      {String(showcaseList.length).padStart(2, "0")}
                    </strong>
                  </span>
                  <span className="text-[10px] font-hud text-[var(--muted)] sm:hidden">
                    Vuốt chọn máy →
                  </span>
                  <span className="hidden sm:inline text-[10px] font-hud text-[var(--muted)]">
                    Bấm để xem nhanh
                  </span>
                </div>

                <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-2 pb-1 sm:grid sm:grid-cols-2 sm:overflow-visible sm:gap-1.5 sm:pb-0">
                  {showcaseList.map((item, idx) => {
                    const isActive = idx === safeIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        title={item.title}
                        className={`group w-[172px] shrink-0 snap-start sm:w-auto flex items-center gap-2 hud-chamfer-sm border px-2 py-1.5 text-left transition-all duration-200 min-w-0 ${
                          isActive
                            ? "border-[var(--amber)] bg-[var(--amber)]/12 shadow-[0_0_12px_rgba(242,177,52,0.25)]"
                            : "border-[var(--border)] bg-[var(--surface)]/75 opacity-85 hover:opacity-100 hover:border-cyan-400/70 hover:bg-cyan-500/10"
                        }`}
                      >
                        <div className="h-8 w-10 shrink-0 overflow-hidden rounded border border-[var(--border)] bg-black/40 flex items-center justify-center">
                          {item.coverImageUrl ? (
                            <SmartMedia
                              src={item.coverImageUrl}
                              alt={item.title}
                              placeholderColor={item.placeholderColor}
                              compact
                              className="h-full w-full"
                            />
                          ) : (
                            <Laptop className="h-4 w-4 text-[var(--cyan)]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[11px] font-bold truncate ${
                              isActive
                                ? "text-[var(--amber)]"
                                : "text-[var(--text)] group-hover:text-[var(--cyan)]"
                            }`}
                          >
                            {item.modelCode || item.title}
                          </p>
                          <p className="font-hud text-[10px] font-bold text-[var(--cyan)]">
                            {formatVnd(item.price)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
