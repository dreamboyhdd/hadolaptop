"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  Eye,
  Flame,
  Laptop,
  MessageCircle,
  Plus,
  Repeat,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { formatDateTimeVi, formatVnd } from "@/lib/format";
import type { AdminNotificationItem } from "./AdminNotificationsBell";

interface OverviewLaptop {
  id: string;
  title: string;
  slug: string;
  price: number;
  status: string;
  featured: boolean;
  flashSalePrice?: number | null;
  flashSaleEndsAt?: Date | string | null;
  coverImageUrl: string | null;
  views: number;
  ordersCount: number;
}

interface OverviewOrder {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  status: string;
  createdAt: Date | string;
}

interface OverviewSlot {
  id: string;
  imageUrl: string | null;
}

interface OverviewSetting {
  storeName: string;
  phone: string;
  cdnProvider: string;
  bankAccountNo?: string;
  telegramBotToken?: string;
  ntfyTopic?: string;
}

interface LiveStats {
  newOrdersCount: number;
  todayVisitsCount: number;
  onlineNow: number;
  pendingTradeInsCount: number;
  pendingAppointmentsCount: number;
  chatUnreadCount: number;
}

export type OverviewTargetTab =
  | "laptops"
  | "orders"
  | "analytics"
  | "tradein"
  | "appointments"
  | "stockalerts"
  | "chat"
  | "reviews"
  | "branding"
  | "media"
  | "settings"
  | "marketing";

const ORDER_STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  NEW: {
    label: "Đơn mới",
    cls: "border-amber-400/50 bg-amber-500/15 text-[var(--amber)]",
  },
  CONFIRMED: {
    label: "Đã xác nhận",
    cls: "border-cyan-400/50 bg-cyan-500/15 text-[var(--cyan)]",
  },
  SHIPPING: {
    label: "Đang giao",
    cls: "border-purple-400/50 bg-purple-500/15 text-purple-400",
  },
  COMPLETED: {
    label: "Hoàn tất",
    cls: "border-emerald-400/50 bg-emerald-500/15 text-emerald-400",
  },
  CANCELLED: {
    label: "Đã hủy",
    cls: "border-red-400/40 bg-red-500/10 text-red-400",
  },
};

