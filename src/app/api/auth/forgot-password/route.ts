import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/turnstile";
import { sendPasswordResetEmail } from "@/lib/mailer";

const forgotSchema = z.object({
  email: z.string().trim().email("Vui lòng nhập Email hợp lệ").toLowerCase(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await checkRateLimitAsync(`forgot-pwd:${ip}`, 6, 15 * 60 * 1000))) {
    return NextResponse.json(
      { error: "Bạn gửi yêu cầu quá nhiều lần. Vui lòng đợi 15 phút." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Email chưa hợp lệ." },
      { status: 400 }
    );
  }

  const user = await prisma.customerUser.findUnique({
    where: { email: parsed.data.email },
  });

  // Trả về thông báo chung để tránh lộ danh sách email đã đăng ký
  const genericMessage =
    "Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được tạo.";

  if (!user) {
    return NextResponse.json({ ok: true, message: genericMessage });
  }

  const rawToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  const origin = req.nextUrl.origin || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const resetUrl = `${origin}/tai-khoan/dat-lai-mat-khau?token=${rawToken}`;

  const mailRes = await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
  });

  // Ở môi trường dev/local chưa cấu hình RESEND_API_KEY, trả về link test để chủ shop/dev kiểm thử trực tiếp
  if (!mailRes.sent && process.env.NODE_ENV !== "production") {
    return NextResponse.json({
      ok: true,
      message:
        "Chưa cấu hình RESEND_API_KEY trong .env nên hệ thống hiển thị link đặt lại mật khẩu dùng thử cho môi trường local:",
      devResetUrl: resetUrl,
    });
  }

  return NextResponse.json({ ok: true, message: genericMessage });
}
