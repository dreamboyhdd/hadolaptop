"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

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
    }, 180);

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
        startNavigation();
      } catch {
        // ignore invalid URL
      }
    };

    const handlePopState = () => {
      startNavigation();
    };

    document.addEventListener("click", handleClick, { capture: true });
    window.addEventListener("popstate", handlePopState);
    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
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
        className="fixed inset-x-0 top-0 z-[9999] h-[3px] pointer-events-none bg-transparent"
      >
        <div
          className="h-full bg-gradient-to-r from-[var(--cyan)] via-purple-400 to-[var(--amber)] shadow-[0_0_14px_rgba(37,244,238,0.85)] transition-all duration-200 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {showPill && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[9998] pointer-events-none inline-flex items-center gap-2 rounded-full border border-cyan-400/55 bg-[var(--surface)]/95 px-4 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] shadow-[0_6px_24px_rgba(6,16,31,0.65)] backdrop-blur-md"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--amber)]" />
          <span>Đang chuyển trang...</span>
        </div>
      )}
    </>
  );
}
