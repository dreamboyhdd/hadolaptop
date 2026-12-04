"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import type { Swiper as SwiperInstance } from "swiper";
import "swiper/css";

import { LaptopCard, type LaptopCardData } from "./LaptopCard";
import { CyberReveal, NeonPulseBeacon } from "./CyberMotion";

interface CategoryShelfProps {
  title: string;
  badgeLabel: string;
  count: number;
  categorySlug: string;
  viewAllHref?: string;
  laptops: LaptopCardData[];
}

export function CategoryShelf({
  title,
  badgeLabel,
  count,
  categorySlug,
  viewAllHref,
  laptops,
}: CategoryShelfProps) {
  const swiperRef = useRef<SwiperInstance | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [navState, setNavState] = useState({
    isBeginning: true,
    isEnd: laptops.length <= 4,
    activePage: 1,
    totalPages: Math.max(1, Math.ceil(Math.min(laptops.length, 12) / 4)),
  });

  const items = laptops.slice(0, 12);
  if (items.length === 0) return null;

  const syncState = (swiper: SwiperInstance) => {
    const progress = Math.min(1, Math.max(0, swiper.progress || 0));
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `translate3d(${progress * 212}%, 0, 0)`;
    }
    const totalSnaps = Math.max(1, swiper.snapGrid?.length || 1);
    const activeSnap = Math.min(totalSnaps, (swiper.snapIndex ?? 0) + 1);

    setNavState((prev) => {
      if (
        prev.isBeginning === swiper.isBeginning &&
        prev.isEnd === swiper.isEnd &&
        prev.activePage === activeSnap &&
        prev.totalPages === totalSnaps
      ) {
        return prev;
      }
      return {
        isBeginning: swiper.isBeginning,
        isEnd: swiper.isEnd,
        activePage: activeSnap,
        totalPages: totalSnaps,
      };
    });
  };

  return (
    <CyberReveal className="mx-auto max-w-7xl px-3 sm:px-6 mt-8 sm:mt-10">
      <section>
        <div className="hud-frame hud-chamfer p-4 sm:p-5">
          {/* Section Header */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <NeonPulseBeacon colorClass="bg-cyan-400" />
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--text)]">
                {title}
              </h2>
              <span className="rounded border border-cyan-400/50 bg-cyan-500/10 px-2.5 py-0.5 font-hud text-[11px] font-bold text-cyan-300">
                {count} {badgeLabel}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {items.length > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => swiperRef.current?.slidePrev()}
                    disabled={navState.isBeginning}
                    aria-label="Trang trước"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-cyan-400 disabled:opacity-35 transition-all"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => swiperRef.current?.slideNext()}
                    disabled={navState.isEnd}
                    aria-label="Trang tiếp theo"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-cyan-400 disabled:opacity-35 transition-all"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
              <Link
                href={viewAllHref || `/laptop?category=${categorySlug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-500/10 px-3.5 py-1.5 font-hud text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/20 transition-colors"
              >
                XEM ĐẦY ĐỦ <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Container-Aware Responsive Swiper Carousel (always shows clean full cards: 1 -> 2 -> 3 -> 4) */}
          <div
            className="relative select-none hud-swiper"
            onDragStart={(e) => e.preventDefault()}
          >
            <Swiper
              modules={[Navigation]}
              onSwiper={(swiper) => {
                swiperRef.current = swiper;
                syncState(swiper);
              }}
              onSlideChange={syncState}
              onProgress={syncState}
              onResize={syncState}
              onBreakpoint={syncState}
              grabCursor
              followFinger
              speed={420}
              threshold={6}
              resistanceRatio={0.65}
              preventClicks
              preventClicksPropagation
              breakpointsBase="container"
              slidesPerView={1.15}
              slidesPerGroup={1}
              spaceBetween={12}
              breakpoints={{
                480: {
                  slidesPerView: 1.45,
                  slidesPerGroup: 1,
                  spaceBetween: 12,
                },
                560: {
                  slidesPerView: 2,
                  slidesPerGroup: 2,
                  spaceBetween: 14,
                },
                820: {
                  slidesPerView: 3,
                  slidesPerGroup: 3,
                  spaceBetween: 16,
                },
                1060: {
                  slidesPerView: 4,
                  slidesPerGroup: 4,
                  spaceBetween: 16,
                },
              }}
              className="!pt-2 !pb-1 !px-1 -mt-2 -mx-1"
            >
              {items.map((laptop) => (
                <SwiperSlide key={laptop.id} className="!h-auto">
                  <LaptopCard laptop={laptop} />
                </SwiperSlide>
              ))}
            </Swiper>
          </div>

          {/* Progress Indicator */}
          {(!navState.isBeginning || !navState.isEnd) && (
            <div className="mt-2 flex items-center gap-3">
              <div className="relative h-1 flex-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  ref={progressBarRef}
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-purple-400 to-[var(--amber)] will-change-transform"
                  style={{
                    width: "32%",
                    transform: "translate3d(0%, 0, 0)",
                  }}
                />
              </div>
              <span className="font-hud text-[10px] text-[var(--muted)] shrink-0">
                {navState.activePage}/{navState.totalPages} • Vuốt xem thêm ({items.length})
              </span>
            </div>
          )}
        </div>
      </section>
    </CyberReveal>
  );
}
