import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signCustomerToken, USER_COOKIE_NAME } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/turnstile";

const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Vui lòng nhập Email hoặc Số điện thoại"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
  rememberMe: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await checkRateLimitAsync(`user-login:${ip}`, 12, 5 * 60 * 1000))) {
    return NextResponse.json(
      { error: "Bạn thử đăng nhập quá nhiều lần. Vui lòng đợi 5 phút." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Thiếu thông tin đăng nhập." },
      { status: 400 }
    );
  }

  const identifier = parsed.data.identifier.toLowerCase();
  const user = await prisma.customerUser.findFirst({
    where: {
      OR: [{ email: identifier }, { phone: parsed.data.identifier }],
    },
  });

  if (!user) {
    return NextResponse.json(
      { error: "Tài khoản hoặc mật khẩu không chính xác." },
      { status: 401 }
    );
  }

  if (!user.passwordHash) {
    return NextResponse.json(
      {
        error:
          "Tài khoản này đăng ký bằng Google. Vui lòng bấm Đăng nhập bằng Google hoặc dùng Quên mật khẩu để tạo mật khẩu.",
      },
      { status: 400 }
    );
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    return NextResponse.json(
      { error: "Tài khoản hoặc mật khẩu không chính xác." },
      { status: 401 }
    );
  }

  const rememberMe = parsed.data.rememberMe;
  const token = await signCustomerToken(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
    },
    rememberMe
  );

  const res = NextResponse.json({
    ok: true,
    rememberMe,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      defaultAddress: user.defaultAddress,
      avatarUrl: user.avatarUrl,
    },
  });

  res.cookies.set(USER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(rememberMe ? { maxAge: 60 * 60 * 24 * 30 } : {}),
  });

  return res;
}
