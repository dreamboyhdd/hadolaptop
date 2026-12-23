import { prisma } from "./prisma";
import { DEFAULT_BRAND } from "./brand-defaults";
import { formatVnd } from "./format";

export interface EmailSendResult {
  sent: boolean;
  provider: "resend" | "none";
  error?: string;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function getMailerStoreContext() {
  const setting = await prisma.siteSetting
    .findUnique({
      where: { id: "default" },
      select: {
        storeName: true,
        tagline: true,
        phone: true,
        supportEmail: true,
        zaloUrl: true,
        address: true,
        googleMapUrl: true,
        workingHours: true,
        siteUrl: true,
      },
    })
    .catch(() => null);

  const storeName = setting?.storeName || DEFAULT_BRAND.storeName;
  const tagline = setting?.tagline || DEFAULT_BRAND.tagline;
  const phone = setting?.phone || DEFAULT_BRAND.phone;
  const zaloUrl = setting?.zaloUrl || DEFAULT_BRAND.zaloUrl;
  const address = setting?.address || DEFAULT_BRAND.address;
  const googleMapUrl = setting?.googleMapUrl || DEFAULT_BRAND.googleMapUrl;
  const workingHours = setting?.workingHours || DEFAULT_BRAND.workingHours;
  const siteUrl = (setting?.siteUrl || process.env.NEXT_PUBLIC_SITE_URL || "https://hadolaptop.shop").replace(/\/+$/, "");
  const from =
    process.env.EMAIL_FROM?.trim() ||
    (setting?.supportEmail?.trim()
      ? `${storeName} <${setting.supportEmail.trim()}>`
      : `${storeName} <onboarding@resend.dev>`);

  return { storeName, tagline, phone, zaloUrl, address, googleMapUrl, workingHours, siteUrl, from };
}

async function sendResendEmail(params: {
  from: string;
  to: string;
  subject: string;
  html: string;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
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
        from: params.from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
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

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<EmailSendResult> {
  const ctx = await getMailerStoreContext();
  return sendResendEmail({
    from: ctx.from,
    to: params.to,
    subject: `Đặt lại mật khẩu tài khoản ${ctx.storeName}`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0e1c30;color:#eef3fb;border-radius:12px;">
        <h2 style="color:#f2b134;margin-top:0;">Đặt lại mật khẩu</h2>
        <p>Xin chào <strong>${escapeHtml(params.name)}</strong>,</p>
        <p>Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản tại <strong>${escapeHtml(ctx.storeName)}</strong>. Bấm nút bên dưới để tạo mật khẩu mới (hiệu lực trong 15 phút):</p>
        <p style="margin:24px 0;">
          <a href="${escapeHtml(params.resetUrl)}" style="background:#f2b134;color:#09111e;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block;">
            Đặt Lại Mật Khẩu
          </a>
        </p>
        <p style="font-size:12px;color:#9cb0cb;">Nếu bạn không yêu cầu thao tác này, hãy bỏ qua email này. Hotline hỗ trợ: ${escapeHtml(ctx.phone)}.</p>
      </div>
    `,
  });
}

export async function sendStockAlertQuoteEmail(params: {
  to: string;
  customerName: string;
  laptopTitle: string;
  alertType: string;
  subject: string;
  quotedPrice?: number | null;
  originalPrice?: number | null;
  customMessage: string;
  productUrl?: string;
  coverImageUrl?: string | null;
  specs?: {
    cpu?: string;
    ram?: string;
    ssd?: string;
    gpu?: string;
    screen?: string;
    warranty?: string;
  } | null;
}): Promise<EmailSendResult> {
  const ctx = await getMailerStoreContext();
  const badgeMap: Record<string, string> = {
    PRICE_DROP: "BÁO GIÁ ƯU ĐÃI / GIẢM GIÁ",
    BACK_IN_STOCK: "THÔNG BÁO MÁY ĐÃ VỀ KHO",
    NEW_LAPTOP: "THÔNG TIN MÁY MỚI VỀ KHO",
    FLASH_SALE: "FLASH SALE / GIẢM GIÁ MỚI",
  };
  const badgeText = badgeMap[params.alertType] || "THÔNG BÁO TỪ HADO LAPTOP";
  const greetingName = params.customerName.trim() || "Quý khách";
  const targetUrl = params.productUrl || ctx.siteUrl;
  const formattedQuoted =
    typeof params.quotedPrice === "number" && params.quotedPrice > 0
      ? formatVnd(params.quotedPrice)
      : "";
  const hasSavings =
    typeof params.originalPrice === "number" &&
    typeof params.quotedPrice === "number" &&
    params.quotedPrice > 0 &&
    params.originalPrice > params.quotedPrice;
  const formattedOriginal = hasSavings ? formatVnd(params.originalPrice!) : "";
  const formattedSavings = hasSavings
    ? formatVnd(params.originalPrice! - params.quotedPrice!)
    : "";

  const resolvedCover = params.coverImageUrl
    ? params.coverImageUrl.startsWith("http")
      ? params.coverImageUrl
      : `${ctx.siteUrl}${params.coverImageUrl.startsWith("/") ? "" : "/"}${params.coverImageUrl}`
    : "";

  const messageHtml = escapeHtml(params.customMessage.trim()).replace(/\r?\n/g, "<br/>");

  const coverImageHtml = resolvedCover
    ? `
      <div style="margin:0 0 18px 0;border-radius:12px;overflow:hidden;border:1px solid #1e3352;background:#09111e;text-align:center;">
        <a href="${escapeHtml(targetUrl)}" style="text-decoration:none;display:block;">
          <img src="${escapeHtml(resolvedCover)}" alt="${escapeHtml(params.laptopTitle || ctx.storeName)}" style="width:100%;max-height:300px;object-fit:cover;display:block;" />
        </a>
      </div>
    `
    : "";

  const priceBlockHtml = formattedQuoted
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;background-color:#11233c;background-image:linear-gradient(135deg,#11233c 0%,#173257 100%);border:1px solid #264975;border-radius:12px;box-shadow:inset 0 1px 0 rgba(255,255,255,0.08);">
        <tr>
          <td style="padding:16px 18px;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#9cb0cb;margin-bottom:6px;font-weight:700;">
              Giá báo ưu đãi dành riêng cho bạn
            </div>
            <div style="font-size:24px;font-weight:800;color:#f2b134;line-height:1.2;">
              ${escapeHtml(formattedQuoted)}
              ${
                formattedOriginal
                  ? `<span style="font-size:14px;color:#8aa0bd;text-decoration:line-through;font-weight:500;margin-left:8px;">${escapeHtml(formattedOriginal)}</span>`
                  : ""
              }
            </div>
            ${
              formattedSavings
                ? `<div style="margin-top:8px;display:inline-block;padding:3px 10px;border-radius:999px;background:#12382c;border:1px solid #1f6f54;color:#34d399;font-size:11px;font-weight:700;">Tiết kiệm ngay ${escapeHtml(formattedSavings)}</div>`
                : ""
            }
          </td>
        </tr>
      </table>
    `
    : "";

  const specRows = [
    params.specs?.cpu ? ["Vi xử lý (CPU)", params.specs.cpu] : null,
    params.specs?.ram ? ["Bộ nhớ (RAM)", params.specs.ram] : null,
    params.specs?.ssd ? ["Ổ cứng (SSD)", params.specs.ssd] : null,
    params.specs?.gpu ? ["Card đồ họa", params.specs.gpu] : null,
    params.specs?.screen ? ["Màn hình", params.specs.screen] : null,
    params.specs?.warranty ? ["Bảo hành", params.specs.warranty] : null,
  ].filter((x): x is [string, string] => Boolean(x && x[1]?.trim()));

  const specsHtml =
    specRows.length > 0
      ? `
      <div style="margin:18px 0;">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#38bdf8;margin-bottom:8px;">
          Thông số cấu hình nổi bật
        </div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#0e1c30;border:1px solid #1e3352;border-radius:10px;overflow:hidden;">
          ${specRows
            .map(
              ([label, val], idx) => `
            <tr style="border-bottom:${idx === specRows.length - 1 ? "none" : "1px solid #192d4a"};">
              <td style="padding:9px 12px;font-size:12px;color:#9cb0cb;width:36%;font-weight:600;">${escapeHtml(label)}</td>
              <td style="padding:9px 12px;font-size:12px;color:#eef3fb;font-weight:700;">${escapeHtml(val)}</td>
            </tr>`
            )
            .join("")}
        </table>
      </div>
    `
      : "";

  const html = `
    <div style="margin:0;padding:28px 12px;background-color:#050b14;background-image:linear-gradient(180deg,#050b14 0%,#0a1628 100%);font-family:Inter,Arial,Helvetica,sans-serif;color:#eef3fb;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background-color:#0b1524;border:1px solid #223b5e;border-radius:16px;overflow:hidden;box-shadow:0 18px 42px rgba(0,0,0,0.48);">
        <!-- Top Website Header -->
        <tr>
          <td style="padding:16px 22px;background-color:#0e1c30;background-image:linear-gradient(90deg,#0e1c30 0%,#142a4a 50%,#0e1c30 100%);border-bottom:1px solid #1e3352;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="vertical-align:middle;">
                  <a href="${escapeHtml(ctx.siteUrl)}" style="text-decoration:none;font-size:17px;font-weight:800;color:#f2b134;letter-spacing:0.02em;">
                    ${escapeHtml(ctx.storeName)}
                  </a>
                  <div style="font-size:11px;color:#9cb0cb;margin-top:2px;">
                    ${escapeHtml(ctx.tagline)}
                  </div>
                </td>
                <td align="right" style="vertical-align:middle;font-size:11px;white-space:nowrap;">
                  <a href="${escapeHtml(ctx.siteUrl)}/laptop" style="color:#38bdf8;text-decoration:none;font-weight:700;margin-left:10px;">Kho máy</a>
                  <a href="${escapeHtml(ctx.siteUrl)}/so-sanh" style="color:#cbd5e1;text-decoration:none;font-weight:600;margin-left:10px;">So sánh</a>
                  <a href="${escapeHtml(ctx.siteUrl)}/thu-cu-doi-moi" style="color:#cbd5e1;text-decoration:none;font-weight:600;margin-left:10px;">Thu cũ</a>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Main Body -->
        <tr>
          <td style="padding:24px 22px;">
            <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:#173154;border:1px solid #285185;color:#38bdf8;font-size:11px;font-weight:700;letter-spacing:0.06em;margin-bottom:12px;">
              ${badgeText}
            </div>
            <h1 style="color:#f2b134;margin:0 0 14px 0;font-size:21px;line-height:1.35;font-weight:800;">
              ${escapeHtml(params.laptopTitle || "Thông tin báo giá laptop")}
            </h1>

            ${coverImageHtml}

            <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;">
              Xin chào <strong>${escapeHtml(greetingName)}</strong>,
            </p>
            <div style="font-size:14px;line-height:1.7;color:#dbe6f5;margin-bottom:16px;">
              ${messageHtml}
            </div>

            ${priceBlockHtml}
            ${specsHtml}

            <!-- Primary & Secondary Web Action Buttons -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 8px 0;">
              <tr>
                <td style="padding-bottom:10px;">
                  <a href="${escapeHtml(targetUrl)}" style="display:block;text-align:center;background:#f2b134;color:#09111e;padding:13px 20px;border-radius:10px;text-decoration:none;font-weight:800;font-size:14px;">
                    Xem Chi Tiết Máy &amp; Đặt Giữ Máy Ngay
                  </a>
                </td>
              </tr>
              <tr>
                <td>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td width="32%" style="padding-right:4px;">
                        <a href="${escapeHtml(ctx.zaloUrl)}" style="display:block;text-align:center;background:#132640;border:1px solid #2563eb;color:#38bdf8;padding:10px 8px;border-radius:8px;text-decoration:none;font-weight:700;font-size:12px;">
                          Chat Zalo Shop
                        </a>
                      </td>
                      <td width="36%" style="padding:0 4px;">
                        <a href="${escapeHtml(ctx.siteUrl)}/dat-lich" style="display:block;text-align:center;background:#132640;border:1px solid #1e3352;color:#eef3fb;padding:10px 8px;border-radius:8px;text-decoration:none;font-weight:700;font-size:12px;">
                          Đặt Lịch Test Máy
                        </a>
                      </td>
                      <td width="32%" style="padding-left:4px;">
                        <a href="${escapeHtml(ctx.siteUrl)}/so-sanh" style="display:block;text-align:center;background:#132640;border:1px solid #1e3352;color:#eef3fb;padding:10px 8px;border-radius:8px;text-decoration:none;font-weight:700;font-size:12px;">
                          So Sánh Máy
                        </a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- 4 Trust Assurances Strip -->
        <tr>
          <td style="padding:14px 22px;background:#0e1c30;border-top:1px solid #1e3352;border-bottom:1px solid #1e3352;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:11px;color:#cbd5e1;text-align:center;">
              <tr>
                <td width="25%" style="padding:4px;">✓ Test 15 bước</td>
                <td width="25%" style="padding:4px;">✓ Bao test 7 ngày</td>
                <td width="25%" style="padding:4px;">✓ Bảo hành 1–12T</td>
                <td width="25%" style="padding:4px;">✓ Freeship 20km</td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Quick Services & Website Links -->
        <tr>
          <td style="padding:16px 22px;background:#09121f;">
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#9cb0cb;margin-bottom:8px;">
              Tiện ích nhanh tại ${escapeHtml(ctx.storeName)}
            </div>
            <div style="font-size:12px;line-height:1.9;">
              <a href="${escapeHtml(ctx.siteUrl)}/laptop" style="color:#38bdf8;text-decoration:none;margin-right:12px;">• Kho Laptop tuyển chọn</a>
              <a href="${escapeHtml(ctx.siteUrl)}/thu-cu-doi-moi" style="color:#38bdf8;text-decoration:none;margin-right:12px;">• Định giá thu cũ đổi mới</a>
              <a href="${escapeHtml(ctx.siteUrl)}/bang-gia-nang-cap" style="color:#38bdf8;text-decoration:none;margin-right:12px;">• Nâng cấp RAM/SSD</a>
              <a href="${escapeHtml(ctx.siteUrl)}/tra-cuu-bao-hanh" style="color:#38bdf8;text-decoration:none;">• Tra cứu bảo hành</a>
            </div>
          </td>
        </tr>

        <!-- Store Footer -->
        <tr>
          <td style="padding:16px 22px;background:#070e19;border-top:1px solid #1e3352;font-size:12px;color:#9cb0cb;line-height:1.65;">
            <strong style="color:#eef3fb;">${escapeHtml(ctx.storeName)}</strong><br/>
            Địa chỉ: ${escapeHtml(ctx.address)} (<a href="${escapeHtml(ctx.googleMapUrl)}" style="color:#38bdf8;text-decoration:none;">Xem bản đồ</a>)<br/>
            Hotline / Zalo: <a href="tel:${escapeHtml(ctx.phone)}" style="color:#f2b134;text-decoration:none;font-weight:700;">${escapeHtml(ctx.phone)}</a> • Giờ mở cửa: ${escapeHtml(ctx.workingHours)}
            <div style="margin-top:8px;font-size:11px;color:#64748b;">
              Bạn nhận được email này vì đã đăng ký nhận thông báo ưu đãi / hàng về tại ${escapeHtml(ctx.siteUrl)}.
            </div>
          </td>
        </tr>
      </table>
    </div>
  `;

  return sendResendEmail({
    from: ctx.from,
    to: params.to,
    subject: params.subject,
    html,
  });
}
