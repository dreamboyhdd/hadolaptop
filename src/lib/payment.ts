export type PaymentStatusCode =
  | "UNPAID"
  | "CUSTOMER_REPORTED"
  | "DEPOSIT_PAID"
  | "PAID";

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
};

export function getPaymentStatusMeta(status?: string) {
  if (
    status === "CUSTOMER_REPORTED" ||
    status === "DEPOSIT_PAID" ||
    status === "PAID"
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
