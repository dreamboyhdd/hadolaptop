"use client";

import React, { useEffect, useRef, useState } from "react";
import { formatVnd } from "@/lib/format";
import { useStore } from "./StoreProvider";

export interface LaptopSectionNavItem {
  id: string;
  label: string;
  shortLabel?: string;
}

interface LaptopSectionNavProps {
  items: LaptopSectionNavItem[];
  productTitle: string;
  activePrice: number;
}

/**
 * Thanh điều hướng chuyển nhanh giữa các mục trên trang chi tiết laptop:
 * - Tự động sticky ngay dưới SiteHeader khi cuộn xuống (56px mobile / 102px desktop)
 * - Scroll-spy tự đánh dấu mục khách đang đọc & tự cuộn tab active vào giữa trên mobile hẹp
 * - Mobile (< sm) dùng nhãn gọn để hiện đầy đủ tất cả các nút mà không bị khuất/cắt chữ
 * - Khi ghim (pinned) tự hiện thêm tên máy gọn + giá bán ở mép phải (Desktop lg+)
 */
export function LaptopSectionNav({
  items,
  productTitle,
  activePrice,
}: LaptopSectionNavProps) {
  const { theme } = useStore();
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [activeId, setActiveId] = useState<string>(items[0]?.id || "");
  const [isPinned, setIsPinned] = useState(false);

  // Auto-center the active tab inside the horizontal scroller on very narrow viewports
  useEffect(() => {
    const activeEl = tabRefs.current[activeId];
    const scroller = scrollerRef.current;
    if (!activeEl || !scroller) return;
    if (scroller.scrollWidth <= scroller.clientWidth + 2) return;
    const targetLeft =
      activeEl.offsetLeft - scroller.clientWidth / 2 + activeEl.clientWidth / 2;
    scroller.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: "smooth",
    });
  }, [activeId]);

  // Track pinned state via lightweight sentinel above the sticky bar
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const checkPinned = () => {
      const topThreshold = window.innerWidth >= 768 ? 105 : 58;
      const rect = sentinel.getBoundingClientRect();
      setIsPinned(rect.top < topThreshold);
    };

    checkPinned();
    window.addEventListener("scroll", checkPinned, { passive: true });
    window.addEventListener("resize", checkPinned, { passive: true });
    return () => {
      window.removeEventListener("scroll", checkPinned);
      window.removeEventListener("resize", checkPinned);
    };
  }, []);

  // Scroll-spy: highlight the section currently nearest the top reading line
  useEffect(() => {
    if (items.length === 0) return;

    let rafId = 0;
    const updateActive = () => {
      rafId = 0;
      const isDesktop = window.innerWidth >= 1024;
      const offset = window.innerWidth >= 768 ? 195 : 145;
      let bestId = items[0].id;
      let bestTop = -Infinity;

      for (const item of items) {
        // On lg+ desktop, #thong-so-ky-thuat is sticky alongside the left column,
        // so let the scrolling vertical sections drive scroll-spy once reached.
        if (isDesktop && item.id === "thong-so-ky-thuat") continue;
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= offset && rect.top > bestTop) {
          bestTop = rect.top;
          bestId = item.id;
        }
      }
      setActiveId(bestId);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateActive);
      }
    };

    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [items]);

  const handleJump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    setActiveId(id);
    const offset = window.innerWidth >= 768 ? 168 : 122;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${id}`);
    }
  };

  return (
    <>
      <div ref={sentinelRef} aria-hidden="true" className="h-px w-full -mb-px" />
      <nav
        aria-label="Chuyển nhanh mục chi tiết sản phẩm"
        className={`sticky top-[56px] md:top-[102px] z-30 flex items-center justify-between gap-2 sm:gap-3 px-2 sm:px-3 py-1.5 transition-all duration-200 backdrop-blur-2xl ${
          isPinned
            ? theme === "light"
              ? "rounded-b-2xl rounded-t-none bg-white/[0.97] border-x border-b border-sky-500/25 shadow-[0_12px_30px_rgba(15,23,42,0.12)]"
              : "rounded-b-2xl rounded-t-none bg-[#091124]/[0.96] border-x border-b border-cyan-400/30 shadow-[0_14px_36px_rgba(0,0,0,0.6)]"
            : "liquid-glass rounded-2xl"
        }`}
      >
        <div
          ref={scrollerRef}
          className="flex flex-1 sm:flex-initial items-center justify-between sm:justify-start gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar py-0.5 min-w-0"
        >
          {items.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                ref={(el) => {
                  tabRefs.current[item.id] = el;
                }}
                href={`#${item.id}`}
                onClick={(e) => handleJump(e, item.id)}
                aria-current={isActive ? "location" : undefined}
                className={`inline-flex h-8 shrink-0 items-center justify-center rounded-full border px-2 sm:px-3.5 font-hud text-[11px] sm:text-xs transition-all duration-150 whitespace-nowrap ${
                  isActive
                    ? theme === "light"
                      ? "border-sky-600 bg-sky-600 font-bold text-white"
                      : "border-cyan-400/55 bg-cyan-500/18 font-bold text-cyan-200"
                    : theme === "light"
                      ? "border-transparent font-semibold text-slate-600 hover:border-slate-900/10 hover:bg-slate-900/[0.05] hover:text-slate-950"
                      : "border-transparent font-semibold text-slate-300/90 hover:border-white/10 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {item.shortLabel ? (
                  <>
                    <span className="sm:hidden">{item.shortLabel}</span>
                    <span className="hidden sm:inline">{item.label}</span>
                  </>
                ) : (
                  item.label
                )}
              </a>
            );
          })}
        </div>

        {/* Compact product context shown only when pinned on desktop */}
        {isPinned && (
          <div className="hidden lg:flex items-center gap-2.5 shrink-0 border-l border-[var(--border)] pl-3 max-w-[340px]">
            <span className="truncate text-xs font-semibold text-[var(--text)]">
              {productTitle}
            </span>
            <span className="shrink-0 font-hud text-xs font-extrabold text-[var(--amber)]">
              {formatVnd(activePrice)}
            </span>
          </div>
        )}
      </nav>
    </>
  );
}
