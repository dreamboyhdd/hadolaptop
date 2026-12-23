import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sendPhoneNotification, syncOrderToGoogleSheets, type OrderWithItems } from "@/lib/integrations";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";

const testSchema = z.object({
  target: z.enum(["sheets", "notify"]),
});

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = testSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Target không hợp lệ" }, { status: 400 });
  }

  const setting = await prisma.siteSetting.findUnique({ where: { id: "default" } });
  const now = new Date();
  const sampleOrder: OrderWithItems = {
    id: "test-order",
    orderCode: "TEST-0001",
    userId: null,
    customerName: "Khách Test Hệ Thống",
    customerPhone: setting?.phone || DEFAULT_BRAND.phone,
    deliveryMethod: "SHOP_PICKUP",
    shippingAddress: setting?.address || DEFAULT_BRAND.address,
    paymentMethod: "COD",
    paymentStatus: "UNPAID",
    depositAmount: 0,
    note: "Tin nhắn kiểm tra kết nối từ trang Admin",
    couponCode: "",
    discountAmount: 0,
    totalAmount: 10900000,
    status: "NEW",
    sheetsStatus: "PENDING",
    sheetsError: null,
    notifyStatus: "PENDING",
    notifyError: null,
    createdAt: now,
    updatedAt: now,
    items: [
      {
        id: "test-item",
        orderId: "test-order",
        laptopId: null,
        titleSnapshot: "Dell Latitude 7420 Carbon (Test)",
        slugSnapshot: "test-laptop",
        priceSnapshot: 10900000,
        upgradeSummary: "",
        unitExtraPrice: 0,
        quantity: 1,
        serialNumber: "",
        warrantyMonths: 12,
        warrantyExpiresAt: null,
        warrantyNotes: "",
      },
    ],
  };

  const result =
    parsed.data.target === "sheets"
      ? await syncOrderToGoogleSheets(sampleOrder, setting)
      : await sendPhoneNotification(sampleOrder, setting);

  return NextResponse.json({ result });
}
