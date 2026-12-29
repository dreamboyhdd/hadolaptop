import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ADMIN_COOKIE_NAME, signAdminToken } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/turnstile";
import { normalizeAdminRole } from "@/lib/admin-rbac";

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
  rememberMe: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await checkRateLimitAsync(`admin-login:${ip}`, 10, 5 * 60 * 1000))) {
    return NextResponse.json(
      { error: "Quá nhiều lần thử đăng nhập. Vui lòng đợi 5 phút." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Vui lòng nhập tài khoản và mật khẩu." }, { status: 400 });
  }

  const user = await prisma.adminUser.findUnique({
    where: { username: parsed.data.username },
  });

  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return NextResponse.json({ error: "Sai tài khoản hoặc mật khẩu." }, { status: 401 });
  }
  if (!user.isActive) {
    return NextResponse.json(
      { error: "Tài khoản nhân viên đã bị khóa. Vui lòng liên hệ Chủ shop." },
      { status: 403 }
    );
  }

  const role = normalizeAdminRole(user.role);
  await prisma.adminUser
    .update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
    .catch(() => undefined);

  const rememberMe = parsed.data.rememberMe;
  const token = await signAdminToken(
    {
      sub: user.id,
      username: user.username,
      displayName: user.displayName,
      role,
    },
    rememberMe
  );

  const res = NextResponse.json({
    ok: true,
    rememberMe,
    user: { username: user.username, displayName: user.displayName, role },
  });

  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(rememberMe ? { maxAge: 60 * 60 * 24 * 30 } : {}),
  });

  return res;
}
