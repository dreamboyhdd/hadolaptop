import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sendPhoneNotification, syncOrderToGoogleSheets } from "@/lib/integrations";

const patchOrderSchema = z.object({
  status: z.enum(["NEW", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"]).optional(),
  paymentStatus: z
    .enum(["UNPAID", "CUSTOMER_REPORTED", "DEPOSIT_PAID", "PAID", "PAYMENT_ISSUE"])
    .optional(),
  action: z.enum(["retry_sheets", "retry_notify"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ" }, { status: 400 });
  }

  const existing = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy đơn hàng" }, { status: 404 });
  }

  const setting = await prisma.siteSetting.findUnique({ where: { id: "default" } });

  if (parsed.data.action === "retry_sheets") {
    const res = await syncOrderToGoogleSheets(existing, setting);
    const order = await prisma.order.update({
      where: { id },
      data: { sheetsStatus: res.status, sheetsError: res.error || null },
      include: { items: true },
    });
    return NextResponse.json({ order, result: res });
  }

  if (parsed.data.action === "retry_notify") {
    const res = await sendPhoneNotification(existing, setting);
    const order = await prisma.order.update({
      where: { id },
      data: { notifyStatus: res.status, notifyError: res.error || null },
      include: { items: true },
    });
    return NextResponse.json({ order, result: res });
  }

  const updateData: { status?: string; paymentStatus?: string } = {};
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.paymentStatus !== undefined) {
    updateData.paymentStatus = parsed.data.paymentStatus;
  }

  const order = await prisma.order.update({
    where: { id },
    data: updateData,
    include: { items: true },
  });

  return NextResponse.json({ order });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.order.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy đơn hàng" }, { status: 404 });
  }

  await prisma.order.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
