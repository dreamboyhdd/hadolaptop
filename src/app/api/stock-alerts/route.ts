import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";
import { sendShopAlertNotification } from "@/lib/integrations";

const createAlertSchema = z.object({
  laptopId: z.string().optional(),
  laptopTitle: z.string().trim().max(200).optional().default(""),
  customerName: z.string().trim().max(100).optional().default(""),
  customerPhone: z.string().trim().min(8, "Vui lòng nhập số điện thoại hợp lệ").max(20),
  alertType: z.enum(["BACK_IN_STOCK", "PRICE_DROP"]).default("BACK_IN_STOCK"),
  note: z.string().trim().max(300).optional().default(""),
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
  const body = await req.json().catch(() => null);
  const parsed = createAlertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Thông tin đăng ký không hợp lệ" },
      { status: 400 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);
  const alert = await prisma.stockAlert.create({
    data: {
      laptopId: data.laptopId || null,
      laptopTitle: data.laptopTitle,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      alertType: data.alertType,
      note: data.note,
    },
  });

  const setting = await prisma.siteSetting.findUnique({ where: { id: "default" } });
  const alertTitle =
    data.alertType === "BACK_IN_STOCK"
      ? "🔔 Khách đăng ký BÁO HÀNG VỀ"
      : "🏷️ Khách đăng ký BÁO GIẢM GIÁ";
  sendShopAlertNotification(
    alertTitle,
    [
      `Sản phẩm: ${data.laptopTitle || "(Chưa rõ)"}`,
      `Khách hàng: ${data.customerName || "Khách"} — SĐT/Zalo: ${data.customerPhone}`,
      data.note ? `Ghi chú: ${data.note}` : "",
    ],
    setting
  ).catch(() => undefined);

  return NextResponse.json({ alert }, { status: 201 });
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
