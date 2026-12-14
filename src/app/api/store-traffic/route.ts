import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";
import {
  extractClientIp,
  getPublicVisitStats,
  isLikelyBotUserAgent,
  normalizeClientIp,
  parseDeviceLabel,
  resolveGeoFromIp,
  shouldIgnoreIpTracking,
} from "@/lib/visit-analytics";

export const dynamic = "force-dynamic";

const VISITOR_COOKIE_NAME = "tb_vid";

const visitPayloadSchema = z.object({
  path: z.string().trim().min(1).max(300),
  referrer: z.string().trim().max(400).optional().default(""),
});

export async function GET(req: NextRequest) {
  try {
    const isAdminQuery = req.nextUrl.searchParams.get("admin") === "1";
    const stats = await getPublicVisitStats();

    if (!isAdminQuery) {
      return NextResponse.json({ stats });
    }

    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [recentLogs, visitorTotals, topPagesRaw, topLocationsRaw, setting] =
      await Promise.all([
        prisma.siteVisitLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 250,
        }),
        prisma.siteVisitLog.groupBy({
          by: ["visitorId"],
          _count: { id: true },
        }),
        prisma.siteVisitLog.groupBy({
          by: ["path"],
          _count: { id: true },
          orderBy: { _count: { id: "desc" } },
          take: 8,
        }),
        prisma.siteVisitLog.groupBy({
          by: ["location"],
          _count: { id: true },
          orderBy: { _count: { id: "desc" } },
          take: 8,
        }),
        prisma.siteSetting.findUnique({
          where: { id: "default" },
          select: { ignoredVisitIps: true },
        }),
      ]);

    const visitorCountMap = new Map<string, number>();
    for (const row of visitorTotals) {
      visitorCountMap.set(row.visitorId, row._count.id);
    }

    const logs = recentLogs.map((log) => ({
      ...log,
      visitCount: visitorCountMap.get(log.visitorId) || 1,
    }));

    return NextResponse.json({
      stats,
      logs,
      currentAdminIp: extractClientIp(req),
      ignoredVisitIps: setting?.ignoredVisitIps || "",
      topPages: topPagesRaw.map((p) => ({ path: p.path, count: p._count.id })),
      topLocations: topLocationsRaw.map((l) => ({
        location: l.location || "Không xác định",
        count: l._count.id,
      })),
    });
  } catch (err) {
    console.error("[GET /api/store-traffic] failed:", err);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu thống kê truy cập." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const userAgent = (req.headers.get("user-agent") || "").slice(0, 350);
    if (isLikelyBotUserAgent(userAgent)) {
      return NextResponse.json({ ok: true, skipped: "bot" });
    }

    const body = await req.json().catch(() => null);
    const parsed = visitPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const { path, referrer } = sanitizeStringsDeep(parsed.data);
    if (path.startsWith("/admin") || path.startsWith("/api")) {
      return NextResponse.json({ ok: true, skipped: "internal" });
    }

    const existingCookie = req.cookies.get(VISITOR_COOKIE_NAME)?.value?.trim();
    const visitorId =
      existingCookie && existingCookie.length >= 8
        ? existingCookie.slice(0, 64)
        : `v_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

    const ipAddress = extractClientIp(req);

    if (await shouldIgnoreIpTracking(ipAddress)) {
      const stats = await getPublicVisitStats();
      return NextResponse.json({ ok: true, skipped: "ignored_ip", stats });
    }

    // Chống F5 / double-render liên tục: bỏ qua nếu cùng visitorId + cùng path trong vòng 15 giây
    const dedupThreshold = new Date(Date.now() - 15 * 1000);
    const recentSame = await prisma.siteVisitLog.findFirst({
      where: {
        visitorId,
        path,
        createdAt: { gte: dedupThreshold },
      },
      select: { id: true },
    });

    if (recentSame) {
      const stats = await getPublicVisitStats();
      const res = NextResponse.json({ ok: true, deduplicated: true, stats });
      if (!existingCookie) {
        res.cookies.set(VISITOR_COOKIE_NAME, visitorId, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 365,
        });
      }
      return res;
    }

    const [geo, customerSession] = await Promise.all([
      resolveGeoFromIp(ipAddress, req),
      getCustomerSession().catch(() => null),
    ]);

    const customerUser = customerSession?.sub
      ? await prisma.customerUser
          .findUnique({
            where: { id: customerSession.sub },
            select: { id: true, name: true, phone: true, email: true },
          })
          .catch(() => null)
      : null;

    let cleanReferrer = "";
    if (referrer) {
      try {
        const refUrl = new URL(referrer);
        cleanReferrer = refUrl.hostname.replace(/^www\./, "");
      } catch {
        cleanReferrer = referrer.slice(0, 120);
      }
    }

    await prisma.siteVisitLog.create({
      data: {
        visitorId,
        ipAddress,
        location: geo.location,
        country: geo.country,
        city: geo.city,
        isp: geo.isp,
        path,
        referrer: cleanReferrer,
        userAgent,
        deviceLabel: parseDeviceLabel(userAgent),
        customerUserId: customerUser?.id || customerSession?.sub || null,
        customerName: customerUser?.name || customerSession?.name || "",
        customerContact:
          customerUser?.phone ||
          customerUser?.email ||
          customerSession?.email ||
          "",
      },
    });

    const stats = await getPublicVisitStats();
    const res = NextResponse.json({ ok: true, stats }, { status: 201 });
    if (!existingCookie) {
      res.cookies.set(VISITOR_COOKIE_NAME, visitorId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return res;
  } catch (err) {
    console.error("[POST /api/store-traffic] failed:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ipParam = req.nextUrl.searchParams.get("ip")?.trim();
    if (ipParam) {
      const cleanIp = normalizeClientIp(ipParam);
      if (!cleanIp || cleanIp === "unknown") {
        return NextResponse.json({ error: "Địa chỉ IP không hợp lệ." }, { status: 400 });
      }
      const where = cleanIp.endsWith("*")
        ? { ipAddress: { startsWith: cleanIp.slice(0, -1) } }
        : { ipAddress: cleanIp };
      const result = await prisma.siteVisitLog.deleteMany({ where });
      return NextResponse.json({ ok: true, deletedCount: result.count, ip: cleanIp });
    }

    const mode = req.nextUrl.searchParams.get("mode") || "older30d";
    if (mode === "all") {
      const result = await prisma.siteVisitLog.deleteMany({});
      return NextResponse.json({ ok: true, deletedCount: result.count });
    }

    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const result = await prisma.siteVisitLog.deleteMany({
      where: { createdAt: { lt: cutoff } },
    });
    return NextResponse.json({ ok: true, deletedCount: result.count });
  } catch (err) {
    console.error("[DELETE /api/store-traffic] failed:", err);
    return NextResponse.json(
      { error: "Không thể xóa lịch sử truy cập." },
      { status: 500 }
    );
  }
}
