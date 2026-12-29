"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Phone,
  Sparkles,
} from "lucide-react";
import { SmartMedia } from "./SmartMedia";
import { formatVnd } from "@/lib/format";
import {
  getShortCpu,
  getShortGpu,
  getShortRam,
  getShortSsd,
} from "@/lib/laptop-specs";
import type { LaptopCardData } from "./LaptopCard";
import { NeonPulseBeacon } from "./CyberMotion";

interface HeroShowcaseProps {
  setting: {
    storeName: string;
    tagline: string;
    phone: string;
    address: string;
    googleMapUrl: string;
    homePopularCategoriesJson?: string | null;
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
const AUTOPLAY_MS = 5500;

export function HeroShowcase({
  setting,
  heroImageUrl,
  heroPlaceholderColor,
  categories,
  featuredLaptops,
  stats,
}: HeroShowcaseProps) {
  const quickCategories = useMemo(
    () => categories.filter((c) => c.count > 0).slice(0, 6),
    [categories]
  );
  const showcaseList = useMemo(() => {
    const withCover = featuredLaptops.filter((l) => Boolean(l.coverImageUrl));
    return (withCover.length > 0 ? withCover : featuredLaptops).slice(0, 4);
  }, [featuredLaptops]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const total = showcaseList.length;
  const safeIdx = total > 0 ? activeIdx % total : 0;
  const activeLaptop = showcaseList[safeIdx] || null;

  useEffect(() => {
    if (total <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIdx((i) => (i + 1) % total);
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [total, isPaused]);

  const prevSlide = () => {
    if (total === 0) return;
    setActiveIdx((i) => (i - 1 + total) % total);
  };
  const nextSlide = () => {
    if (total === 0) return;
    setActiveIdx((i) => (i + 1) % total);
  };

  const phoneHref = `tel:${(setting.phone || "").replace(/\s/g, "")}`;

  const pricing = useMemo(() => {
    if (!activeLaptop) return { hasOrig: false, pct: 0 };
    const hasOrig = Boolean(
      activeLaptop.originalPrice &&
        activeLaptop.originalPrice > activeLaptop.price
    );
    const pct =
      hasOrig && activeLaptop.originalPrice
        ? Math.round(
            ((activeLaptop.originalPrice - activeLaptop.price) /
              activeLaptop.originalPrice) *
              100
          )
        : 0;
    return { hasOrig, pct };
  }, [activeLaptop]);

  const specChips = activeLaptop
    ? [
        getShortCpu(activeLaptop.cpu),
        getShortGpu(activeLaptop.gpu),
        getShortRam(activeLaptop.ram),
        getShortSsd(activeLaptop.ssd),
      ].filter(Boolean)
    : [];

  return (
    <section
      aria-label="Giới thiệu cửa hàng và laptop nổi bật"
      className="relative mx-auto max-w-7xl px-2.5 sm:px-6 pt-5 sm:pt-8 pb-2"
    >

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_CYBER }}
        className="hud-frame hud-chamfer hud-focal relative p-4 sm:p-7 lg:p-9 grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10"
      >
        {/* ───── LEFT: Clean, Bold Cyberpunk Minimalism ───── */}
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.05, ease: EASE_CYBER }}
          className="lg:col-span-5 flex flex-col items-start space-y-5 min-w-0"
        >
          <div
            className="inline-flex p-[1px] bg-gradient-to-r from-cyan-400 via-teal-400 to-amber-400/80 shadow-[0_0_24px_rgba(37,244,238,0.28)]"
            style={{
              clipPath:
                "polygon(0 0, calc(100% - 11px) 0, 100% 11px, 100% 100%, 0 100%)",
            }}
          >
            <div
              className="inline-flex items-center gap-2 bg-[var(--bg)] px-3.5 py-1.5 font-hud text-[11px] font-extrabold uppercase tracking-widest text-[var(--cyan)]"
              style={{
                clipPath:
                  "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)",
              }}
            >
              <NeonPulseBeacon colorClass="bg-emerald-400" />
              <span>
                <strong className="text-[var(--amber)]">{stats.availableCount}</strong>{" "}
                Máy Sẵn Kho
              </span>
            </div>
          </div>

          <h1 className="text-[28px] leading-[1.12] sm:text-4xl lg:text-[46px] lg:leading-[1.08] font-extrabold tracking-tight hud-gradient-text hud-neon-text">
            {setting.tagline}
          </h1>

          <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--muted)] max-w-md">
            Laptop tuyển chọn nguyên zin tại{" "}
            <strong className="text-[var(--text)] font-semibold">
              {setting.storeName}
            </strong>
            . Kiểm tra 15 bước, bao test 7 ngày, nhận máy ưng ý mới thanh toán.
          </p>

