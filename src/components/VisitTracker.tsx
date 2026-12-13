"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function VisitTracker() {
  const pathname = usePathname() || "/";
  const lastSentRef = useRef<{ path: string; at: number } | null>(null);

  useEffect(() => {
    if (pathname.startsWith("/admin") || pathname.startsWith("/api")) {
      return;
    }

    const now = Date.now();
    if (
      lastSentRef.current &&
      lastSentRef.current.path === pathname &&
      now - lastSentRef.current.at < 10_000
    ) {
      return;
    }
    lastSentRef.current = { path: pathname, at: now };

    const controller = new AbortController();
    fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: pathname,
        referrer: typeof document !== "undefined" ? document.referrer || "" : "",
      }),
      keepalive: true,
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.stats && typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("tb:visit-stats", { detail: data.stats })
          );
        }
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [pathname]);

  return null;
}
