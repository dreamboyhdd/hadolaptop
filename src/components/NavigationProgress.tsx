"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Non-blocking Top Cyberpunk Neon Progress Bar during App Router navigation.
 * Avoids listening to `popstate` (which races with Next.js Router Cache restores on Back/Forward)
 * and never blocks the screen with a full-screen overlay.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);
  const [progress, setProgress] = useState(0);

  const navigatingRef = useRef(false);
  const rampTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (rampTimerRef.current) clearInterval(rampTimerRef.current);
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    rampTimerRef.current = null;
    safetyTimerRef.current = null;
    hideTimerRef.current = null;
  };

  const finishNavigation = () => {
    clearTimers();
    if (!navigatingRef.current) return;
    navigatingRef.current = false;
    setProgress(100);
    hideTimerRef.current = setTimeout(() => {
      setNavigating(false);
      setProgress(0);
    }, 150);
  };

  const startNavigation = () => {
    clearTimers();
    navigatingRef.current = true;
    setNavigating(true);
    setProgress(28);

    rampTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = prev < 55 ? 8 : prev < 75 ? 4 : 1.5;
        return Math.min(88, prev + step);
      });
    }, 150);

    // Failsafe so the top bar never stays visible if navigation is cancelled or instant
    safetyTimerRef.current = setTimeout(() => {
      finishNavigation();
    }, 3500);
  };

  // Complete navigation whenever route URL updates
  useEffect(() => {
    if (navigatingRef.current) {
      finishNavigation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  // Intercept internal Link clicks (bubble phase so preventDefault on instant filters is respected)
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

    document.addEventListener("click", handleClick);
    return () => {
      document.removeEventListener("click", handleClick);
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!navigating) return null;

  return (
    <div
      aria-hidden="true"
      className="on-dark-bg fixed inset-x-0 top-0 z-[9999] h-[2.5px] pointer-events-none bg-transparent"
    >
      <div
        className="relative h-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-teal-300 shadow-[0_0_12px_rgba(56,189,248,0.8)] transition-[width] duration-150 ease-out"
        style={{ width: `${progress}%` }}
      >
        <span className="absolute right-0 top-1/2 h-2 w-8 -translate-y-1/2 rounded-full bg-white/80 blur-[3px]" />
      </div>
    </div>
  );
}
