import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signCustomerToken, USER_COOKIE_NAME } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/turnstile";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập họ tên (ít nhất 2 ký tự)").max(100),
  email: z.string().trim().email("Email chưa đúng định dạng").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^(0|\+84)[0-9]{8,10}$/, "Số điện thoại chưa đúng định dạng Việt Nam")
    .optional()
    .or(z.literal("")),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự").max(100),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await checkRateLimitAsync(`user-reg:${ip}`, 10, 10 * 60 * 1000))) {
    return NextResponse.json(
      { error: "Bạn thao tác quá nhanh. Vui lòng thử lại sau vài phút." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Thông tin đăng ký chưa hợp lệ." },
      { status: 400 }
    );
  }

  const { name, email, password } = parsed.data;
  const phone = parsed.data.phone ? parsed.data.phone : null;

  const existingEmail = await prisma.customerUser.findUnique({ where: { email } });
  if (existingEmail) {
    return NextResponse.json(
      { error: "Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng Quên mật khẩu." },
      { status: 409 }
    );
  }

  if (phone) {
    const existingPhone = await prisma.customerUser.findUnique({ where: { phone } });
    if (existingPhone) {
      return NextResponse.json(
        { error: "Số điện thoại này đã được liên kết với một tài khoản khác." },
        { status: 409 }
      );
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.customerUser.create({
    data: { name, email, phone, passwordHash },
  });

  const token = await signCustomerToken({
    sub: user.id,
    email: user.email,
    name: user.name,
  });

  const res = NextResponse.json(
    {
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        defaultAddress: user.defaultAddress,
        avatarUrl: user.avatarUrl,
      },
    },
    { status: 201 }
  );

  res.cookies.set(USER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return res;
}
