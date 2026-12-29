import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { sanitizeStringsDeep } from "@/lib/format";
import { enqueueJob } from "@/lib/job-queue";
import { getClientIp, verifyTurnstileToken } from "@/lib/turnstile";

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
  websiteTrap: z.string().optional(),
  turnstileToken: z.string().optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const appointments = await prisma.storeAppointment.findMany({
    orderBy: [{ scheduledDate: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ appointments });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await checkRateLimitAsync(`appt:${ip}`, 10, 10 * 60 * 1000))) {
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

  if (parsed.data.websiteTrap && parsed.data.websiteTrap.trim() !== "") {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ" }, { status: 400 });
  }

  const turnstile = await verifyTurnstileToken({
    token: parsed.data.turnstileToken,
    expectedAction: "appointment",
    clientIp: ip,
  });
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error || "Xác minh bảo mật thất bại." },
      { status: 403 }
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

  await enqueueJob("shop.alert", {
    title: "📅 LỊCH HẸN KHÁCH ĐẾN CỬA HÀNG",
    lines: [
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
    pushBody: `${appointment.customerName} (${appointment.customerPhone}) • ${appointment.timeSlot} ${appointment.scheduledDate}`,
    pushUrl: "/admin",
  }).catch(() => undefined);

  return NextResponse.json({ appointment }, { status: 201 });
}