          <div className="flex w-full sm:w-auto flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            {/* Primary Frosted Amber Glass Button */}
            <Link
              href="/laptop"
              className="liquid-glass-pill-gold hud-chamfer-sm group inline-flex h-11 items-center justify-center gap-2 px-6 font-hud text-xs font-extrabold uppercase tracking-wider active:scale-[0.98] transition-all"
            >
              <span>Khám phá kho máy</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>

            {/* Secondary Frosted Cyber Glass Phone Button */}
            <a
              href={phoneHref}
              className="liquid-glass-pill hud-chamfer-sm group inline-flex h-11 items-center justify-center gap-2 border-[var(--cyan-border)] px-5 font-hud text-xs font-bold tracking-wider text-[var(--text)] hover:text-[var(--cyan)] active:scale-[0.98] transition-all"
            >
              <Phone className="h-3.5 w-3.5 text-[var(--amber)]" />
              <span>{setting.phone}</span>
            </a>
          </div>

          {/* Quick Category Shortcuts directly in Hero */}
          {quickCategories.length > 0 && (
            <div className="w-full pt-1">
              <div className="mb-2 font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Chọn nhanh theo nhu cầu
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible">
                {quickCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/laptop?category=${encodeURIComponent(cat.slug)}`}
                    className="liquid-glass-pill inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1 font-hud text-[11px] font-semibold text-[var(--text)] hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-colors"
                  >
                    <span>{cat.name}</span>
                    <span className="rounded-full bg-[var(--cyan-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--cyan)]">
                      {cat.count}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* ───── RIGHT: Flagship Cinema Showcase + Featured Dock ───── */}
        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: EASE_CYBER }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="lg:col-span-7 min-w-0 space-y-3"
        >
          {/* Aggressive Gaming Mecha Chamfered Frame */}
          <div
            className="relative bg-gradient-to-br from-cyan-400/70 via-indigo-500/35 to-amber-400/70 p-[1.5px] shadow-[0_24px_65px_rgba(2,8,23,0.6),0_0_28px_rgba(37,244,238,0.16)]"
            style={{
              clipPath:
                "polygon(20px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 20px), calc(100% - 20px) 100%, 8px 100%, 0 calc(100% - 8px), 0 20px)",
            }}
          >
            {/* Tactical Corner Accent Lines */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-30 h-5 w-5 border-l-2 border-t-2 border-cyan-300"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-0 z-30 h-5 w-5 border-r-2 border-b-2 border-amber-300"
            />

            <div
              className="relative overflow-hidden bg-[var(--bg)]"
              style={{
                clipPath:
                  "polygon(19px 0, calc(100% - 7px) 0, 100% 7px, 100% calc(100% - 19px), calc(100% - 19px) 100%, 7px 100%, 0 calc(100% - 7px), 0 19px)",
              }}
            >
              {/* Photo Area */}
              <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-black/50">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeLaptop ? activeLaptop.id : "hero-static"}
                    initial={{ opacity: 0.25, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.25 }}
                    transition={{ duration: 0.38, ease: EASE_CYBER }}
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

                {/* Desktop Cinema Vignette (bottom-only so top of photo stays razor-sharp) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none hidden sm:block absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-transparent"
                />

                {/* Top Floating Tactical Badges */}
                {activeLaptop && (
                  <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <span className="hud-chamfer-sm inline-flex items-center gap-1.5 border border-cyan-400/55 bg-slate-950/85 px-3 py-1 font-hud text-[10px] font-extrabold uppercase tracking-widest text-cyan-300 backdrop-blur-md">
                      <Sparkles className="h-3 w-3 text-amber-300" />
                      {activeLaptop.brand} //{" "}
                      {activeLaptop.status === "SOLD" ? "ĐÃ BÁN" : "SẴN KHO"}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {pricing.pct > 0 && (
                        <span className="hud-chamfer-sm bg-rose-500 px-2.5 py-0.5 font-hud text-[10px] font-black text-white shadow">
                          -{pricing.pct}%
                        </span>
                      )}
                      {total > 1 && (
                        <span className="hud-chamfer-sm border border-cyan-400/35 bg-slate-950/80 px-2.5 py-0.5 font-hud text-[10px] font-bold text-white/95 backdrop-blur-md">
                          {String(safeIdx + 1).padStart(2, "0")}/
                          {String(total).padStart(2, "0")}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Minimalist Frosted Glass Prev / Next Controls */}
                {total > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={prevSlide}
                      aria-label="Laptop nổi bật trước"
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-slate-950/50 text-white/90 backdrop-blur-md hover:border-cyan-400/70 hover:bg-slate-950/80 hover:text-cyan-300 transition-all cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={nextSlide}
                      aria-label="Laptop nổi bật tiếp theo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-slate-950/50 text-white/90 backdrop-blur-md hover:border-cyan-400/70 hover:bg-slate-950/80 hover:text-cyan-300 transition-all cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}

                {/* Desktop Floating Product Info Bar (Over Cinema Vignette) */}
                {activeLaptop && (
                  <Link
                    href={`/laptop/${activeLaptop.slug}`}
                    className="hidden sm:flex group absolute inset-x-0 bottom-0 z-10 items-end justify-between gap-4 p-5"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <h2 className="text-lg lg:text-xl font-extrabold text-white leading-snug line-clamp-1 group-hover:text-cyan-300 transition-colors drop-shadow">
                        {activeLaptop.title}
                      </h2>
                      {specChips.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {specChips.map((spec, idx) => (
                            <span
                              key={idx}
                              className="hud-chamfer-sm border border-cyan-400/35 bg-slate-950/80 px-2.5 py-0.5 font-hud text-[10.5px] font-bold text-slate-100 backdrop-blur-md"
                            >
                              {spec}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      {pricing.hasOrig && activeLaptop.originalPrice && (
                        <div className="text-[11px] text-white/60 line-through">
                          {formatVnd(activeLaptop.originalPrice)}
                        </div>
                      )}
                      <div className="font-hud text-xl lg:text-2xl font-black text-[#ffd166] drop-shadow">
                        {formatVnd(activeLaptop.price)}
                      </div>
                    </div>
                  </Link>
                )}

                {/* Autoplay Laser Progress */}
                {total > 1 && (
                  <div className="absolute inset-x-0 bottom-0 z-20 h-[2px] bg-white/10">
                    <motion.div
                      key={`${safeIdx}-${isPaused}`}
                      initial={{ width: "0%" }}
                      animate={{ width: isPaused ? "0%" : "100%" }}
                      transition={{
                        duration: isPaused ? 0 : AUTOPLAY_MS / 1000,
                        ease: "linear",
                      }}
                      className="h-full bg-gradient-to-r from-[var(--cyan)] to-[var(--amber)]"
                    />
                  </div>
                )}
              </div>

              {/* Mobile Info Bar (Cleanly below photo so image & arrows are never blocked) */}
              {activeLaptop && (
                <Link
                  href={`/laptop/${activeLaptop.slug}`}
                  className="sm:hidden block border-t border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2"
                >
                  <h2 className="text-sm font-extrabold text-[var(--text)] line-clamp-1">
                    {activeLaptop.title}
                  </h2>
                  {specChips.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {specChips.map((spec, idx) => (
                        <span
                          key={idx}
                          className="hud-chamfer-sm border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 font-hud text-[10px] font-semibold text-[var(--text)]"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-baseline gap-2 pt-0.5">
                    <span className="cyber-price-gradient font-hud text-lg font-black">
                      {formatVnd(activeLaptop.price)}
                    </span>
                    {pricing.hasOrig && activeLaptop.originalPrice && (
                      <span className="text-[11px] text-[var(--muted)] line-through">
                        {formatVnd(activeLaptop.originalPrice)}
                      </span>
                    )}
                  </div>
                </Link>
              )}
            </div>
          </div>

          {/* Aggressive Gaming Mecha Selector Deck (Horizontal snap strip on mobile to keep Flash Sale above the fold, 2-col grid on sm+) */}
          {total > 1 && (
            <div
              role="tablist"
              aria-label="Chọn máy nổi bật"
              className="flex gap-2 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1 sm:grid sm:grid-cols-2 sm:gap-2.5 sm:overflow-visible sm:pb-0"
            >
              {showcaseList.map((item, idx) => {
                const isActive = idx === safeIdx;
                const miniCpu = getShortCpu(item.cpu);
                const miniGpu = getShortGpu(item.gpu);
                const miniRam = getShortRam(item.ram);
                const miniSsd = getShortSsd(item.ssd);
                const miniSpec = [
                  miniCpu,
                  miniGpu,
                  [miniRam, miniSsd].filter(Boolean).join("/"),
                ]
                  .filter(Boolean)
                  .join(" • ");

                return (
                  <div
                    key={item.id}
                    className={`w-[248px] shrink-0 snap-start sm:w-full p-[1px] transition-all ${
                      isActive
                        ? "bg-gradient-to-r from-cyan-400 via-teal-400 to-amber-400 shadow-[0_0_22px_rgba(37,244,238,0.22)]"
                        : "bg-[var(--border)] hover:bg-cyan-400/50"
                    }`}
                    style={{
                      clipPath:
                        "polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)",
                    }}
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveIdx(idx)}
                      title={item.title}
                      className={`group relative flex h-full w-full items-center gap-2.5 px-2.5 py-2 text-left transition-colors cursor-pointer min-w-0 ${
                        isActive
                          ? "bg-[var(--bg)]"
                          : "bg-[var(--surface)] opacity-85 hover:opacity-100"
                      }`}
                      style={{
                        clipPath:
                          "polygon(11px 0, 100% 0, 100% calc(100% - 11px), calc(100% - 11px) 100%, 0 100%, 0 11px)",
                      }}
                    >
                      {/* Thumbnail with index tag */}
                      <div
                        className="relative h-12 w-16 shrink-0 overflow-hidden bg-black/50"
                        style={{
                          clipPath:
                            "polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)",
                        }}
                      >
                        <SmartMedia
                          src={item.coverImageUrl}
                          alt={item.title}
                          placeholderColor={item.placeholderColor}
                          compact
                          className="h-full w-full"
                        />
                        <span
                          className={`absolute left-0 top-0 px-1 py-0.5 font-hud text-[8.5px] font-black leading-none ${
                            isActive
                              ? "bg-cyan-400 text-slate-950"
                              : "bg-slate-950/85 text-white/85"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      </div>

                      {/* Name + Price + Spec Telemetry */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p
                            className={`truncate text-[11.5px] font-extrabold ${
                              isActive
                                ? "text-[var(--cyan)]"
                                : "text-[var(--text)] group-hover:text-[var(--cyan)]"
                            }`}
                          >
                            {item.modelCode || item.title}
                          </p>
                          <span className="shrink-0 font-hud text-[11px] font-black text-[var(--amber)]">
                            {formatVnd(item.price)}
                          </span>
                        </div>
                        {miniSpec && (
                          <p className="truncate font-hud text-[9.5px] font-semibold text-[var(--muted)]">
                            {miniSpec}
                          </p>
                        )}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </motion.div>
    </section>
  );
}
