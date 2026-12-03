import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCustomerSession, signCustomerToken, USER_COOKIE_NAME } from "@/lib/auth";

const updateMeSchema = z.object({
  name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^(0|\+84)[0-9]{8,10}$/, "Số điện thoại chưa đúng định dạng")
    .optional()
    .or(z.literal("")),
  defaultAddress: z.string().trim().max(300).default(""),
});

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  const user = await prisma.customerUser.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      avatarUrl: true,
      defaultAddress: true,
      passwordHash: true,
      googleId: true,
      createdAt: true,
      orders: {
        include: { items: true },
        orderBy: { createdAt: "desc" },
        take: 30,
      },
    },
  });

  if (!user) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      defaultAddress: user.defaultAddress,
      hasPassword: Boolean(user.passwordHash),
      googleLinked: Boolean(user.googleId),
      createdAt: user.createdAt,
    },
    orders: user.orders,
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateMeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Thông tin cập nhật không hợp lệ." },
      { status: 400 }
    );
  }

  const phone = parsed.data.phone ? parsed.data.phone : null;
  if (phone) {
    const conflict = await prisma.customerUser.findFirst({
      where: { phone, id: { not: session.sub } },
    });
    if (conflict) {
      return NextResponse.json(
        { error: "Số điện thoại này đang thuộc về tài khoản khác." },
        { status: 409 }
      );
    }
  }

  const updated = await prisma.customerUser.update({
    where: { id: session.sub },
    data: {
      name: parsed.data.name,
      phone,
      defaultAddress: parsed.data.defaultAddress,
    },
  });

  const token = await signCustomerToken({
    sub: updated.id,
    email: updated.email,
    name: updated.name,
  });

  const res = NextResponse.json({
    ok: true,
    user: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      phone: updated.phone,
      avatarUrl: updated.avatarUrl,
      defaultAddress: updated.defaultAddress,
    },
  });

  res.cookies.set(USER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return res;
}
