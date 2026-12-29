import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";
import { enqueueJob } from "@/lib/job-queue";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { getClientIp, verifyTurnstileToken } from "@/lib/turnstile";

const ALERT_TYPES = ["BACK_IN_STOCK", "PRICE_DROP", "NEW_LAPTOP", "FLASH_SALE"] as const;

const createAlertSchema = z
  .object({
    laptopId: z.string().optional(),
    laptopTitle: z.string().trim().max(200).optional().default(""),
    customerName: z.string().trim().max(100).optional().default(""),
    notifyChannel: z.enum(["EMAIL", "PHONE", "BOTH"]).default("EMAIL"),
    customerPhone: z.string().trim().max(20).optional().default(""),
    customerEmail: z
      .string()
      .trim()
      .max(150)
      .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Email không hợp lệ")
      .optional()
      .default(""),
    alertType: z.enum(ALERT_TYPES).default("PRICE_DROP"),
    alertTypes: z.array(z.enum(ALERT_TYPES)).optional(),
    note: z.string().trim().max(300).optional().default(""),
    websiteTrap: z.string().optional(),
    turnstileToken: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    const needEmail = val.notifyChannel === "EMAIL" || val.notifyChannel === "BOTH";
    const needPhone = val.notifyChannel === "PHONE" || val.notifyChannel === "BOTH";
    if (needEmail && !val.customerEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Vui lòng nhập Email nhận thông báo",
        path: ["customerEmail"],
      });
    }
    if (needPhone && val.customerPhone.length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Vui lòng nhập số điện thoại / Zalo hợp lệ",
        path: ["customerPhone"],
      });
    }
  });

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const alerts = await prisma.stockAlert.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  return NextResponse.json({ alerts });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await checkRateLimitAsync(`stock_alert:${ip}`, 8, 10 * 60 * 1000))) {
    return NextResponse.json(
      { error: "Bạn gửi đăng ký quá nhanh. Vui lòng thử lại sau ít phút." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Thông tin đăng ký không hợp lệ" },
      { status: 400 }
    );
  }

  if (parsed.data.websiteTrap && parsed.data.websiteTrap.trim() !== "") {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ" }, { status: 400 });
  }

  const turnstile = await verifyTurnstileToken({
    token: parsed.data.turnstileToken,
    expectedAction: "stock_alert",
    clientIp: ip,
  });
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error || "Xác minh bảo mật thất bại." },
      { status: 403 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);
  const targetTypes =
    data.alertTypes && data.alertTypes.length > 0
      ? Array.from(new Set(data.alertTypes))
      : [data.alertType];

  const createdAlerts = await Promise.all(
    targetTypes.map((type) =>
      prisma.stockAlert.create({
        data: {
          laptopId: data.laptopId || null,
          laptopTitle: data.laptopTitle,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          customerEmail: data.customerEmail,
          notifyChannel: data.notifyChannel,
          alertType: type,
          note: data.note,
        },
      })
    )
  );

  const typeLabels: Record<string, string> = {
    BACK_IN_STOCK: "Báo hàng về",
    PRICE_DROP: "Báo giảm giá",
    NEW_LAPTOP: "Thông tin máy mới",
    FLASH_SALE: "Flash Sale",
  };
  const channelLabels: Record<string, string> = {
    EMAIL: "Qua Email",
    PHONE: "Qua SĐT/Zalo",
    BOTH: "Cả Email & SĐT",
  };
  const alertTitle = `🔔 Khách đăng ký: ${targetTypes.map((t) => typeLabels[t] || t).join(", ")}`;
  await enqueueJob("shop.alert", {
    title: alertTitle,
    lines: [
      data.laptopTitle ? `Sản phẩm: ${data.laptopTitle}` : "Đăng ký nhận tin toàn web",
      `Khách hàng: ${data.customerName || "Khách"} (${channelLabels[data.notifyChannel] || data.notifyChannel})`,
      data.customerEmail ? `Email: ${data.customerEmail}` : "",
      data.customerPhone ? `SĐT/Zalo: ${data.customerPhone}` : "",
      data.note ? `Ghi chú: ${data.note}` : "",
    ],
  }).catch(() => undefined);

  return NextResponse.json(
    { alert: createdAlerts[0], alerts: createdAlerts },
    { status: 201 }
  );
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  const status = body?.status === "NOTIFIED" ? "NOTIFIED" : "OPEN";
  if (!id) {
    return NextResponse.json({ error: "Thiếu id" }, { status: 400 });
  }
  const alert = await prisma.stockAlert.update({
    where: { id },
    data: { status },
  });
  return NextResponse.json({ alert });
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Thiếu id" }, { status: 400 });
  }
  await prisma.stockAlert.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
