import { prisma } from "./prisma";
import { DEFAULT_BRAND } from "./brand-defaults";

export interface EmailSendResult {
  sent: boolean;
  provider: "resend" | "none";
  error?: string;
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const setting = await prisma.siteSetting
    .findUnique({
      where: { id: "default" },
      select: { storeName: true, phone: true, supportEmail: true },
    })
    .catch(() => null);

  const storeName = setting?.storeName || DEFAULT_BRAND.storeName;
  const phone = setting?.phone || DEFAULT_BRAND.phone;
  const from =
    process.env.EMAIL_FROM?.trim() ||
    (setting?.supportEmail?.trim()
      ? `${storeName} <${setting.supportEmail.trim()}>`
      : `${storeName} <onboarding@resend.dev>`);

  if (!apiKey) {
    return { sent: false, provider: "none" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: `Đặt lại mật khẩu tài khoản ${storeName}`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0e1c30;color:#eef3fb;border-radius:12px;">
            <h2 style="color:#f2b134;margin-top:0;">Đặt lại mật khẩu</h2>
            <p>Xin chào <strong>${params.name}</strong>,</p>
            <p>Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản tại <strong>${storeName}</strong>. Bấm nút bên dưới để tạo mật khẩu mới (hiệu lực trong 15 phút):</p>
            <p style="margin:24px 0;">
              <a href="${params.resetUrl}" style="background:#f2b134;color:#09111e;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block;">
                Đặt Lại Mật Khẩu
              </a>
            </p>
            <p style="font-size:12px;color:#9cb0cb;">Nếu bạn không yêu cầu thao tác này, hãy bỏ qua email này. Hotline hỗ trợ: ${phone}.</p>
          </div>
        `,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return { sent: false, provider: "resend", error: `HTTP ${res.status}: ${errText}` };
    }

    return { sent: true, provider: "resend" };
  } catch (err) {
    return {
      sent: false,
      provider: "resend",
      error: err instanceof Error ? err.message : "Email error",
    };
  }
}
