"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Top Cyberpunk Neon Progress Bar + delayed floating status badge during App Router navigation.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);
  const [showPill, setShowPill] = useState(false);
  const [progress, setProgress] = useState(0);

  const pillTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rampTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (pillTimerRef.current) clearTimeout(pillTimerRef.current);
    if (rampTimerRef.current) clearInterval(rampTimerRef.current);
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    pillTimerRef.current = null;
    rampTimerRef.current = null;
    safetyTimerRef.current = null;
  };

  const finishNavigation = () => {
    clearTimers();
    setProgress(100);
    setShowPill(false);
    setTimeout(() => {
      setNavigating(false);
      setProgress(0);
    }, 180);
  };

  const startNavigation = () => {
    clearTimers();
    setNavigating(true);
    setProgress(22);

    pillTimerRef.current = setTimeout(() => {
      setShowPill(true);
    }, 450);

    rampTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = prev < 55 ? 8 : prev < 75 ? 4 : 1.5;
        return Math.min(88, prev + step);
      });
    }, 160);

    // Failsafe so bar never remains stuck if navigation is aborted or same URL
    safetyTimerRef.current = setTimeout(() => {
      finishNavigation();
    }, 8000);
  };

  // Complete navigation whenever route URL updates
  useEffect(() => {
    if (navigating) {
      finishNavigation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  // Intercept internal Link clicks
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const innerInteractive = target?.closest(
        "button, [role='button'], input, select, textarea"
      );
      if (innerInteractive && anchor.contains(innerInteractive)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") || "";
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("tel:") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("javascript:")
      ) {
        return;
      }

      try {
        const dest = new URL(anchor.href, window.location.href);
        if (dest.origin !== window.location.origin) return;
        const currentFull = `${window.location.pathname}${window.location.search}`;
        const destFull = `${dest.pathname}${dest.search}`;
        if (currentFull === destFull) return;
        // Skip global route loader for instant in-page catalog filter updates
        if (window.location.pathname === "/laptop" && dest.pathname === "/laptop") {
          return;
        }
        startNavigation();
      } catch {
        // ignore invalid URL
      }
    };

    const handlePopState = () => {
      if (window.location.pathname === "/laptop") return;
      startNavigation();
    };

    document.addEventListener("click", handleClick);
    window.addEventListener("popstate", handlePopState);
    return () => {
      document.removeEventListener("click", handleClick);
      window.removeEventListener("popstate", handlePopState);
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!navigating) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="on-dark-bg fixed inset-x-0 top-0 z-[9999] h-[2.5px] pointer-events-none bg-transparent"
      >
        <div
          className="relative h-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-teal-300 shadow-[0_0_12px_rgba(56,189,248,0.8)] transition-[width] duration-200 ease-out"
          style={{ width: `${progress}%` }}
        >
          <span className="absolute right-0 top-1/2 h-2 w-8 -translate-y-1/2 rounded-full bg-white/80 blur-[3px]" />
        </div>
      </div>

      {showPill && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Đang chuyển trang"
          className="on-dark-bg fixed inset-0 z-[9998] flex items-center justify-center bg-[#050811]/55 backdrop-blur-[2px] transition-opacity duration-150"
        >
          <span className="relative flex h-11 w-11 items-center justify-center">
            <span
              className="on-dark-bg absolute inset-0 rounded-full border-[2.5px] animate-spin drop-shadow-[0_0_10px_rgba(56,189,248,0.75)]"
              style={{
                borderColor: "rgba(56, 189, 248, 0.2)",
                borderTopColor: "#38bdf8",
                borderRightColor: "#818cf8",
              }}
            />
            <span
              className="on-dark-bg h-6 w-6 rounded-full border-2 animate-[spin_0.75s_linear_infinite_reverse]"
              style={{
                borderColor: "transparent",
                borderBottomColor: "rgba(94, 234, 212, 0.88)",
              }}
            />
          </span>
        </div>
      )}
    </>
  );
}
