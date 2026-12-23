import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface AdminNotificationItem {
  id: string;
  type: "order" | "visit" | "tradein" | "appointment" | "chat" | "review";
  title: string;
  description: string;
  targetTab: "orders" | "analytics" | "tradein" | "appointments" | "chat" | "reviews";
  badgeText: string;
  createdAt: string;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const onlineThreshold = new Date(now.getTime() - 5 * 60 * 1000);

  const [
    newOrdersCount,
    recentOrders,
    todayVisitsCount,
    onlineVisitors,
    recentVisits,
    pendingTradeInsCount,
    recentTradeIns,
    pendingAppointmentsCount,
    recentAppointments,
    unreadConversations,
    recentReviews,
  ] = await Promise.all([
    prisma.order.count({ where: { status: "NEW" } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        orderCode: true,
        customerName: true,
        customerPhone: true,
        totalAmount: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
      },
    }),
    prisma.siteVisitLog.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.siteVisitLog.findMany({
      where: { createdAt: { gte: onlineThreshold } },
      distinct: ["visitorId"],
      select: { visitorId: true },
    }),
    prisma.siteVisitLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        ipAddress: true,
        location: true,
        path: true,
        deviceLabel: true,
        customerName: true,
        createdAt: true,
      },
    }),
    prisma.tradeInRequest.count({ where: { status: { in: ["NEW", "PENDING"] } } }),
    prisma.tradeInRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        customerName: true,
        customerPhone: true,
        deviceBrand: true,
        deviceModel: true,
        estimatedMax: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.storeAppointment.count({ where: { status: "PENDING" } }),
    prisma.storeAppointment.findMany({
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        customerName: true,
        customerPhone: true,
        scheduledDate: true,
        timeSlot: true,
        laptopTitle: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.chatConversation.findMany({
      where: { unreadAdmin: { gt: 0 } },
      orderBy: { lastMessageAt: "desc" },
      take: 5,
      select: {
        id: true,
        customerName: true,
        lastMessageText: true,
        unreadAdmin: true,
        lastMessageAt: true,
      },
    }),
    prisma.laptopReview.findMany({
      where: { source: "USER" },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        reviewerName: true,
        rating: true,
        comment: true,
        isApproved: true,
        createdAt: true,
        laptop: { select: { title: true } },
      },
    }),
  ]);

  const chatUnreadCount = unreadConversations.reduce(
    (sum, c) => sum + (c.unreadAdmin || 0),
    0
  );

  const items: AdminNotificationItem[] = [];

  for (const o of recentOrders) {
    items.push({
      id: `order-${o.id}`,
      type: "order",
      title: `Đơn ${o.orderCode} • ${o.customerName}`,
      description: `${o.totalAmount.toLocaleString("vi-VN")}đ • SĐT: ${o.customerPhone}`,
      targetTab: "orders",
      badgeText: o.status === "NEW" ? "Đơn mới" : o.status,
      createdAt: o.createdAt.toISOString(),
    });
  }

  for (const c of unreadConversations) {
    items.push({
      id: `chat-${c.id}`,
      type: "chat",
      title: `Tin nhắn từ ${c.customerName || "Khách"}`,
      description: c.lastMessageText || "Có tin nhắn mới chờ phản hồi",
      targetTab: "chat",
      badgeText: `${c.unreadAdmin} chưa đọc`,
      createdAt: c.lastMessageAt.toISOString(),
    });
  }

  for (const t of recentTradeIns) {
    items.push({
      id: `tradein-${t.id}`,
      type: "tradein",
      title: `Thu cũ: ${t.deviceBrand} ${t.deviceModel}`.trim(),
      description: `${t.customerName} (${t.customerPhone}) • Dự kiến đến ${t.estimatedMax.toLocaleString("vi-VN")}đ`,
      targetTab: "tradein",
      badgeText:
        t.status === "NEW" || t.status === "PENDING" ? "Chờ định giá" : t.status,
      createdAt: t.createdAt.toISOString(),
    });
  }

  for (const a of recentAppointments) {
    items.push({
      id: `appt-${a.id}`,
      type: "appointment",
      title: `Lịch hẹn: ${a.customerName}`,
      description: `${a.scheduledDate} (${a.timeSlot})${a.laptopTitle ? ` • ${a.laptopTitle}` : ""}`,
      targetTab: "appointments",
      badgeText: a.status === "PENDING" ? "Chờ xác nhận" : a.status,
      createdAt: a.createdAt.toISOString(),
    });
  }

  for (const r of recentReviews) {
    items.push({
      id: `review-${r.id}`,
      type: "review",
      title: `Đánh giá ${r.rating}★ từ ${r.reviewerName}`,
      description: `${r.laptop.title}: ${r.comment}`,
      targetTab: "reviews",
      badgeText: r.isApproved ? "Đã duyệt" : "Chờ duyệt",
      createdAt: r.createdAt.toISOString(),
    });
  }

  for (const v of recentVisits) {
    items.push({
      id: `visit-${v.id}`,
      type: "visit",
      title: `${v.customerName ? v.customerName : v.ipAddress} truy cập ${v.path}`,
      description: `${v.location || "Chưa rõ vị trí"} • ${v.deviceLabel || "Trình duyệt"}`,
      targetTab: "analytics",
      badgeText: "Truy cập",
      createdAt: v.createdAt.toISOString(),
    });
  }

  items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return NextResponse.json({
    summary: {
      newOrdersCount,
      todayVisitsCount,
      onlineNow: onlineVisitors.length,
      pendingTradeInsCount,
      pendingAppointmentsCount,
      chatUnreadCount,
      actionRequiredCount:
        newOrdersCount +
        pendingTradeInsCount +
        pendingAppointmentsCount +
        chatUnreadCount,
    },
    items: items.slice(0, 25),
  });
}
