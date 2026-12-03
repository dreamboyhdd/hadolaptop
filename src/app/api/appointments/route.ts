import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizeStringsDeep } from "@/lib/format";
import { sendShopAlertNotification } from "@/lib/integrations";

const appointmentSchema = z.object({
  type: z.enum(["VIEW_LAPTOP", "REPAIR_SERVICE"]).default("VIEW_LAPTOP"),
  customerName: z.string().trim().min(2, "Vui lòng nhập họ tên").max(80),
  customerPhone: z
    .string()
    .trim()
    .regex(/^(0|\+84)[0-9]{8,10}$/, "Số điện thoại chưa đúng định dạng"),
  scheduledDate: z.string().trim().min(8, "Vui lòng chọn ngày hẹn").max(20),
  timeSlot: z.string().trim().min(3, "Vui lòng chọn khung giờ").max(40),
  laptopId: z.string().trim().optional().default(""),
  note: z.string().trim().max(500).optional().default(""),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const appointments = await prisma.storeAppointment.findMany({
    orderBy: [{ scheduledDate: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  return NextResponse.json({ appointments });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`appt:${ip}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Bạn đặt lịch quá nhiều lần. Vui lòng đợi ít phút." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = appointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Thông tin đặt lịch chưa đúng" },
      { status: 400 }
    );
  }

  const [data, customerSession] = [
    sanitizeStringsDeep(parsed.data),
    await getCustomerSession(),
  ];
  let laptopTitle = "";
  if (data.laptopId) {
    const laptop = await prisma.laptopPost.findUnique({
      where: { id: data.laptopId },
      select: { title: true },
    });
    laptopTitle = laptop?.title || "";
  }

  const appointment = await prisma.storeAppointment.create({
    data: {
      userId: customerSession?.sub || null,
      type: data.type,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      scheduledDate: data.scheduledDate,
      timeSlot: data.timeSlot,
      laptopId: data.laptopId || null,
      laptopTitle,
      note: data.note,
      status: "PENDING",
    },
  });

  prisma.siteSetting
    .findUnique({ where: { id: "default" } })
    .then((setting) =>
      sendShopAlertNotification(
        "📅 LỊCH HẸN KHÁCH ĐẾN CỬA HÀNG",
        [
          `📌 Loại: ${
            appointment.type === "VIEW_LAPTOP"
              ? "Xem & Test máy tại shop"
              : "Vệ sinh / Nâng cấp / Sửa chữa"
          }`,
          `👤 Khách: ${appointment.customerName} (${appointment.customerPhone})`,
          `🕒 Thời gian: ${appointment.timeSlot} ngày ${appointment.scheduledDate}`,
          laptopTitle ? `💻 Máy hẹn xem: ${laptopTitle}` : "",
          appointment.note ? `📝 Ghi chú: ${appointment.note}` : "",
        ],
        setting
      )
    )
    .catch(() => undefined);

  return NextResponse.json({ appointment }, { status: 201 });
}
