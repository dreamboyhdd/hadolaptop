import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/turnstile";

const lookupSchema = z
  .object({
    orderCode: z.string().trim().max(40).optional().default(""),
    phone: z.string().trim().max(20).optional().default(""),
  })
  .refine(
    (v) => v.orderCode.trim().length >= 4 || v.phone.trim().length >= 8,
    {
      message:
        "Vui lòng nhập Mã đơn hàng (tối thiểu 4 ký tự) hoặc Số điện thoại (tối thiểu 8 số).",
    }
  );

function buildPhoneVariants(rawPhone: string): string[] {
  const clean = rawPhone.replace(/[\s.-]+/g, "");
  if (!clean) return [];
  const variants = new Set<string>([clean]);
  if (clean.startsWith("+84") && clean.length >= 11) {
    variants.add("0" + clean.slice(3));
  } else if (clean.startsWith("84") && clean.length >= 10) {
    variants.add("0" + clean.slice(2));
    variants.add("+" + clean);
  } else if (clean.startsWith("0") && clean.length >= 9) {
    variants.add("+84" + clean.slice(1));
  }
  return Array.from(variants);
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await checkRateLimitAsync(`order_lookup:${ip}`, 20, 5 * 60 * 1000))) {
    return NextResponse.json(
      { error: "Bạn tra cứu quá nhanh. Vui lòng đợi ít phút." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = lookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Vui lòng nhập Mã đơn hàng hoặc Số điện thoại đặt hàng",
      },
      { status: 400 }
    );
  }

  const cleanCode = parsed.data.orderCode
    .trim()
    .replace(/^#/, "")
    .toUpperCase();
  const phoneVariants = buildPhoneVariants(parsed.data.phone.trim());

  const where: {
    orderCode?: string;
    customerPhone?: { in: string[] };
  } = {};

  if (cleanCode.length >= 4) {
    where.orderCode = cleanCode;
  }
  if (phoneVariants.length > 0) {
    where.customerPhone = { in: phoneVariants };
  }

  const orders = await prisma.order.findMany({
    where,
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  if (orders.length === 0) {
    return NextResponse.json(
      {
        error: cleanCode
          ? `Không tìm thấy đơn hàng #${cleanCode}. Vui lòng kiểm tra lại.`
          : "Không tìm thấy đơn hàng nào gắn với số điện thoại này.",
      },
      { status: 404 }
    );
  }

  const mapped = orders.map((order) => ({
    orderCode: order.orderCode,
    customerName: order.customerName,
    deliveryMethod: order.deliveryMethod,
    shippingAddress: order.shippingAddress,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    depositAmount: order.depositAmount,
    couponCode: order.couponCode,
    discountAmount: order.discountAmount,
    totalAmount: order.totalAmount,
    status: order.status,
    createdAt: order.createdAt,
    items: order.items,
  }));

  return NextResponse.json({
    orders: mapped,
    order: mapped[0],
  });
}
