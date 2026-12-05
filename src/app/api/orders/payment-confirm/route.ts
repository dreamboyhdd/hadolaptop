import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { formatVnd } from "@/lib/format";
import { sendShopAlertNotification } from "@/lib/integrations";

const confirmSchema = z.object({
  orderCode: z.string().trim().min(4, "Thiếu mã đơn hàng").max(40),
  phone: z.string().trim().max(20).optional().default(""),
  action: z.enum(["check", "report_transferred"]).optional().default("check"),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`pay_confirm:${ip}`, 30, 5 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Bạn kiểm tra quá nhanh. Vui lòng đợi ít phút." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Thông tin kiểm tra chưa hợp lệ" },
      { status: 400 }
    );
  }

  const code = parsed.data.orderCode.replace(/^#/, "").toUpperCase();
  const normalizedPhone = parsed.data.phone.replace(/[\s.-]+/g, "");

  const order = await prisma.order.findFirst({
    where: normalizedPhone
      ? { orderCode: code, customerPhone: normalizedPhone }
      : { orderCode: code },
    select: {
      id: true,
      orderCode: true,
      customerName: true,
      customerPhone: true,
      paymentMethod: true,
      paymentStatus: true,
      depositAmount: true,
      totalAmount: true,
      status: true,
      updatedAt: true,
    },
  });

  if (!order) {
    return NextResponse.json(
      { error: "Không tìm thấy đơn hàng khớp mã đơn và số điện thoại." },
      { status: 404 }
    );
  }

  if (
    parsed.data.action === "report_transferred" &&
    order.status !== "CANCELLED" &&
    (order.paymentStatus === "UNPAID" || order.paymentStatus === "PAYMENT_ISSUE")
  ) {
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { paymentStatus: "CUSTOMER_REPORTED" },
      select: {
        orderCode: true,
        paymentMethod: true,
        paymentStatus: true,
        depositAmount: true,
        totalAmount: true,
        status: true,
        updatedAt: true,
      },
    });

    const isDeposit = order.paymentMethod === "COD" && order.depositAmount > 0;
    const expectedAmount = isDeposit ? order.depositAmount : order.totalAmount;

    prisma.siteSetting
      .findUnique({ where: { id: "default" } })
      .then((setting) =>
        sendShopAlertNotification(
          isDeposit
            ? "💸 KHÁCH BÁO ĐÃ CỌC GIAO HÀNG COD"
            : "💸 KHÁCH BÁO ĐÃ CHUYỂN KHOẢN VIETQR",
          [
            `🧾 Mã đơn: #${order.orderCode}`,
            `👤 Khách: ${order.customerName} (${order.customerPhone})`,
            `💰 Số tiền cần đối soát: ${formatVnd(expectedAmount)}`,
            `👉 Vào trang Admin > Đơn hàng để xác nhận thanh toán cho khách kiểm tra.`,
          ],
          setting
        )
      )
      .catch(() => undefined);

    return NextResponse.json({ payment: updated });
  }

  return NextResponse.json({
    payment: {
      orderCode: order.orderCode,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      depositAmount: order.depositAmount,
      totalAmount: order.totalAmount,
      status: order.status,
      updatedAt: order.updatedAt,
    },
  });
}
