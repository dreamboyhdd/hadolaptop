import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sendStockAlertQuoteEmail } from "@/lib/mailer";
import { renderEmailTemplateText } from "@/lib/email-templates";
import { formatVnd } from "@/lib/format";
import { enqueueJob } from "@/lib/job-queue";

const broadcastSchema = z.object({
  alertType: z.enum(["ALL", "PRICE_DROP", "BACK_IN_STOCK", "NEW_LAPTOP", "FLASH_SALE"]).default("ALL"),
  onlyOpen: z.boolean().optional().default(true),
  subject: z.string().trim().min(3).max(200),
  bodyTemplate: z.string().trim().min(5).max(4000),
  productTitle: z.string().trim().max(200).optional().default(""),
  quotedPrice: z.number().int().nonnegative().nullable().optional(),
  productSlug: z.string().trim().max(200).optional().default(""),
  asyncQueue: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = broadcastSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu gửi hàng loạt chưa hợp lệ" },
      { status: 400 }
    );
  }

  const {
    alertType,
    onlyOpen,
    subject,
    bodyTemplate,
    productTitle,
    quotedPrice,
    productSlug,
    asyncQueue,
  } = parsed.data;

  if (asyncQueue) {
    const queued = await enqueueJob("email.stock_alert_broadcast", {
      alertType,
      onlyOpen,
      subject,
      bodyTemplate,
      productTitle,
      quotedPrice: quotedPrice ?? null,
      productSlug,
    });
    return NextResponse.json({
      ok: true,
      queued: true,
      jobId: queued.jobId,
      queueMode: queued.mode,
    });
  }

  const [alerts, setting] = await Promise.all([
    prisma.stockAlert.findMany({
      where: {
        customerEmail: { not: "" },
        notifyChannel: { in: ["EMAIL", "BOTH"] },
        ...(alertType !== "ALL" ? { alertType } : {}),
        ...(onlyOpen ? { status: "OPEN" } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { siteUrl: true, storeName: true, phone: true },
    }),
  ]);

  if (alerts.length === 0) {
    return NextResponse.json(
      { error: "Không có khách hàng nào đủ điều kiện nhận Email (chưa có email hoặc đã gửi hết)." },
      { status: 400 }
    );
  }

  const baseUrl = (
    setting?.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://hadolaptop.shop"
  ).replace(/\/+$/, "");
  const productUrl = productSlug ? `${baseUrl}/laptop/${productSlug}` : baseUrl;

  // Deduplicate by email address so one subscriber with multiple topics doesn't get duplicate emails
  const byEmail = new Map<string, typeof alerts>();
  for (const a of alerts) {
    const email = a.customerEmail.trim().toLowerCase();
    if (!email) continue;
    const list = byEmail.get(email) || [];
    list.push(a);
    byEmail.set(email, list);
  }

  let sentCount = 0;
  let failedCount = 0;
  let mailNotConfigured = false;
  const notifiedIds: string[] = [];

  for (const [email, group] of byEmail.entries()) {
    const primary = group[0];
    const resolvedTitle = productTitle || primary.laptopTitle || "Ưu đãi mới tại Hado Laptop Gaming";
    const vars = {
      customerName: primary.customerName || "bạn",
      productTitle: resolvedTitle,
      quotedPrice: quotedPrice ? formatVnd(quotedPrice) : "Liên hệ",
      storeName: setting?.storeName || "Hado Laptop Gaming",
      phone: setting?.phone || "0817762211",
    };

    const res = await sendStockAlertQuoteEmail({
      to: email,
      customerName: primary.customerName,
      laptopTitle: resolvedTitle,
      alertType: alertType === "ALL" ? primary.alertType : alertType,
      subject: renderEmailTemplateText(subject, vars),
      quotedPrice,
      customMessage: renderEmailTemplateText(bodyTemplate, vars),
      productUrl,
    });

    if (res.sent) {
      sentCount += 1;
      notifiedIds.push(...group.map((g) => g.id));
    } else {
      if (res.provider === "none") {
        mailNotConfigured = true;
        break;
      }
      failedCount += 1;
    }
  }

  if (mailNotConfigured) {
    return NextResponse.json(
      { error: "Chưa cấu hình RESEND_API_KEY trên server để gửi email." },
      { status: 400 }
    );
  }

  if (notifiedIds.length > 0) {
    await prisma.stockAlert.updateMany({
      where: { id: { in: notifiedIds } },
      data: { status: "NOTIFIED" },
    });
  }

  return NextResponse.json({
    ok: true,
    sentCount,
    failedCount,
    notifiedIds,
  });
}
