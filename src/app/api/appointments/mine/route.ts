import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";
import { sendShopAlertNotification } from "@/lib/integrations";

const customerPatchSchema = z.discriminatedUnion("action", [
  z.object({
    id: z.string().min(1),
    action: z.literal("cancel"),
  }),
  z.object({
    id: z.string().min(1),
    action: z.literal("reschedule"),
    scheduledDate: z.string().trim().min(8, "Vui lòng chọn ngày hẹn").max(20),
    timeSlot: z.string().trim().min(3, "Vui lòng chọn khung giờ").max(40),
    note: z.string().trim().max(500).optional().default(""),
  }),
]);

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "Vui lòng đăng nhập" }, { status: 401 });
  }

  const user = await prisma.customerUser.findUnique({
    where: { id: session.sub },
    select: { id: true, phone: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Tài khoản không tồn tại" }, { status: 401 });
  }

  const appointments = await prisma.storeAppointment.findMany({
    where: {
      OR: [
        { userId: user.id },
        ...(user.phone ? [{ customerPhone: user.phone }] : []),
      ],
    },
    orderBy: [{ scheduledDate: "desc" }, { createdAt: "desc" }],
    take: 50,
  });

  return NextResponse.json({ appointments });
}

export async function PATCH(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "Vui lòng đăng nhập" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = customerPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu cập nhật lịch hẹn không hợp lệ" },
      { status: 400 }
    );
  }

  const [user, existing] = await Promise.all([
    prisma.customerUser.findUnique({
      where: { id: session.sub },
      select: { id: true, phone: true },
    }),
    prisma.storeAppointment.findUnique({
      where: { id: parsed.data.id },
    }),
  ]);

  if (!user || !existing) {
    return NextResponse.json({ error: "Không tìm thấy lịch hẹn." }, { status: 404 });
  }

  const isOwner =
    existing.userId === user.id ||
    Boolean(user.phone && existing.customerPhone === user.phone);
  if (!isOwner) {
    return NextResponse.json({ error: "Bạn không có quyền thao tác lịch hẹn này." }, { status: 403 });
  }

  if (existing.status === "COMPLETED" || existing.status === "CANCELLED") {
    return NextResponse.json(
      { error: "Lịch hẹn đã hoàn thành hoặc đã hủy, không thể thay đổi." },
      { status: 400 }
    );
  }

  if (parsed.data.action === "cancel") {
    const updated = await prisma.storeAppointment.update({
      where: { id: existing.id },
      data: {
        status: "CANCELLED",
        userId: existing.userId || user.id,
      },
    });

    prisma.siteSetting
      .findUnique({ where: { id: "default" } })
      .then((setting) =>
        sendShopAlertNotification(
          "🚫 KHÁCH HÀNG ĐÃ HỦY LỊCH HẸN",
          [
            `👤 Khách: ${updated.customerName} (${updated.customerPhone})`,
            `🕒 Lịch cũ: ${updated.timeSlot} ngày ${updated.scheduledDate}`,
            updated.laptopTitle ? `💻 Máy: ${updated.laptopTitle}` : "",
          ],
          setting
        )
      )
      .catch(() => undefined);

    return NextResponse.json({ appointment: updated });
  }

  const clean = sanitizeStringsDeep(parsed.data);
  const updated = await prisma.storeAppointment.update({
    where: { id: existing.id },
    data: {
      scheduledDate: clean.scheduledDate,
      timeSlot: clean.timeSlot,
      note: clean.note,
      status: "PENDING",
      userId: existing.userId || user.id,
    },
  });

  prisma.siteSetting
    .findUnique({ where: { id: "default" } })
    .then((setting) =>
      sendShopAlertNotification(
        "🔄 KHÁCH HÀNG ĐỔI LỊCH HẸN",
        [
          `👤 Khách: ${updated.customerName} (${updated.customerPhone})`,
          `🕒 Lịch mới: ${updated.timeSlot} ngày ${updated.scheduledDate}`,
          updated.laptopTitle ? `💻 Máy: ${updated.laptopTitle}` : "",
          updated.note ? `📝 Ghi chú: ${updated.note}` : "",
        ],
        setting
      )
    )
    .catch(() => undefined);

  return NextResponse.json({ appointment: updated });
}
