import type { Order, OrderItem, SiteSetting } from "@prisma/client";
import { formatDateTimeVi, formatVnd } from "./format";
import { DEFAULT_BRAND } from "./brand-defaults";

export type OrderWithItems = Order & { items: OrderItem[] };

export interface IntegrationResult {
  status: "SENT" | "SKIPPED" | "FAILED";
  error?: string;
  channels?: string[];
}

export async function syncOrderToGoogleSheets(
  order: OrderWithItems,
  setting: SiteSetting | null
): Promise<IntegrationResult> {
  const webhookUrl =
    setting?.googleSheetsWebhookUrl?.trim() || process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();

  if (!webhookUrl) {
    return { status: "SKIPPED", error: "Chưa cấu hình Google Sheets Webhook URL" };
  }

  const secret =
    setting?.googleSheetsSecret?.trim() || process.env.GOOGLE_SHEETS_SECRET?.trim() || "";

  const itemsText = order.items
    .map((item) => `${item.titleSnapshot} x${item.quantity} (${formatVnd(item.priceSnapshot)})`)
    .join(" | ");

  const payload = {
    secret,
    orderCode: order.orderCode,
    createdAt: formatDateTimeVi(order.createdAt),
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    deliveryMethod:
      order.deliveryMethod === "SHOP_PICKUP"
        ? "Nhận tại cửa hàng"
        : order.deliveryMethod === "FREE_CITY_20KM"
          ? "Giao miễn phí nội thành (≤20km)"
          : "Giao hàng tận nơi",
    shippingAddress:
      order.shippingAddress || setting?.address || DEFAULT_BRAND.address,
    paymentMethod: order.paymentMethod === "COD" ? "COD (Thanh toán khi nhận)" : "Chuyển khoản",
    items: itemsText,
    totalAmount: order.totalAmount,
    totalAmountFormatted: formatVnd(order.totalAmount),
    note: order.note || "",
    status: order.status,
  };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return {
        status: "FAILED",
        error: `HTTP ${res.status}: ${body.slice(0, 180)}`,
      };
    }

    return { status: "SENT" };
  } catch (err) {
    return {
      status: "FAILED",
      error: err instanceof Error ? err.message : "Lỗi kết nối Google Sheets",
    };
  }
}

export async function sendPhoneNotification(
  order: OrderWithItems,
  setting: SiteSetting | null
): Promise<IntegrationResult> {
  const tgToken = setting?.telegramBotToken?.trim() || process.env.TELEGRAM_BOT_TOKEN?.trim();
  const tgChatId = setting?.telegramChatId?.trim() || process.env.TELEGRAM_CHAT_ID?.trim();
  const ntfyTopic = setting?.ntfyTopic?.trim() || process.env.NTFY_TOPIC?.trim();
  const ntfyServer = (
    setting?.ntfyServerUrl?.trim() ||
    process.env.NTFY_SERVER_URL?.trim() ||
    "https://ntfy.sh"
  ).replace(/\/+$/, "");

  if ((!tgToken || !tgChatId) && !ntfyTopic) {
    return {
      status: "SKIPPED",
      error: "Chưa cấu hình Telegram Bot hoặc ntfy Topic",
    };
  }

  const itemsLines = order.items
    .map((item) => `• ${item.titleSnapshot} (x${item.quantity}) — ${formatVnd(item.priceSnapshot)}`)
    .join("\n");

  const storeAddr = setting?.address || DEFAULT_BRAND.address;
  const deliveryLabel =
    order.deliveryMethod === "SHOP_PICKUP"
      ? `Nhận tại shop (${storeAddr})`
      : order.deliveryMethod === "FREE_CITY_20KM"
        ? `Giao miễn phí nội thành ≤20km: ${order.shippingAddress || "Chưa ghi địa chỉ"}`
        : `Giao hàng: ${order.shippingAddress || "Chưa ghi địa chỉ"}`;

  const message = [
    `🛒 ĐƠN HÀNG MỚI #${order.orderCode}`,
    `👤 Khách: ${order.customerName}`,
    `📞 SĐT: ${order.customerPhone}`,
    `📦 Hình thức: ${deliveryLabel}`,
    `💳 Thanh toán: ${order.paymentMethod === "COD" ? "COD" : "Chuyển khoản"}`,
    `💻 Sản phẩm:`,
    itemsLines,
    `💰 Tổng tiền: ${formatVnd(order.totalAmount)}`,
    order.note ? `📝 Ghi chú: ${order.note}` : "",
    `⏰ Lúc: ${formatDateTimeVi(order.createdAt)}`,
  ]
    .filter(Boolean)
    .join("\n");

  const errors: string[] = [];
  const channels: string[] = [];

  if (tgToken && tgChatId) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: message,
        }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        errors.push(`Telegram HTTP ${res.status}: ${text.slice(0, 120)}`);
      } else {
        channels.push("telegram");
      }
    } catch (err) {
      errors.push(`Telegram: ${err instanceof Error ? err.message : "Error"}`);
    }
  }

  if (ntfyTopic) {
    try {
      const res = await fetch(`${ntfyServer}/${encodeURIComponent(ntfyTopic)}`, {
        method: "POST",
        headers: {
          Title: `Don hang moi #${order.orderCode} - ${formatVnd(order.totalAmount)}`,
          Priority: "high",
          Tags: "shopping_cart,bell",
          Actions: `view, Goi khach ${order.customerPhone}, tel:${order.customerPhone}`,
        },
        body: message,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        errors.push(`ntfy HTTP ${res.status}: ${text.slice(0, 120)}`);
      } else {
        channels.push("ntfy");
      }
    } catch (err) {
      errors.push(`ntfy: ${err instanceof Error ? err.message : "Error"}`);
    }
  }

  if (channels.length > 0) {
    return {
      status: "SENT",
      channels,
      error: errors.length > 0 ? errors.join("; ") : undefined,
    };
  }

  return {
    status: "FAILED",
    error: errors.join("; ") || "Không gửi được thông báo",
  };
}

