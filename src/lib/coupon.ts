export function computeCouponDiscount(
  coupon: {
    discountType: string;
    discountValue: number;
    minOrderAmount: number;
    maxDiscount: number | null;
    maxUses: number;
    usedCount: number;
    isActive: boolean;
    expiresAt: Date | null;
  },
  subtotal: number
): { ok: true; discountAmount: number } | { ok: false; error: string } {
  if (!coupon.isActive) {
    return { ok: false, error: "Mã giảm giá hiện đang tạm khóa." };
  }
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
    return { ok: false, error: "Mã giảm giá đã hết hạn sử dụng." };
  }
  if (coupon.usedCount >= coupon.maxUses) {
    return { ok: false, error: "Mã giảm giá đã hết lượt sử dụng." };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      ok: false,
      error: `Đơn hàng tối thiểu ${new Intl.NumberFormat("vi-VN").format(
        coupon.minOrderAmount
      )}đ để áp dụng mã này.`,
    };
  }

  let discount =
    coupon.discountType === "PERCENT"
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;

  if (coupon.maxDiscount && coupon.maxDiscount > 0) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  discount = Math.max(0, Math.min(discount, subtotal));

  return { ok: true, discountAmount: discount };
}
