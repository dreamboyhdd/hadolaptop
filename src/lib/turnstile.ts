import type { NextRequest } from "next/server";

/**
 * Lấy IP thật của client, ưu tiên CF-Connecting-IP (Cloudflare) để tránh giả mạo X-Forwarded-For.
 */
export function getClientIp(req: NextRequest): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;

  return "local";
}

export type TurnstileAction =
  | "order"
  | "appointment"
  | "trade_in"
  | "review"
  | "stock_alert";

export interface TurnstileVerifyResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

export function isTurnstileServerEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET?.trim());
}

function getAllowedTurnstileHostnames(): Set<string> {
  const raw = process.env.TURNSTILE_HOSTNAMES?.trim();
  if (raw) {
    return new Set(
      raw
        .split(",")
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean)
    );
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      const host = new URL(siteUrl).hostname.toLowerCase();
      if (host) return new Set([host]);
    } catch {
      // ignore invalid URL
    }
  }
  return new Set();
}

/**
 * Xác thực token Cloudflare Turnstile phía server (canonical siteverify, fail-closed khi đã bật TURNSTILE_SECRET).
 */
export async function verifyTurnstileToken(params: {
  token?: unknown;
  expectedAction: TurnstileAction;
  clientIp?: string;
}): Promise<TurnstileVerifyResult> {
  const secret = process.env.TURNSTILE_SECRET?.trim();
  if (!secret) {
    // Chưa kích hoạt Turnstile trên môi trường hiện tại -> cho qua an toàn
    return { ok: true, skipped: true };
  }

  const token = typeof params.token === "string" ? params.token.trim() : "";
  if (!token || token.length > 2048) {
    return {
      ok: false,
      error: "Vui lòng hoàn tất xác minh bảo mật chống bot trước khi gửi.",
    };
  }

  const allowedHostnames = getAllowedTurnstileHostnames();

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      ...(params.clientIp && params.clientIp !== "local"
        ? { remoteip: params.clientIp }
        : {}),
    });

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(10_000),
      }
    );

    if (!res.ok) {
      return {
        ok: false,
        error: "Không thể xác minh bảo mật lúc này. Vui lòng thử lại.",
      };
    }

    const result = (await res.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
      "error-codes"?: string[];
    };

    if (result.success !== true) {
      return {
        ok: false,
        error: "Xác minh bảo mật đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.",
      };
    }

    if (result.action && result.action !== params.expectedAction) {
      return {
        ok: false,
        error: "Phiên xác minh bảo mật không khớp biểu mẫu. Vui lòng tải lại trang.",
      };
    }

    if (allowedHostnames.size > 0) {
      const returnedHost = (result.hostname || "").toLowerCase();
      if (!returnedHost || !allowedHostnames.has(returnedHost)) {
        return {
          ok: false,
          error: "Tên miền xác minh bảo mật không hợp lệ.",
        };
      }
    }

    return { ok: true };
  } catch {
    // Fail-closed khi đã bật TURNSTILE_SECRET
    return {
      ok: false,
      error: "Lỗi kết nối máy chủ xác minh bảo mật. Vui lòng thử lại sau vài giây.",
    };
  }
}