export function AdminOverviewPanel({
  adminName,
  laptops,
  orders,
  slots,
  setting,
  chatUnreadCount,
  refreshSignal = 0,
  onNavigateTab,
  onNewLaptop,
}: {
  adminName: string;
  laptops: OverviewLaptop[];
  orders: OverviewOrder[];
  slots: OverviewSlot[];
  setting: OverviewSetting;
  chatUnreadCount: number;
  refreshSignal?: number;
  onNavigateTab: (tab: OverviewTargetTab) => void;
  onNewLaptop: () => void;
}) {
  const [liveStats, setLiveStats] = useState<LiveStats>({
    newOrdersCount: orders.filter((o) => o.status === "NEW").length,
    todayVisitsCount: 0,
    onlineNow: 0,
    pendingTradeInsCount: 0,
    pendingAppointmentsCount: 0,
    chatUnreadCount,
  });
  const [recentActivity, setRecentActivity] = useState<AdminNotificationItem[]>(
    []
  );

  useEffect(() => {
    let active = true;
    const loadLive = async () => {
      try {
        const res = await fetch("/api/admin/notifications", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (data.summary) {
          setLiveStats({
            newOrdersCount: data.summary.newOrdersCount ?? 0,
            todayVisitsCount: data.summary.todayVisitsCount ?? 0,
            onlineNow: data.summary.onlineNow ?? 0,
            pendingTradeInsCount: data.summary.pendingTradeInsCount ?? 0,
            pendingAppointmentsCount: data.summary.pendingAppointmentsCount ?? 0,
            chatUnreadCount: data.summary.chatUnreadCount ?? chatUnreadCount,
          });
        }
        if (Array.isArray(data.items)) {
          setRecentActivity(data.items.slice(0, 7));
        }
      } catch {
        // ignore network issues
      }
    };
    loadLive();
    const timer = setInterval(loadLive, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [refreshSignal, chatUnreadCount]);

  const metrics = useMemo(() => {
    const now = Date.now();
    const availableCount = laptops.filter((l) => l.status === "AVAILABLE").length;
    const soldCount = laptops.filter((l) => l.status === "SOLD").length;
    const flashSaleCount = laptops.filter(
      (l) =>
        l.status === "AVAILABLE" &&
        l.flashSalePrice != null &&
        l.flashSalePrice > 0 &&
        l.flashSalePrice < l.price &&
        l.flashSaleEndsAt != null &&
        new Date(l.flashSaleEndsAt).getTime() > now
    ).length;

    const newOrderCount = orders.filter((o) => o.status === "NEW").length;
    const activeRevenue = orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const topLaptops = [...laptops]
      .sort((a, b) => b.ordersCount * 100 + b.views - (a.ordersCount * 100 + a.views))
      .slice(0, 5);

    const recentOrders = [...orders]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 5);

    const assignedSlots = slots.filter((s) => Boolean(s.imageUrl)).length;

    const setupChecklist = [
      {
        label: "Thương hiệu, Hotline & SEO cơ bản",
        done: Boolean(setting.storeName?.trim() && setting.phone?.trim()),
        tab: "branding" as OverviewTargetTab,
      },
      {
        label: `Gắn ảnh giao diện trang chủ (${assignedSlots}/${slots.length})`,
        done: slots.length > 0 && assignedSlots >= Math.min(2, slots.length),
        tab: "media" as OverviewTargetTab,
      },
      {
        label: "Kênh thông báo đơn hàng (Telegram / ntfy) hoặc VietQR",
        done: Boolean(
          setting.telegramBotToken?.trim() ||
            setting.ntfyTopic?.trim() ||
            setting.bankAccountNo?.trim()
        ),
        tab: "settings" as OverviewTargetTab,
      },
      {
        label: `Kho máy sẵn bán (${availableCount} máy)`,
        done: availableCount > 0,
        tab: "laptops" as OverviewTargetTab,
      },
    ];
    const completedSteps = setupChecklist.filter((c) => c.done).length;

    return {
      availableCount,
      soldCount,
      flashSaleCount,
      newOrderCount,
      activeRevenue,
      topLaptops,
      recentOrders,
      assignedSlots,
      setupChecklist,
      completedSteps,
    };
  }, [laptops, orders, slots, setting]);

  return (
    <div className="space-y-5">
      {/* Executive Welcome + Quick Actions Banner */}
      <div className="hud-frame hud-chamfer p-4 sm:p-5 bg-gradient-to-r from-cyan-500/10 via-transparent to-amber-500/10">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-0.5 font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--cyan)]">
              <Sparkles className="h-3 w-3" />
              Trung tâm điều hành • {setting.storeName}
            </div>
            <h2 className="font-hud text-lg sm:text-xl font-extrabold text-[var(--text)]">
              Xin chào, {adminName}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)]">
              Đang có{" "}
              <strong className="text-emerald-400">
                {liveStats.onlineNow} khách online
              </strong>{" "}
              ({liveStats.todayVisitsCount} lượt xem hôm nay),{" "}
              <strong className="text-[var(--amber)]">
                {metrics.newOrderCount} đơn mới
              </strong>{" "}
              và{" "}
              <strong className="text-[var(--cyan)]">
                {liveStats.pendingTradeInsCount +
                  liveStats.pendingAppointmentsCount}{" "}
                yêu cầu thu cũ / lịch hẹn
              </strong>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onNewLaptop}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--amber)] px-3.5 py-2 font-hud text-xs font-bold text-slate-950 shadow-sm hover:brightness-110 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Đăng Laptop mới
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("orders")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 font-hud text-xs font-semibold text-[var(--text)] hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-colors cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[var(--teal)]" />
              Đơn hàng ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("marketing")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 font-hud text-xs font-semibold text-[var(--text)] hover:border-[var(--amber)] hover:text-[var(--amber)] transition-colors cursor-pointer"
            >
              <Flame className="h-3.5 w-3.5 text-[var(--amber)]" />
              Flash Sale ({metrics.flashSaleCount})
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("analytics")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 font-hud text-xs font-semibold text-[var(--text)] hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-colors cursor-pointer"
            >
              <Activity className="h-3.5 w-3.5 text-[var(--cyan)]" />
              Truy cập &amp; IP
            </button>
          </div>
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateTab("laptops")}
          className="hud-frame hud-chamfer p-4 text-left hover:border-[var(--amber)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="font-hud text-xs font-semibold text-[var(--muted)]">
              Kho máy đang bán
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-500/10 text-[var(--amber)]">
              <Laptop className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-hud text-2xl font-extrabold text-[var(--amber)]">
            {metrics.availableCount}{" "}
            <span className="text-xs font-semibold text-[var(--muted)]">
              / {laptops.length} máy
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--muted)]">
            <span>Đã bán: {metrics.soldCount}</span>
            <span className="text-[var(--cyan)] font-semibold">
              Flash Sale: {metrics.flashSaleCount}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("orders")}
          className="hud-frame hud-chamfer p-4 text-left hover:border-[var(--teal)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="font-hud text-xs font-semibold text-[var(--muted)]">
              Doanh số &amp; Đơn hàng
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-400/30 bg-teal-500/10 text-[var(--teal)]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-hud text-2xl font-extrabold text-[var(--teal)] truncate">
            {formatVnd(metrics.activeRevenue)}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--muted)]">
            <span>Tổng đơn: {orders.length}</span>
            <span className="text-[var(--amber)] font-semibold">
              Đơn mới: {metrics.newOrderCount}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("analytics")}
          className="hud-frame hud-chamfer p-4 text-left hover:border-[var(--cyan)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="font-hud text-xs font-semibold text-[var(--muted)]">
              Lượt truy cập &amp; Chat
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10 text-[var(--cyan)]">
              <Activity className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-hud text-2xl font-extrabold text-[var(--cyan)]">
            {liveStats.todayVisitsCount}{" "}
            <span className="text-xs font-semibold text-[var(--muted)]">
              hôm nay
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--muted)]">
            <span className="text-emerald-400 font-semibold">
              ● Online: {liveStats.onlineNow}
            </span>
            <span>Chat chờ: {liveStats.chatUnreadCount}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("tradein")}
          className="hud-frame hud-chamfer p-4 text-left hover:border-purple-400 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="font-hud text-xs font-semibold text-[var(--muted)]">
              Thu cũ, Lịch &amp; Hạ tầng
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-400/30 bg-purple-500/10 text-purple-400">
              <Repeat className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 font-hud text-2xl font-extrabold text-purple-400">
            {liveStats.pendingTradeInsCount +
              liveStats.pendingAppointmentsCount}{" "}
            <span className="text-xs font-semibold text-[var(--muted)]">
              chờ xử lý
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--muted)]">
            <span>
              Ảnh Web: {metrics.assignedSlots}/{slots.length}
            </span>
            <span className="uppercase font-semibold text-[var(--text)]">
              CDN: {setting.cdnProvider}
            </span>
          </div>
        </button>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Recent Orders + Top Laptops */}
        <div className="lg:col-span-7 space-y-5">
          {/* Recent Orders */}
          <div className="hud-frame hud-chamfer p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-[var(--amber)]" />
                <h3 className="font-hud text-sm font-bold text-[var(--text)]">
                  Đơn hàng gần đây
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("orders")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cyan)] hover:underline cursor-pointer"
              >
                Quản lý đơn <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {metrics.recentOrders.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--muted)]">
                Chưa có đơn hàng nào.
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {metrics.recentOrders.map((ord) => {
                  const st = ORDER_STATUS_BADGE[ord.status] || {
                    label: ord.status,
                    cls: "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]",
                  };
                  return (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => onNavigateTab("orders")}
                      className="w-full flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-left hover:border-[var(--cyan)] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-hud text-xs font-bold text-[var(--text)]">
                            {ord.orderCode}
                          </span>
                          <span className="text-xs text-[var(--muted)] truncate">
                            • {ord.customerName}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                          SĐT: {ord.customerPhone} •{" "}
                          {formatDateTimeVi(ord.createdAt)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-hud text-xs font-extrabold text-[var(--amber)]">
                          {formatVnd(ord.totalAmount)}
                        </div>
                        <span
                          className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Top Viewed / Ordered Laptops */}
          <div className="hud-frame hud-chamfer p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-[var(--cyan)]" />
                <h3 className="font-hud text-sm font-bold text-[var(--text)]">
                  Top máy được quan tâm
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("laptops")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cyan)] hover:underline cursor-pointer"
              >
                Xem kho máy <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {metrics.topLaptops.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateTab("laptops")}
                  className="w-full flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-left hover:border-[var(--cyan)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg)] font-hud text-[11px] font-bold text-[var(--amber)]">
                      #{idx + 1}
                    </span>
                    {item.coverImageUrl && (
                      <img
                        src={item.coverImageUrl}
                        alt={item.title}
                        className="h-9 w-12 shrink-0 rounded-lg object-cover border border-[var(--border)]"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text)] truncate">
                        {item.title}
                      </div>
                      <div className="mt-0.5 font-hud text-[11px] font-semibold text-[var(--amber)]">
                        {formatVnd(item.price)}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right text-[11px] text-[var(--muted)]">
                    <div className="font-semibold text-[var(--cyan)]">
                      {item.views} lượt xem
                    </div>
                    <div>{item.ordersCount} đơn đặt</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Live Activity Feed + Quick Setup Checklist */}
        <div className="lg:col-span-5 space-y-5">
          {/* Live Activity Feed */}
          <div className="hud-frame hud-chamfer p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-emerald-400" />
                <h3 className="font-hud text-sm font-bold text-[var(--text)]">
                  Hoạt động trực tiếp
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("analytics")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cyan)] hover:underline cursor-pointer"
              >
                Chi tiết IP <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {recentActivity.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--muted)]">
                Đang đồng bộ hoạt động mới nhất...
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {recentActivity.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => onNavigateTab(act.targetTab)}
                    className="w-full flex items-start justify-between gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-left hover:border-[var(--cyan)] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text)] truncate">
                        {act.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--muted)] line-clamp-1">
                        {act.description}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="inline-block rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cyan)]">
                        {act.badgeText}
                      </span>
                      <div className="mt-0.5 text-[10px] text-[var(--muted)]">
                        {formatDateTimeVi(act.createdAt)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Setup & Storefront Checklist */}
          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[var(--amber)]" />
                <h3 className="font-hud text-sm font-bold text-[var(--text)]">
                  Kiểm tra vận hành Web
                </h3>
              </div>
              <span className="font-hud text-xs font-bold text-[var(--teal)]">
                {metrics.completedSteps}/{metrics.setupChecklist.length} hoàn tất
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--cyan)] to-[var(--amber)] transition-all"
                style={{
                  width: `${Math.round(
                    (metrics.completedSteps / metrics.setupChecklist.length) *
                      100
                  )}%`,
                }}
              />
            </div>

            <div className="space-y-1.5 pt-1">
              {metrics.setupChecklist.map((step) => (
                <button
                  key={step.label}
                  type="button"
                  onClick={() => onNavigateTab(step.tab)}
                  className="w-full flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-left text-xs hover:border-[var(--cyan)] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {step.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <CircleDashed className="h-4 w-4 shrink-0 text-[var(--amber)]" />
                    )}
                    <span
                      className={`truncate ${
                        step.done
                          ? "text-[var(--text)]"
                          : "font-semibold text-[var(--amber)]"
                      }`}
                    >
                      {step.label}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
