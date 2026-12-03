import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";

const couponSchema = z.object({
  code: z.string().trim().min(3, "Mã tối thiểu 3 ký tự").max(30),
  description: z.string().trim().max(200).optional().default(""),
  discountType: z.enum(["FIXED", "PERCENT"]).default("FIXED"),
  discountValue: z.coerce.number().int().min(1),
  minOrderAmount: z.coerce.number().int().min(0).optional().default(0),
  maxDiscount: z.union([z.coerce.number().int().min(0), z.null()]).optional(),
  maxUses: z.coerce.number().int().min(1).optional().default(100),
  isActive: z.boolean().optional().default(true),
  expiresAt: z.string().nullable().optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ coupons });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu mã giảm giá không hợp lệ" },
      { status: 400 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);
  const upperCode = data.code.toUpperCase().replace(/\s+/g, "");

  try {
    const coupon = await prisma.coupon.create({
      data: {
        code: upperCode,
        description: data.description,
        discountType: data.discountType,
        discountValue: data.discountValue,
        minOrderAmount: data.minOrderAmount,
        maxDiscount: data.maxDiscount && data.maxDiscount > 0 ? data.maxDiscount : null,
        maxUses: data.maxUses,
        isActive: data.isActive,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      },
    });
    return NextResponse.json({ coupon }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Mã giảm giá này đã tồn tại." },
      { status: 409 }
    );
  }
}
