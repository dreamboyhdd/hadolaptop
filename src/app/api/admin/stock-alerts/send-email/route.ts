import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sendStockAlertQuoteEmail } from "@/lib/mailer";

const sendQuoteEmailSchema = z.object({
  id: z.string().min(1, "Thiếu mã đăng ký"),
  toEmail: z.string().trim().email("Vui lòng nhập email khách hàng hợp lệ"),
  subject: z.string().trim().min(3, "Vui lòng nhập tiêu đề email").max(200),
  quotedPrice: z.number().int().nonnegative().nullable().optional(),
  customMessage: z.string().trim().min(5, "Vui lòng nhập nội dung báo giá").max(3000),
  markNotified: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = sendQuoteEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu gửi email chưa hợp lệ" },
      { status: 400 }
    );
  }

  const { id, toEmail, subject, quotedPrice, customMessage, markNotified } = parsed.data;

  const alert = await prisma.stockAlert.findUnique({ where: { id } });
  if (!alert) {
    return NextResponse.json({ error: "Không tìm thấy đăng ký này" }, { status: 404 });
  }

  const [laptop, setting] = await Promise.all([
    alert.laptopId
      ? prisma.laptopPost.findUnique({
          where: { id: alert.laptopId },
          select: {
            slug: true,
            price: true,
            originalPrice: true,
            coverImageUrl: true,
            cpu: true,
            ram: true,
            ssd: true,
            gpu: true,
            screen: true,
            warranty: true,
          },
        })
      : Promise.resolve(null),
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { siteUrl: true },
    }),
  ]);

  const baseUrl = (
    setting?.siteUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://hadolaptop.shop"
  ).replace(/\/+$/, "");
  const productUrl = laptop?.slug ? `${baseUrl}/laptop/${laptop.slug}` : baseUrl;

  const mailResult = await sendStockAlertQuoteEmail({
    to: toEmail,
    customerName: alert.customerName,
    laptopTitle: alert.laptopTitle,
    alertType: alert.alertType,
    subject,
    quotedPrice: quotedPrice ?? laptop?.price ?? null,
    originalPrice: laptop?.originalPrice ?? null,
    customMessage,
    productUrl,
    coverImageUrl: laptop?.coverImageUrl ?? null,
    specs: laptop
      ? {
          cpu: laptop.cpu,
          ram: laptop.ram,
          ssd: laptop.ssd,
          gpu: laptop.gpu,
          screen: laptop.screen,
          warranty: laptop.warranty,
        }
      : null,
  });

  if (!mailResult.sent) {
    if (mailResult.provider === "none") {
      return NextResponse.json(
        {
          error:
            "Chưa cấu hình RESEND_API_KEY trên server để gửi email trực tiếp. Bạn có thể dùng nút Mở ứng dụng Email bên dưới.",
          code: "MAIL_NOT_CONFIGURED",
        },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: mailResult.error || "Không thể gửi email lúc này" },
      { status: 502 }
    );
  }

  const updated = await prisma.stockAlert.update({
    where: { id },
    data: {
      customerEmail: toEmail,
      ...(markNotified ? { status: "NOTIFIED" } : {}),
    },
  });

  return NextResponse.json({ ok: true, alert: updated });
}
