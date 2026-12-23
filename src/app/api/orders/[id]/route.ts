import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { ADMIN_ROLE_META } from "@/lib/admin-rbac";
import { logAdminAction } from "@/lib/admin-audit";
import { sendPhoneNotification, syncOrderToGoogleSheets } from "@/lib/integrations";

const patchOrderSchema = z.object({
  status: z.enum(["NEW", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"]).optional(),
  paymentStatus: z
    .enum(["UNPAID", "CUSTOMER_REPORTED", "DEPOSIT_PAID", "PAID", "PAYMENT_ISSUE"])
    .optional(),
  action: z.enum(["retry_sheets", "retry_notify"]).optional(),
  itemWarranty: z
    .object({
      itemId: z.string().min(1),
      serialNumber: z.string().max(120).optional(),
      warrantyMonths: z.coerce.number().int().min(1).max(36).optional(),
      warrantyNotes: z.string().max(500).optional(),
    })
    .optional(),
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

  if (parsed.data.itemWarranty) {
    const { itemId, serialNumber, warrantyMonths, warrantyNotes } =
      parsed.data.itemWarranty;
    const targetItem = existing.items.find((i) => i.id === itemId);
    if (!targetItem) {
      return NextResponse.json(
        { error: "Không tìm thấy sản phẩm trong đơn hàng" },
        { status: 404 }
      );
    }
    const months = warrantyMonths ?? targetItem.warrantyMonths ?? 12;
    const expiresAt = new Date(existing.createdAt);
    expiresAt.setMonth(expiresAt.getMonth() + months);

    await prisma.orderItem.update({
      where: { id: itemId },
      data: {
        ...(serialNumber !== undefined ? { serialNumber: serialNumber.trim() } : {}),
        ...(warrantyMonths !== undefined
          ? { warrantyMonths: months, warrantyExpiresAt: expiresAt }
          : {}),
        ...(warrantyNotes !== undefined ? { warrantyNotes: warrantyNotes.trim() } : {}),
      },
    });
  }

  const updateData: { status?: string; paymentStatus?: string } = {};
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.paymentStatus !== undefined) {
    updateData.paymentStatus = parsed.data.paymentStatus;
  }

  const order = await prisma.order.update({
    where: { id },
    data: updateData,
    include: {
      items: {
        include: {
          laptop: {
            select: { slug: true, coverImageUrl: true, title: true },
          },
        },
      },
    },
  });

  await logAdminAction(
    session,
    "UPDATE_ORDER",
    order.orderCode,
    JSON.stringify({ ...updateData, hasWarrantyUpdate: Boolean(parsed.data.itemWarranty) })
  );

  return NextResponse.json({ order });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ADMIN_ROLE_META[session.role].canDeleteCritical) {
    return NextResponse.json(
      { error: "Chỉ Chủ shop (OWNER) mới được xóa đơn hàng." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const existing = await prisma.order.findUnique({
    where: { id },
    select: { id: true, orderCode: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy đơn hàng" }, { status: 404 });
  }

  await prisma.order.delete({ where: { id } });
  await logAdminAction(session, "DELETE_ORDER", existing.orderCode, "Xóa đơn hàng");
  return NextResponse.json({ ok: true });
}
