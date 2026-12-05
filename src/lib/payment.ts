export type PaymentStatusCode =
  | "UNPAID"
  | "CUSTOMER_REPORTED"
  | "DEPOSIT_PAID"
  | "PAID"
  | "PAYMENT_ISSUE";

export const DELIVERY_METHOD_LABELS: Record<string, string> = {
  SHOP_PICKUP: "Nhận hàng tại shop",
  FREE_CITY_20KM: "Giao hàng miễn phí nội thành (bán kính 20km)",
  DELIVERY: "Giao tận nơi / COD toàn quốc",
};

export function getDeliveryMethodLabel(method?: string): string {
  if (!method) return DELIVERY_METHOD_LABELS.SHOP_PICKUP;
  return DELIVERY_METHOD_LABELS[method] || method;
}

export const PAYMENT_STATUS_META: Record<
  PaymentStatusCode,
  { label: string; description: string; badgeClass: string }
> = {
  UNPAID: {
    label: "Chờ thanh toán",
    description:
      "Sau khi chuyển khoản theo mã VietQR, hãy bấm 'Tôi đã chuyển khoản xong' để shop đối soát.",
    badgeClass:
      "border-amber-400/50 bg-amber-500/15 text-[var(--amber)]",
  },
  CUSTOMER_REPORTED: {
    label: "Đã báo chuyển khoản • Chờ Admin xác nhận",
    description:
      "Shop đã nhận được thông báo chuyển khoản của bạn và đang kiểm tra giao dịch ngân hàng.",
    badgeClass:
      "border-cyan-400/50 bg-cyan-500/15 text-[var(--cyan)]",
  },
  DEPOSIT_PAID: {
    label: "Đã xác nhận cọc giao hàng",
    description:
      "Admin đã xác nhận tiền cọc giao hàng COD. Phần còn lại thanh toán khi kiểm tra nhận máy.",
    badgeClass:
      "border-emerald-400/50 bg-emerald-500/15 text-emerald-300",
  },
  PAID: {
    label: "Đã thanh toán đủ",
    description:
      "Admin đã xác nhận nhận đủ tiền thanh toán cho đơn hàng này.",
    badgeClass:
      "border-emerald-400/60 bg-emerald-500/20 text-emerald-300",
  },
  PAYMENT_ISSUE: {
    label: "Chưa nhận được tiền / Lỗi CK",
    description:
      "Shop đã đối soát nhưng chưa nhận được tiền chuyển khoản (có thể do lỗi hoặc chậm từ ngân hàng). Vui lòng kiểm tra lại app ngân hàng, chuyển lại theo mã VietQR hoặc liên hệ Zalo/Hotline kèm ảnh biên lai.",
    badgeClass:
      "border-red-400/60 bg-red-500/15 text-red-300",
  },
};

export function getPaymentStatusMeta(status?: string) {
  if (
    status === "CUSTOMER_REPORTED" ||
    status === "DEPOSIT_PAID" ||
    status === "PAID" ||
    status === "PAYMENT_ISSUE"
  ) {
    return PAYMENT_STATUS_META[status];
  }
  return PAYMENT_STATUS_META.UNPAID;
}

export function buildVietQrUrl(params: {
  bankId?: string;
  bankAccountNo?: string;
  bankAccountName?: string;
  amount: number;
  description: string;
}): string {
  const { bankId = "MB", bankAccountNo = "", bankAccountName = "", amount, description } =
    params;
  if (!bankAccountNo.trim() || amount <= 0) return "";
  const accountParam = bankAccountName.trim()
    ? `&accountName=${encodeURIComponent(bankAccountName.trim())}`
    : "";
  return `https://img.vietqr.io/image/${encodeURIComponent(
    bankId || "MB"
  )}-${encodeURIComponent(bankAccountNo.trim())}-compact2.png?amount=${Math.round(
    amount
  )}&addInfo=${encodeURIComponent(description)}${accountParam}`;
}
