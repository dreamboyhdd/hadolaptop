import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";
import { invalidateStoreShellCache } from "@/lib/store-data";
import { logAdminAction } from "@/lib/admin-audit";

const posOrderSchema = z.object({
  laptopId: z.string().min(1, "Vui lòng chọn laptop"),
  customerName: z.string().trim().min(2, "Vui lòng nhập tên khách hàng"),
  customerPhone: z.string().trim().min(8, "Số điện thoại không hợp lệ"),
  serialNumber: z.string().trim().max(120).optional().default(""),
  warrantyMonths: z.coerce.number().int().min(1).max(36).default(12),
  upgradeSummary: z.string().trim().max(250).optional().default(""),
  unitExtraPrice: z.coerce.number().int().min(0).default(0),
  discountAmount: z.coerce.number().int().min(0).default(0),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "COD"]).default("CASH"),
  note: z.string().trim().max(500).optional().default(""),
  markLaptopSold: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = posOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu đơn tại quầy không hợp lệ" },
      { status: 400 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);
  const laptop = await prisma.laptopPost.findUnique({
    where: { id: data.laptopId },
  });
  if (!laptop) {
    return NextResponse.json({ error: "Không tìm thấy sản phẩm" }, { status: 404 });
  }

  const now = new Date();
  const effectivePrice =
    laptop.flashSalePrice != null &&
    laptop.flashSalePrice > 0 &&
    laptop.flashSalePrice < laptop.price &&
    laptop.flashSaleEndsAt != null &&
    laptop.flashSaleEndsAt > now
      ? laptop.flashSalePrice
      : laptop.price;

  const totalAmount = Math.max(
    0,
    effectivePrice + data.unitExtraPrice - data.discountAmount
  );

  const expiresAt = new Date(now);
  expiresAt.setMonth(expiresAt.getMonth() + data.warrantyMonths);

  const orderCode = `POS-${now.getFullYear().toString().slice(-2)}${String(
    now.getMonth() + 1
  ).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;

  const resolvedSerial = data.serialNumber || laptop.serialNumber || "";

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderCode,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        deliveryMethod: "SHOP_PICKUP",
        shippingAddress: "Mua trực tiếp tại cửa hàng",
        paymentMethod: data.paymentMethod,
        paymentStatus: "PAID",
        discountAmount: data.discountAmount,
        note: data.note || "Đơn tạo tại quầy (POS)",
        totalAmount,
        status: "COMPLETED",
        items: {
          create: [
            {
              laptopId: laptop.id,
              titleSnapshot: laptop.title,
              slugSnapshot: laptop.slug,
              priceSnapshot: effectivePrice,
              upgradeSummary: data.upgradeSummary,
              unitExtraPrice: data.unitExtraPrice,
              quantity: 1,
              serialNumber: resolvedSerial,
              warrantyMonths: data.warrantyMonths,
              warrantyExpiresAt: expiresAt,
            },
          ],
        },
      },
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

    await tx.laptopPost.update({
      where: { id: laptop.id },
      data: {
        ordersCount: { increment: 1 },
        ...(resolvedSerial ? { serialNumber: resolvedSerial } : {}),
        ...(data.markLaptopSold ? { status: "SOLD" } : {}),
      },
    });

    return created;
  });

  invalidateStoreShellCache();
  await logAdminAction(
    session,
    "CREATE_POS_ORDER",
    order.orderCode,
    `${data.customerName} (${data.customerPhone}) - ${totalAmount.toLocaleString("vi-VN")}đ`
  );
  return NextResponse.json({ order }, { status: 201 });
}
