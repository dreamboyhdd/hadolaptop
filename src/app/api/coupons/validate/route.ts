import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { computeCouponDiscount } from "@/lib/coupon";

const validateSchema = z.object({
  code: z.string().trim().min(2, "Vui lòng nhập mã giảm giá").max(40),
  subtotal: z.coerce.number().int().min(0),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = validateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Mã không hợp lệ" },
      { status: 400 }
    );
  }

  const normalizedCode = parsed.data.code.toUpperCase();
  const coupon = await prisma.coupon.findUnique({
    where: { code: normalizedCode },
  });

  if (!coupon) {
    return NextResponse.json(
      { error: "Mã giảm giá không tồn tại." },
      { status: 404 }
    );
  }

  const check = computeCouponDiscount(coupon, parsed.data.subtotal);
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  return NextResponse.json({
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
    },
    discountAmount: check.discountAmount,
  });
}