export async function sendChatNotification(
  payload: {
    customerName: string;
    customerPhone?: string;
    laptopTitle?: string;
    messageText: string;
  },
  setting: SiteSetting | null
): Promise<IntegrationResult> {
  const tgToken =
    setting?.telegramBotToken?.trim() || process.env.TELEGRAM_BOT_TOKEN?.trim();
  const tgChatId =
    setting?.telegramChatId?.trim() || process.env.TELEGRAM_CHAT_ID?.trim();
  const ntfyTopic =
    setting?.ntfyTopic?.trim() || process.env.NTFY_TOPIC?.trim();
  const ntfyServer = (
    setting?.ntfyServerUrl?.trim() ||
    process.env.NTFY_SERVER_URL?.trim() ||
    "https://ntfy.sh"
  ).replace(/\/+$/, "");

  if ((!tgToken || !tgChatId) && !ntfyTopic) {
    return { status: "SKIPPED" };
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");

  const lines = [
    `💬 TIN NHẮN CHAT MỚI TỪ KHÁCH`,
    `👤 Khách: ${payload.customerName || "Khách vãng lai"}`,
    payload.customerPhone ? `📞 SĐT: ${payload.customerPhone}` : "",
    payload.laptopTitle ? `💻 Đang hỏi: ${payload.laptopTitle}` : "",
    `✉️ Nội dung: ${payload.messageText}`,
    `🔗 Trả lời tại: ${siteUrl}/admin`,
  ].filter(Boolean);

  const message = lines.join("\n");
  const errors: string[] = [];
  const channels: string[] = [];

  if (tgToken && tgChatId) {
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${tgToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: tgChatId, text: message }),
        }
      );
      if (res.ok) channels.push("telegram");
      else errors.push(`Telegram HTTP ${res.status}`);
    } catch (err) {
      errors.push(`Telegram: ${err instanceof Error ? err.message : "Error"}`);
    }
  }

  if (ntfyTopic) {
    try {
      const res = await fetch(`${ntfyServer}/${encodeURIComponent(ntfyTopic)}`, {
        method: "POST",
        headers: {
          Title: `Chat moi: ${payload.customerName || "Khach"}`,
          Priority: "high",
          Tags: "speech_balloon",
        },
        body: message,
      });
      if (res.ok) channels.push("ntfy");
      else errors.push(`ntfy HTTP ${res.status}`);
    } catch (err) {
      errors.push(`ntfy: ${err instanceof Error ? err.message : "Error"}`);
    }
  }

  if (channels.length > 0) {
    return {
      status: "SENT",
      channels,
      error: errors.length > 0 ? errors.join("; ") : undefined,
    };
  }

  return {
    status: "FAILED",
    error: errors.join("; ") || "Không gửi được thông báo",
  };
}

export async function sendShopAlertNotification(
  title: string,
  lines: string[],
  setting: SiteSetting | null
): Promise<void> {
  const tgToken =
    setting?.telegramBotToken?.trim() || process.env.TELEGRAM_BOT_TOKEN?.trim();
  const tgChatId =
    setting?.telegramChatId?.trim() || process.env.TELEGRAM_CHAT_ID?.trim();
  const ntfyTopic =
    setting?.ntfyTopic?.trim() || process.env.NTFY_TOPIC?.trim();
  const ntfyServer = (
    setting?.ntfyServerUrl?.trim() ||
    process.env.NTFY_SERVER_URL?.trim() ||
    "https://ntfy.sh"
  ).replace(/\/+$/, "");

  const text = [title, ...lines.filter(Boolean)].join("\n");

  if (tgToken && tgChatId) {
    fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: tgChatId, text }),
    }).catch(() => undefined);
  }

  if (ntfyTopic) {
    fetch(`${ntfyServer}/${encodeURIComponent(ntfyTopic)}`, {
      method: "POST",
      headers: { Title: title, Priority: "high" },
      body: text,
    }).catch(() => undefined);
  }
}
