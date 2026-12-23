"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Bell,
  CalendarClock,
  MessageCircle,
  RefreshCw,
  Repeat,
  ShoppingBag,
  Star,
  X,
} from "lucide-react";
import { formatDateTimeVi } from "@/lib/format";

export interface AdminNotificationItem {
  id: string;
  type: "order" | "visit" | "tradein" | "appointment" | "chat" | "review";
  title: string;
  description: string;
  targetTab: "orders" | "analytics" | "tradein" | "appointments" | "chat" | "reviews";
  badgeText: string;
  createdAt: string;
}

interface AdminNotificationsSummary {
  newOrdersCount: number;
  todayVisitsCount: number;
  onlineNow: number;
  pendingTradeInsCount: number;
  pendingAppointmentsCount: number;
  chatUnreadCount: number;
  actionRequiredCount: number;
}

type FilterType = "all" | "order" | "visit" | "chat" | "tradein" | "review";

const SEEN_AT_STORAGE_KEY = "tb_admin_notif_seen_at_v1";

export function AdminNotificationsBell({
  onNavigateTab,
  refreshSignal = 0,
}: {
  onNavigateTab: (
    tab: "orders" | "analytics" | "tradein" | "appointments" | "chat" | "reviews"
  ) => void;
  refreshSignal?: number;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<FilterType>("all");
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [summary, setSummary] = useState<AdminNotificationsSummary>({
    newOrdersCount: 0,
    todayVisitsCount: 0,
    onlineNow: 0,
    pendingTradeInsCount: 0,
    pendingAppointmentsCount: 0,
    chatUnreadCount: 0,
    actionRequiredCount: 0,
  });
  const [seenAtMs, setSeenAtMs] = useState<number>(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(SEEN_AT_STORAGE_KEY) || "0");
      if (Number.isFinite(saved)) setSeenAtMs(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  const fetchNotifications = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/admin/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.summary) setSummary(data.summary);
      if (Array.isArray(data.items)) setItems(data.items);
    } catch {
      // ignore network error
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(true);
    const interval = setInterval(() => {
      fetchNotifications(true);
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    if (refreshSignal > 0) {
      fetchNotifications(true);
    }
  }, [refreshSignal, fetchNotifications]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const unseenCount = useMemo(() => {
    const newItemsCount = items.filter(
      (it) => new Date(it.createdAt).getTime() > seenAtMs
    ).length;
    return Math.max(newItemsCount, summary.actionRequiredCount);
  }, [items, seenAtMs, summary.actionRequiredCount]);

  const handleToggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        const now = Date.now();
        setSeenAtMs(now);
        try {
          localStorage.setItem(SEEN_AT_STORAGE_KEY, String(now));
        } catch {
          // ignore
        }
        fetchNotifications(false);
      }
      return next;
    });
  };

  const filteredItems = useMemo(() => {
    if (filter === "all") return items;
    if (filter === "tradein") {
      return items.filter(
        (it) => it.type === "tradein" || it.type === "appointment"
      );
    }
    return items.filter((it) => it.type === filter);
  }, [items, filter]);

  const renderIcon = (type: AdminNotificationItem["type"]) => {
    switch (type) {
      case "order":
        return <ShoppingBag className="h-4 w-4 text-[var(--amber)]" />;
      case "visit":
        return <Activity className="h-4 w-4 text-[var(--cyan)]" />;
      case "chat":
        return <MessageCircle className="h-4 w-4 text-emerald-400" />;
      case "tradein":
        return <Repeat className="h-4 w-4 text-purple-400" />;
      case "appointment":
        return <CalendarClock className="h-4 w-4 text-sky-400" />;
      case "review":
        return <Star className="h-4 w-4 text-yellow-400" />;
    }
  };

  const jumpTo = (
    tab: "orders" | "analytics" | "tradein" | "appointments" | "chat" | "reviews"
  ) => {
    setOpen(false);
    onNavigateTab(tab);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-label="Thông báo hoạt động người dùng"
        aria-expanded={open}
        title="Thông báo đơn hàng, truy cập, chat & yêu cầu mới"
        className={`relative flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
          open
            ? "border-[var(--cyan)] bg-cyan-500/15 text-[var(--cyan)]"
            : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--amber)] hover:border-[var(--cyan)]"
        }`}
      >
        <Bell className="h-4 w-4" />
        {unseenCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[17px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow">
            {unseenCount > 99 ? "99+" : unseenCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Trung tâm thông báo Admin"
          className="liquid-glass-elevated fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[440px] rounded-2xl border border-cyan-400/35 p-3.5 z-50"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--amber)]" />
              <span className="font-hud text-xs font-bold uppercase tracking-wide text-[var(--text)]">
                Hoạt động người dùng
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => fetchNotifications(false)}
                disabled={loading}
                aria-label="Tải lại thông báo"
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 text-[11px] font-semibold text-[var(--muted)] hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-colors"
              >
                <RefreshCw
                  className={`h-3 w-3 ${loading ? "animate-spin" : ""}`}
                />
                <span>Làm mới</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng thông báo"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Summary KPI Grid */}
          <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => jumpTo("orders")}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2 text-left hover:border-[var(--amber)] transition-colors"
            >
              <div className="text-[10px] text-[var(--muted)]">
                Đơn mới
              </div>
              <div className="mt-0.5 font-hud text-sm font-extrabold text-[var(--amber)]">
                {summary.newOrdersCount}
              </div>
            </button>
            <button
              type="button"
              onClick={() => jumpTo("analytics")}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2 text-left hover:border-[var(--cyan)] transition-colors"
            >
              <div className="text-[10px] text-[var(--muted)]">
                Online / Hôm nay
              </div>
              <div className="mt-0.5 font-hud text-sm font-extrabold text-[var(--cyan)]">
                {summary.onlineNow} / {summary.todayVisitsCount}
              </div>
            </button>
            <button
              type="button"
              onClick={() => jumpTo("chat")}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2 text-left hover:border-emerald-400 transition-colors"
            >
              <div className="text-[10px] text-[var(--muted)]">
                Chat chờ
              </div>
              <div className="mt-0.5 font-hud text-sm font-extrabold text-emerald-400">
                {summary.chatUnreadCount}
              </div>
            </button>
            <button
              type="button"
              onClick={() => jumpTo("tradein")}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2 text-left hover:border-purple-400 transition-colors"
            >
              <div className="text-[10px] text-[var(--muted)]">
                Thu cũ &amp; Lịch
              </div>
              <div className="mt-0.5 font-hud text-sm font-extrabold text-purple-400">
                {summary.pendingTradeInsCount + summary.pendingAppointmentsCount}
              </div>
            </button>
          </div>

          {/* Filter Pills */}
          <div className="mt-2.5 flex flex-wrap gap-1">
            {(
              [
                { key: "all", label: "Tất cả" },
                { key: "order", label: "Đơn hàng" },
                { key: "visit", label: "Truy cập" },
                { key: "chat", label: "Live Chat" },
                { key: "tradein", label: "Thu cũ / Lịch" },
                { key: "review", label: "Đánh giá" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  filter === f.key
                    ? "bg-cyan-500/20 text-[var(--cyan)] border border-cyan-400/50"
                    : "bg-[var(--surface-2)] text-[var(--muted)] border border-[var(--border)] hover:text-[var(--text)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Feed List */}
          <div className="mt-2.5 max-h-[52vh] overflow-y-auto space-y-1.5 pr-0.5">
            {filteredItems.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--muted)]">
                Chưa có hoạt động mới trong mục này.
              </div>
            ) : (
              filteredItems.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => jumpTo(it.targetTab)}
                  className="w-full flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-left hover:border-[var(--cyan)] transition-colors"
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)]">
                    {renderIcon(it.type)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--text)] truncate">
                        {it.title}
                      </span>
                      <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--cyan)]">
                        {it.badgeText}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--muted)] line-clamp-1">
                      {it.description}
                    </p>
                    <div className="mt-1 text-[10px] text-[var(--muted)]">
                      {formatDateTimeVi(it.createdAt)}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
