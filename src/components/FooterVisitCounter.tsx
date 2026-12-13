"use client";

import React, { useEffect, useState } from "react";
import { Eye, Globe2, Users } from "lucide-react";

interface VisitStatsState {
  totalViews: number;
  todayViews: number;
  uniqueVisitors: number;
  onlineNow: number;
}

export function FooterVisitCounter() {
  const [stats, setStats] = useState<VisitStatsState | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/analytics/visit", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.stats) {
          setStats(d.stats);
        }
      })
      .catch(() => undefined);

    const onUpdated = (evt: Event) => {
      const detail = (evt as CustomEvent<VisitStatsState>).detail;
      if (detail) setStats(detail);
    };
    window.addEventListener("tb:visit-stats", onUpdated);

    return () => {
      active = false;
      window.removeEventListener("tb:visit-stats", onUpdated);
    };
  }, []);

  if (!stats) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[var(--muted)]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)]/60 px-2.5 py-1">
          <Eye className="h-3 w-3 text-[var(--cyan)]" />
          Đang tải thống kê...
        </span>
      </div>
    );
  }

  return (
    <div
      aria-label="Thống kê lượt truy cập website"
      className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px]"
    >
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1 font-hud text-[var(--teal)]">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
        Đang online: <strong>{Math.max(1, stats.onlineNow).toLocaleString("vi-VN")}</strong>
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)]/70 px-2.5 py-1 font-hud text-[var(--text)]">
        <Users className="h-3 w-3 text-[var(--amber)]" />
        Hôm nay: <strong className="text-[var(--amber)]">{stats.todayViews.toLocaleString("vi-VN")}</strong>
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 font-hud text-[var(--cyan)]">
        <Globe2 className="h-3 w-3" />
        Tổng truy cập: <strong>{stats.totalViews.toLocaleString("vi-VN")}</strong>
      </span>
    </div>
  );
}
