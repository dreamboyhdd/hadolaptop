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
 * - Mobile (< sm): Grid chia đều auto-cols-fr cố định (không trượt ngang, không nhảy chữ, hiện đủ 100% cả 5 mục kể cả màn 360px)
 * - Desktop (sm+): Tab gọn nhẹ với vạch sáng đáy cố định font-weight (không dịch chuyển layout khi đổi tab active)
 * - Tự động sticky bám khít mép dưới SiteHeader khi cuộn xuống & tự hiện tên máy + giá bên phải (lg+)
 */
export function LaptopSectionNav({
  items,
  productTitle,
  activePrice,
}: LaptopSectionNavProps) {
  const { theme } = useStore();
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [activeId, setActiveId] = useState<string>(items[0]?.id || "");
  const [isPinned, setIsPinned] = useState(false);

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
    const offset = window.innerWidth >= 768 ? 164 : 114;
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
        className={`sticky top-[56px] md:top-[102px] z-30 flex items-center justify-between gap-3 px-1.5 sm:px-3 transition-all duration-200 backdrop-blur-2xl ${
          isPinned
            ? theme === "light"
              ? "rounded-b-2xl rounded-t-none bg-white/[0.97] border-x border-b border-sky-500/25 shadow-[0_12px_30px_rgba(15,23,42,0.12)]"
              : "rounded-b-2xl rounded-t-none bg-[#091124]/[0.96] border-x border-b border-cyan-400/30 shadow-[0_14px_36px_rgba(0,0,0,0.6)]"
            : "liquid-glass rounded-2xl"
        }`}
      >
        {/* Mobile (< sm): locked equal-width grid (zero sideways scrolling or jitter); Desktop (sm+): clean inline tabs */}
        <div className="grid w-full sm:w-auto grid-flow-col auto-cols-fr sm:flex sm:items-center sm:gap-1 min-w-0">
          {items.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleJump(e, item.id)}
                aria-current={isActive ? "location" : undefined}
                className={`relative flex h-10 sm:h-11 items-center justify-center px-1 sm:px-3.5 font-hud text-[11px] sm:text-xs font-semibold tracking-tight whitespace-nowrap transition-colors duration-150 ${
                  isActive
                    ? theme === "light"
                      ? "text-sky-700"
                      : "text-cyan-300"
                    : theme === "light"
                      ? "text-slate-600 hover:text-slate-950"
                      : "text-slate-300/85 hover:text-white"
                }`}
              >
                <span className="truncate">
                  {item.shortLabel ? (
                    <>
                      <span className="sm:hidden">{item.shortLabel}</span>
                      <span className="hidden sm:inline">{item.label}</span>
                    </>
                  ) : (
                    item.label
                  )}
                </span>

                {/* Crisp fixed bottom indicator — zero box-width shift */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-1.5 sm:inset-x-2.5 bottom-0 h-[2.5px] rounded-full transition-opacity duration-150 ${
                    isActive
                      ? theme === "light"
                        ? "opacity-100 bg-sky-600"
                        : "opacity-100 bg-gradient-to-r from-[var(--cyan)] via-cyan-300 to-indigo-400 shadow-[0_0_8px_rgba(37,244,238,0.65)]"
                      : "opacity-0"
                  }`}
                />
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
