"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  CreditCard,
  Laptop,
  Loader2,
  MapPin,
  Minus,
  PackageCheck,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  User,
  Wrench,
} from "lucide-react";
import { useStore } from "./StoreProvider";
import { SmartMedia } from "./SmartMedia";
import { TurnstileWidget, useTurnstileEnabled } from "./TurnstileWidget";
import { RhfInput, RhfTextArea } from "./FormFields";
import { formatVnd } from "@/lib/format";
import { buildVietQrUrl, getPaymentStatusMeta } from "@/lib/payment";

interface CheckoutPageClientProps {
  storePhone: string;
  storeAddress: string;
  googleMapUrl: string;
  bankId?: string;
  bankAccountNo?: string;
  bankAccountName?: string;
  codDepositAmount?: number;
}

interface OrderSuccessData {
  orderCode: string;
  customerPhone: string;
  totalAmount: number;
  discountAmount?: number;
  couponCode?: string;
  deliveryMethod: string;
  paymentMethod: string;
  paymentStatus: string;
  depositAmount: number;
}

const checkoutSchema = z
  .object({
    customerName: z.string().trim().min(2, "Vui lòng nhập họ và tên").max(100),
    customerPhone: z
      .string()
      .trim()
      .regex(
        /^(0|\+84)[0-9]{8,10}$/,
        "Số điện thoại chưa đúng định dạng Việt Nam"
      ),
    deliveryMethod: z
      .enum(["SHOP_PICKUP", "FREE_CITY_20KM", "DELIVERY"])
      .default("SHOP_PICKUP"),
    shippingAddress: z.string().trim().max(300).optional().default(""),
    paymentMethod: z.enum(["COD", "BANK_TRANSFER"]).default("COD"),
    optionalDeposit: z.boolean().optional().default(false),
    note: z.string().trim().max(500).optional().default(""),
    websiteTrap: z.string().optional().default(""),
  })
  .refine(
    (v) =>
      (v.deliveryMethod !== "DELIVERY" && v.deliveryMethod !== "FREE_CITY_20KM") ||
      (v.shippingAddress?.trim().length ?? 0) >= 5,
    {
      message: "Vui lòng nhập địa chỉ nhận máy chi tiết",
      path: ["shippingAddress"],
    }
  );

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export function CheckoutPageClient({
  storePhone,
  storeAddress,
  googleMapUrl,
  bankId = "MB",
  bankAccountNo = "",
  bankAccountName = "",
  codDepositAmount = 300000,
}: CheckoutPageClientProps) {
  const {
    cart,
    totalAmount,
    totalItems,
    updateQuantity,
    removeFromCart,
    clearCart,
    user,
  } = useStore();

  const [error, setError] = useState("");
  const [successOrder, setSuccessOrder] = useState<OrderSuccessData | null>(
    null
  );
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [reportingPayment, setReportingPayment] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const turnstileEnabled = useTurnstileEnabled();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    description: string;
    discountAmount: number;
  } | null>(null);

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema) as never,
    defaultValues: {
      customerName: "",
      customerPhone: "",
      deliveryMethod: "SHOP_PICKUP",
      shippingAddress: "",
      paymentMethod: "COD",
      optionalDeposit: false,
      note: "",
      websiteTrap: "",
    },
  });

  const deliveryMethod = form.watch("deliveryMethod");
  const paymentMethod = form.watch("paymentMethod");

  useEffect(() => {
    if (!user) return;
    if (!form.getValues("customerName") && user.name) {
      form.setValue("customerName", user.name);
    }
    if (!form.getValues("customerPhone") && user.phone) {
      form.setValue("customerPhone", user.phone);
    }
    if (!form.getValues("shippingAddress") && user.defaultAddress) {
      form.setValue("shippingAddress", user.defaultAddress);
    }
  }, [user, form]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      toast.error("Vui lòng nhập mã giảm giá.");
      return;
    }
    setApplyingCoupon(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal: totalAmount }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        toast.error(data.error || "Mã giảm giá không hợp lệ.");
        return;
      }
      setAppliedCoupon({
        code: data.coupon.code,
        description: data.coupon.description || "",
        discountAmount: data.discountAmount,
      });
      toast.success(
        `Áp dụng mã ${data.coupon.code} thành công (-${formatVnd(
          data.discountAmount
        )})`
      );
    } catch {
      toast.error("Không thể kiểm tra mã giảm giá.");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const finalPayableAmount = Math.max(
    0,
    totalAmount - (appliedCoupon?.discountAmount || 0)
  );

  const handleCopy = (val: string, label: string) => {
    navigator.clipboard
      ?.writeText(val)
      .then(() => toast.success(`Đã sao chép ${label}`))
      .catch(() => undefined);
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    setError("");
    if (cart.length === 0) {
      const msg = "Giỏ hàng đang trống. Vui lòng chọn laptop trước.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (turnstileEnabled && !turnstileToken) {
      const msg = "Vui lòng hoàn tất xác minh bảo mật chống bot trước khi đặt hàng.";
      setError(msg);
      toast.error(msg);
      return;
    }

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          couponCode: appliedCoupon?.code || "",
          turnstileToken,
          items: cart.map((i) => ({
            laptopId: i.laptopId,
            quantity: i.quantity,
            selectedUpgradeIds: (i.selectedUpgrades || []).map((u) => u.id),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          data.error || "Không thể tạo đơn hàng. Vui lòng thử lại.";
        setError(msg);
        toast.error(msg);
        return;
      }

      setSuccessOrder({
        ...data.order,
        customerPhone: values.customerPhone,
        paymentStatus: data.order.paymentStatus || "UNPAID",
        depositAmount: data.order.depositAmount || 0,
      });
      clearCart();
      setAppliedCoupon(null);
      setCouponInput("");
      form.reset();
      toast.success(`Đặt hàng thành công! Mã đơn #${data.order.orderCode}`);
    } catch {
      const msg = "Lỗi kết nối mạng. Vui lòng gọi trực tiếp " + storePhone;
      setError(msg);
      toast.error(msg);
    } finally {
      setTurnstileReset((v) => v + 1);
    }
  });

  const handlePaymentSync = async (
    action: "check" | "report_transferred",
    silent = false
  ) => {
    if (!successOrder) return;
    if (action === "report_transferred") setReportingPayment(true);
    else if (!silent) setCheckingPayment(true);
    try {
      const res = await fetch("/api/orders/payment-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderCode: successOrder.orderCode,
          phone: successOrder.customerPhone,
          action,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (!silent) toast.error(data.error || "Không thể kiểm tra thanh toán.");
        return;
      }
      const nextStatus: string = data.payment?.paymentStatus || successOrder.paymentStatus;
      const prevStatus = successOrder.paymentStatus;
      setSuccessOrder((prev) =>
        prev ? { ...prev, paymentStatus: nextStatus } : prev
      );
      if (action === "report_transferred") {
        toast.success(
          "Đã gửi thông báo chuyển khoản tới shop! Admin sẽ kiểm tra và xác nhận ngay."
        );
      } else if (!silent) {
        if (nextStatus === "PAID" || nextStatus === "DEPOSIT_PAID") {
          toast.success(getPaymentStatusMeta(nextStatus).label);
        } else if (nextStatus === "CUSTOMER_REPORTED") {
          toast.info("Shop đã nhận báo chuyển khoản, đang chờ Admin xác nhận.");
        } else {
          toast.info("Hệ thống chưa ghi nhận xác nhận từ Admin. Hãy thử lại sau ít phút.");
        }
      } else if (
        prevStatus !== nextStatus &&
        (nextStatus === "PAID" || nextStatus === "DEPOSIT_PAID")
      ) {
        toast.success(`Admin đã xác nhận: ${getPaymentStatusMeta(nextStatus).label}!`);
      }
    } catch {
      if (!silent) toast.error("Lỗi kết nối khi kiểm tra trạng thái thanh toán.");
    } finally {
      setCheckingPayment(false);
      setReportingPayment(false);
    }
  };

  useEffect(() => {
    if (!successOrder) return;
    if (
      successOrder.paymentStatus !== "UNPAID" &&
      successOrder.paymentStatus !== "CUSTOMER_REPORTED" &&
      successOrder.paymentStatus !== "PAYMENT_ISSUE"
    ) {
      return;
    }
    const timer = setInterval(() => {
      handlePaymentSync("check", true);
    }, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [successOrder?.orderCode, successOrder?.paymentStatus]);

  const isCodDepositOrder =
    Boolean(successOrder) &&
    successOrder?.paymentMethod === "COD" &&
    (successOrder?.depositAmount || 0) > 0;

  const qrExpectedAmount = successOrder
    ? isCodDepositOrder
      ? successOrder.depositAmount
      : successOrder.totalAmount
    : 0;

  const qrTransferNote = successOrder
    ? isCodDepositOrder
      ? `COC ${successOrder.orderCode}`
      : `THANHTOAN ${successOrder.orderCode}`
    : "";

  const vietQrUrl =
    successOrder &&
    (successOrder.paymentMethod === "BANK_TRANSFER" || isCodDepositOrder)
      ? buildVietQrUrl({
          bankId,
          bankAccountNo,
          bankAccountName,
          amount: qrExpectedAmount,
          description: qrTransferNote,
        })
      : "";

  const paymentMeta = getPaymentStatusMeta(successOrder?.paymentStatus);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-6">
      {/* Top Breadcrumb & Title */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-[var(--muted)] mb-1.5">
            <Link
              href="/"
              className="hover:text-[var(--cyan)] transition-colors"
            >
              Trang chủ
            </Link>
            <span>/</span>
            <span className="text-[var(--amber)] font-semibold">
              Giỏ hàng & Thanh toán
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)] flex items-center gap-2.5">
            <ShoppingBag className="h-7 w-7 text-[var(--amber)]" />
            {successOrder ? "Đặt Hàng Thành Công" : "Giỏ Hàng & Thanh Toán"}
          </h1>
        </div>

        <Link
          href="/laptop"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--cyan)] hover:border-[var(--cyan)]/60 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Tiếp tục chọn Laptop
        </Link>
      </div>

      {/* Account Sync Banner */}
      {!successOrder && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2.5 text-xs">
          {user ? (
            <span className="text-[var(--cyan)]">
              Giỏ hàng riêng của <strong>{user.name}</strong> • Đã đồng bộ tài
              khoản & tự động điền thông tin nhận hàng
            </span>
          ) : (
            <>
              <span className="text-[var(--muted)]">
                Đăng nhập để lưu giỏ hàng riêng và theo dõi trạng thái đơn hàng
              </span>
              <Link
                href="/tai-khoan/dang-nhap?next=/thanh-toan"
                className="shrink-0 font-hud font-bold text-[var(--cyan)] hover:underline"
              >
                Đăng nhập ngay →
              </Link>
            </>
          )}
        </div>
      )}

      {successOrder ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto max-w-2xl hud-frame hud-chamfer p-6 sm:p-8 text-center space-y-5"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--teal)]/20 text-[var(--teal)] border border-[var(--teal)]/50">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <div>
            <p className="font-hud text-xs uppercase tracking-wider text-[var(--teal)]">
              Hệ thống đã tiếp nhận đơn hàng
            </p>
            <h2 className="mt-1 font-hud text-2xl font-extrabold text-[var(--amber)]">
              Mã đơn: #{successOrder.orderCode}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Thông tin đơn đã được gửi trực tiếp tới shop. Nhân viên kỹ thuật
              sẽ liên hệ xác nhận trong ít phút!
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-4 text-left text-sm space-y-2">
            {successOrder.discountAmount ? (
              <div className="flex justify-between text-xs text-[var(--teal)]">
                <span>Mã giảm giá ({successOrder.couponCode}):</span>
                <span className="font-bold">
                  -{formatVnd(successOrder.discountAmount)}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Tổng thanh toán:</span>
              <span className="font-hud font-bold text-[var(--amber)]">
                {formatVnd(successOrder.totalAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Hình thức nhận:</span>
              <span className="font-medium text-[var(--text)]">
                {successOrder.deliveryMethod === "SHOP_PICKUP"
                  ? "Xem & lấy tại cửa hàng"
                  : "Giao hàng tận nơi"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Thanh toán:</span>
              <span className="font-medium text-[var(--text)]">
                {successOrder.paymentMethod === "COD"
                  ? isCodDepositOrder
                    ? `COD (Cọc trước ${formatVnd(successOrder.depositAmount)})`
                    : "Kiểm tra máy mới thanh toán (COD)"
                  : "Chuyển khoản ngân hàng (VietQR)"}
              </span>
            </div>
            {isCodDepositOrder && (
              <div className="flex justify-between text-xs text-[var(--cyan)]">
                <span>Còn lại thanh toán khi nhận máy:</span>
                <span className="font-bold">
                  {formatVnd(
                    Math.max(
                      0,
                      successOrder.totalAmount - successOrder.depositAmount
                    )
                  )}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between pt-1.5 border-t hairline-border">
              <span className="text-[var(--muted)]">Trạng thái thanh toán:</span>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-hud text-[11px] font-bold ${paymentMeta.badgeClass}`}
              >
                {paymentMeta.label}
              </span>
            </div>
          </div>

          {/* Dynamic VietQR OR Prominent Verified Payment Banner */}
          {(successOrder.paymentMethod === "BANK_TRANSFER" ||
            isCodDepositOrder) &&
            (successOrder.paymentStatus === "PAID" ||
            successOrder.paymentStatus === "DEPOSIT_PAID" ? (
              <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-br from-emerald-500/20 via-emerald-500/10 to-teal-500/15 p-5 sm:p-6 text-left shadow-[0_0_28px_rgba(16,185,129,0.22)] space-y-3">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-300/60 bg-emerald-400/20 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.35)]">
                    <ShieldCheck className="h-7 w-7" />
                  </div>
                  <div className="space-y-1 flex-1">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/60 bg-emerald-500/20 px-2.5 py-0.5 font-hud text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Shop đã xác nhận nhận tiền
                    </div>
                    <h3 className="font-hud text-base sm:text-lg font-extrabold text-emerald-300">
                      {successOrder.paymentStatus === "PAID"
                        ? "ĐÃ XÁC NHẬN THANH TOÁN ĐỦ"
                        : "ĐÃ XÁC NHẬN ĐẶT CỌC GIAO HÀNG ĐỦ"}
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--text)] leading-relaxed">
                      {successOrder.paymentStatus === "PAID" ? (
                        <>
                          Admin đã xác nhận nhận đủ{" "}
                          <strong className="text-emerald-300">
                            {formatVnd(successOrder.totalAmount)}
                          </strong>{" "}
                          cho đơn hàng <strong>#{successOrder.orderCode}</strong>.
                          Đơn hàng đang được kỹ thuật viên kiểm tra và chuẩn bị giao!
                        </>
                      ) : (
                        <>
                          Admin đã xác nhận nhận đủ tiền cọc giao hàng{" "}
                          <strong className="text-emerald-300">
                            {formatVnd(successOrder.depositAmount)}
                          </strong>{" "}
                          cho đơn hàng <strong>#{successOrder.orderCode}</strong>. Số
                          tiền còn lại thanh toán khi nhận máy:{" "}
                          <strong className="text-[var(--amber)]">
                            {formatVnd(
                              Math.max(
                                0,
                                successOrder.totalAmount -
                                  successOrder.depositAmount
                              )
                            )}
                          </strong>
                          .
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="cyber-hologram-card rounded-2xl p-4 sm:p-5 text-left space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-hud text-xs font-bold uppercase text-[var(--cyan)]">
                    <QrCode className="h-4 w-4 text-[var(--amber)]" />
                    {isCodDepositOrder
                      ? `Quét mã VietQR đặt cọc giao hàng (${formatVnd(
                          qrExpectedAmount
                        )})`
                      : `Quét mã VietQR để chuyển khoản nhanh (${formatVnd(
                          qrExpectedAmount
                        )})`}
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-hud text-[10px] font-bold ${paymentMeta.badgeClass}`}
                  >
                    {paymentMeta.label}
                  </span>
                </div>

                {vietQrUrl ? (
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <div className="rounded-2xl bg-white p-3 shadow-xl border-2 border-cyan-300/60 shrink-0">
                      <img
                        src={vietQrUrl}
                        alt={`VietQR đơn ${successOrder.orderCode}`}
                        className="h-72 w-72 sm:h-[340px] sm:w-[340px] object-contain"
                      />
                    </div>
                    <div className="flex-1 w-full space-y-2 text-xs">
                      <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                        <span className="text-[var(--muted)]">Số tiền cần chuyển:</span>
                        <strong className="font-hud text-sm text-[var(--amber)]">
                          {formatVnd(qrExpectedAmount)}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                        <span className="text-[var(--muted)]">Ngân hàng:</span>
                        <strong className="text-[var(--text)]">{bankId}</strong>
                      </div>
                      <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                        <span className="text-[var(--muted)]">Số TK:</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(bankAccountNo, "số tài khoản")}
                          className="inline-flex items-center gap-1.5 font-hud font-bold text-[var(--cyan)] hover:underline"
                        >
                          {bankAccountNo}
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                      {bankAccountName && (
                        <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                          <span className="text-[var(--muted)]">Chủ TK:</span>
                          <strong className="text-[var(--text)]">
                            {bankAccountName}
                          </strong>
                        </div>
                      )}
                      <div className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                        <span className="text-[var(--muted)]">Nội dung CK:</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(qrTransferNote, "nội dung chuyển khoản")
                          }
                          className="inline-flex items-center gap-1.5 font-hud font-bold text-[var(--amber)] hover:underline"
                        >
                          {qrTransferNote}
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--muted)]">
                    Shop chưa cấu hình số tài khoản VietQR trong Cài đặt. Vui lòng gọi{" "}
                    {storePhone} để nhận STK {isCodDepositOrder ? "đặt cọc giao hàng" : "chuyển khoản"}.
                  </p>
                )}

                {/* Payment Status Check & Customer Confirmation Actions */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2.5">
                  <p className="text-xs text-[var(--muted)] leading-relaxed">
                    {paymentMeta.description}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(successOrder.paymentStatus === "UNPAID" ||
                      successOrder.paymentStatus === "PAYMENT_ISSUE") && (
                      <button
                        type="button"
                        disabled={reportingPayment}
                        onClick={() => handlePaymentSync("report_transferred")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--teal)] px-3.5 py-2 text-xs font-bold text-slate-950 hover:brightness-110 disabled:opacity-50"
                      >
                        {reportingPayment ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {successOrder.paymentStatus === "PAYMENT_ISSUE"
                          ? "Tôi đã chuyển khoản lại xong"
                          : "Tôi đã chuyển khoản xong"}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={checkingPayment}
                      onClick={() => handlePaymentSync("check")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3.5 py-2 text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/25 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          checkingPayment ? "animate-spin" : ""
                        }`}
                      />
                      Kiểm tra trạng thái thanh toán
                    </button>
                  </div>
                </div>
              </div>
            ))}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <a
              href={`tel:${storePhone}`}
              className="hud-btn-gold hud-chamfer-sm flex items-center justify-center gap-2 py-3 text-sm font-bold"
            >
              <Phone className="h-4 w-4" />
              Gọi ngay {storePhone}
            </a>
            <Link
              href={`/tra-cuu-don-hang?code=${encodeURIComponent(
                successOrder.orderCode
              )}`}
              className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/10 py-3 text-sm font-semibold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
            >
              <Search className="h-4 w-4" />
              Theo dõi trạng thái đơn
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs">
            <a
              href={googleMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--teal)] hover:underline"
            >
              <MapPin className="h-3.5 w-3.5" /> Xem đường đến shop
            </a>
            {user && (
              <Link
                href="/tai-khoan"
                className="font-semibold text-[var(--cyan)] hover:underline"
              >
                Lịch sử đơn tài khoản →
              </Link>
            )}
            <Link
              href="/laptop"
              className="text-[var(--muted)] hover:text-[var(--text)] underline"
            >
              Tiếp tục xem thêm laptop
            </Link>
          </div>
        </motion.div>
      ) : cart.length === 0 ? (
        <div className="hud-frame hud-chamfer p-10 sm:p-14 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]">
            <ShoppingBag className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-hud text-lg font-bold text-[var(--text)]">
              Giỏ hàng của bạn đang trống
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)] max-w-md mx-auto">
              Hãy chọn mẫu laptop phù hợp nhu cầu và bấm &quot;Mua Ngay&quot;
              hoặc &quot;Thêm vào giỏ&quot; để đặt giữ máy nhanh.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/laptop"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--amber)] px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-[var(--amber)]/20 hover:brightness-110 transition-all"
            >
              <Laptop className="h-4 w-4" />
              Khám phá kho Laptop
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Cart Items + Guarantees */}
          <div className="lg:col-span-7 space-y-4">
            <div className="hud-frame p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h2 className="font-hud text-sm font-bold uppercase tracking-wider text-[var(--text)]">
                  Sản phẩm đã chọn ({totalItems})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    toast.info("Đã xóa toàn bộ giỏ hàng");
                  }}
                  className="text-xs text-[var(--muted)] hover:text-[var(--red)] transition-colors"
                >
                  Xóa tất cả
                </button>
              </div>

              <div className="space-y-3">
                {cart.map((item) => {
                  const unitPrice = item.price + (item.unitExtraPrice || 0);
                  return (
                    <div
                      key={item.laptopId}
                      className="liquid-glass flex flex-col sm:flex-row sm:items-center gap-3.5 rounded-2xl p-3.5"
                    >
                      <Link
                        href={`/laptop/${item.slug}`}
                        className="relative h-24 w-full sm:h-20 sm:w-28 shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-black/40"
                      >
                        <SmartMedia
                          src={item.coverImageUrl}
                          alt={item.title}
                          placeholderColor={item.placeholderColor}
                          compact
                          className="h-full w-full"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 space-y-1">
                        <Link
                          href={`/laptop/${item.slug}`}
                          className="line-clamp-2 text-sm font-bold text-[var(--text)] hover:text-[var(--cyan)] transition-colors"
                        >
                          {item.title}
                        </Link>
                        <p className="text-xs text-[var(--muted)]">
                          Đơn giá:{" "}
                          <span className="font-semibold text-[var(--amber)]">
                            {formatVnd(unitPrice)}
                          </span>
                        </p>
                        {item.selectedUpgrades &&
                          item.selectedUpgrades.length > 0 && (
                            <p className="inline-flex items-center gap-1 rounded border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-[var(--cyan)]">
                              <Wrench className="h-3 w-3 shrink-0" />
                              Nâng cấp:{" "}
                              {item.selectedUpgrades
                                .map((u) => u.label)
                                .join(", ")}
                            </p>
                          )}
                      </div>

                      <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2">
                        <span className="font-hud text-sm sm:text-base font-extrabold text-[var(--amber)]">
                          {formatVnd(unitPrice * item.quantity)}
                        </span>

                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.laptopId, -1)}
                              aria-label="Giảm số lượng"
                              className="flex h-7 w-7 items-center justify-center text-[var(--muted)] hover:text-[var(--text)]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-bold text-[var(--text)]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.laptopId, 1)}
                              aria-label="Tăng số lượng"
                              className="flex h-7 w-7 items-center justify-center text-[var(--muted)] hover:text-[var(--text)]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.laptopId)}
                            aria-label="Xóa sản phẩm"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-red-500/50 hover:text-[var(--red)] transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Trust cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="hud-frame p-3.5 flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--teal)] mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[var(--text)]">
                    Test kỹ trước khi giao
                  </p>
                  <p className="text-[11px] text-[var(--muted)] mt-0.5">
                    Kiểm tra pin, màn hình, bàn phím & stress test đầy đủ.
                  </p>
                </div>
              </div>
              <div className="hud-frame p-3.5 flex items-start gap-2.5">
                <PackageCheck className="h-4 w-4 shrink-0 text-[var(--cyan)] mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[var(--text)]">
                    Kiểm máy trước thanh toán
                  </p>
                  <p className="text-[11px] text-[var(--muted)] mt-0.5">
                    Mở hộp kiểm tra ngoại hình & cấu hình đúng cam kết.
                  </p>
                </div>
              </div>
              <div className="hud-frame p-3.5 flex items-start gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[var(--amber)] mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[var(--text)]">
                    Hỗ trợ kỹ thuật nhanh
                  </p>
                  <p className="text-[11px] text-[var(--muted)] mt-0.5">
                    Hotline tư vấn trực tiếp: {storePhone}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Sticky Checkout Form */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 hud-frame hud-chamfer p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h2 className="font-hud text-base font-bold text-[var(--text)]">
                Thông Tin Đặt Hàng
              </h2>
              <span className="font-hud text-lg font-extrabold text-[var(--amber)]">
                {formatVnd(finalPayableAmount)}
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                {...form.register("websiteTrap")}
                className="hidden"
                tabIndex={-1}
                autoComplete="off"
              />

              <RhfInput
                control={form.control}
                name="customerName"
                label="Họ và tên"
                required
                size="large"
                prefix={<User className="h-4 w-4 text-[var(--muted)] mr-1" />}
                placeholder="Ví dụ: Nguyễn Văn A"
              />

              <RhfInput
                control={form.control}
                name="customerPhone"
                label="Số điện thoại / Zalo"
                required
                type="tel"
                size="large"
                prefix={<Phone className="h-4 w-4 text-[var(--muted)] mr-1" />}
                placeholder="09xx xxx xxx"
              />

              <div>
                <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                  Hình thức nhận máy
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      form.setValue("deliveryMethod", "SHOP_PICKUP")
                    }
                    className={`rounded-xl px-3 py-2.5 text-left text-xs ${
                      deliveryMethod === "SHOP_PICKUP"
                        ? "liquid-glass-pill-active text-[var(--text)]"
                        : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <div className="font-hud font-bold flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[var(--cyan)]" />
                      Lấy tại shop
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-80 line-clamp-1">
                      Không bắt buộc cọc
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => form.setValue("deliveryMethod", "FREE_CITY_20KM")}
                    className={`rounded-xl px-3 py-2.5 text-left text-xs ${
                      deliveryMethod === "FREE_CITY_20KM"
                        ? "liquid-glass-pill-active text-[var(--text)]"
                        : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <div className="font-hud font-bold flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-[var(--teal)]" />
                      Miễn phí nội thành (≤20km)
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-80">
                      Không bắt buộc cọc • Freeship
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => form.setValue("deliveryMethod", "DELIVERY")}
                    className={`rounded-xl px-3 py-2.5 text-left text-xs ${
                      deliveryMethod === "DELIVERY"
                        ? "liquid-glass-pill-active text-[var(--text)]"
                        : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <div className="font-hud font-bold flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-[var(--cyan)]" />
                      Giao tận nơi (COD)
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-80">
                      Ship COD toàn quốc
                    </div>
                  </button>
                </div>

                {(deliveryMethod === "SHOP_PICKUP" || deliveryMethod === "FREE_CITY_20KM") && (
                  <div className="liquid-glass mt-2.5 rounded-xl border-[var(--cyan-border)] p-3 text-xs space-y-2">
                    <p className="text-[var(--text)] leading-relaxed">
                      {deliveryMethod === "SHOP_PICKUP" ? (
                        <>
                          <strong>Nhận hàng tại shop ({storeAddress}):</strong> Không bắt buộc đặt cọc. Tuy nhiên bạn có thể đặt cọc trước để Shop <strong>ưu tiên giữ máy</strong> cho bạn, tránh trường hợp hết hàng trước khi bạn tới.
                        </>
                      ) : (
                        <>
                          <strong>Giao miễn phí nội thành (bán kính 20km):</strong> Không bắt buộc đặt cọc. Tuy nhiên bạn có thể đặt cọc trước để Shop <strong>ưu tiên giữ máy &amp; điều phối giao nhanh</strong> cho bạn.
                        </>
                      )}
                    </p>
                    {paymentMethod === "COD" && codDepositAmount > 0 && (
                      <label className="flex items-center gap-2 cursor-pointer text-[var(--amber)] font-semibold">
                        <input
                          type="checkbox"
                          checked={Boolean(form.watch("optionalDeposit"))}
                          onChange={(e) =>
                            form.setValue("optionalDeposit", e.target.checked)
                          }
                          className="h-4 w-4 accent-amber-400"
                        />
                        <span>
                          Đặt cọc trước {formatVnd(codDepositAmount)} để ưu tiên giữ máy (tùy chọn)
                        </span>
                      </label>
                    )}
                  </div>
                )}
              </div>

              {(deliveryMethod === "DELIVERY" || deliveryMethod === "FREE_CITY_20KM") && (
                <RhfInput
                  control={form.control}
                  name="shippingAddress"
                  label={
                    deliveryMethod === "FREE_CITY_20KM"
                      ? "Địa chỉ nhận máy (nội thành bán kính ≤20km)"
                      : "Địa chỉ nhận máy"
                  }
                  required
                  size="large"
                  prefix={
                    <MapPin className="h-4 w-4 text-[var(--muted)] mr-1" />
                  }
                  placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                />
              )}

              <div>
                <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                  Phương thức thanh toán
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => form.setValue("paymentMethod", "COD")}
                    className={`rounded-xl px-3 py-2.5 text-left text-xs font-hud ${
                      paymentMethod === "COD"
                        ? "liquid-glass-pill-gold"
                        : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <PackageCheck className="h-3.5 w-3.5" />
                      Thanh toán COD
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-80 font-sans">
                      {deliveryMethod === "SHOP_PICKUP" || deliveryMethod === "FREE_CITY_20KM"
                        ? form.watch("optionalDeposit") && codDepositAmount > 0
                          ? `Cọc giữ máy ${formatVnd(codDepositAmount)}`
                          : "Không cần cọc • Kiểm tra máy mới trả"
                        : codDepositAmount > 0
                          ? `Yêu cầu đặt cọc ${formatVnd(codDepositAmount)}`
                          : "Kiểm tra máy mới trả tiền"}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      form.setValue("paymentMethod", "BANK_TRANSFER")
                    }
                    className={`rounded-xl px-3 py-2.5 text-left text-xs font-hud ${
                      paymentMethod === "BANK_TRANSFER"
                        ? "liquid-glass-pill-gold"
                        : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5">
                      <CreditCard className="h-3.5 w-3.5" />
                      Chuyển khoản QR
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-80 font-sans">
                      Tự sinh mã VietQR
                    </div>
                  </button>
                </div>
              </div>

              {/* Coupon Box */}
              <div>
                <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                  Mã giảm giá / Voucher (nếu có)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--amber)]" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Nhập mã (vd: SINHVIEN200)"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] py-2 pl-9 pr-3 text-xs font-hud uppercase text-[var(--text)] outline-none focus:border-cyan-400"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={applyingCoupon}
                    onClick={handleApplyCoupon}
                    className="rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-3.5 text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/25 disabled:opacity-50"
                  >
                    {applyingCoupon ? "..." : "Áp dụng"}
                  </button>
                </div>
                {appliedCoupon && (
                  <div className="mt-1.5 flex items-center justify-between rounded-lg border border-[var(--teal)]/40 bg-[var(--teal)]/12 px-2.5 py-1 text-[11px] text-[var(--teal)]">
                    <span>
                      Đã áp dụng <strong>{appliedCoupon.code}</strong> (-
                      {formatVnd(appliedCoupon.discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput("");
                      }}
                      className="underline hover:text-[var(--text)]"
                    >
                      Gỡ
                    </button>
                  </div>
                )}
              </div>

              <RhfTextArea
                control={form.control}
                name="note"
                label="Ghi chú thêm (nếu có)"
                rows={2}
                placeholder="Ví dụ: Cần cài sẵn Office, nâng cấp RAM 16GB..."
              />

              <div className="cyber-hologram-card rounded-xl p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between text-[var(--muted)]">
                  <span>Tạm tính ({totalItems} sản phẩm):</span>
                  <span>{formatVnd(totalAmount)}</span>
                </div>
                {appliedCoupon && (
                  <div className="flex justify-between text-[var(--teal)] font-semibold">
                    <span>Giảm giá ({appliedCoupon.code}):</span>
                    <span>-{formatVnd(appliedCoupon.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[var(--muted)]">
                  <span>Phí kiểm tra & cài đặt phần mềm:</span>
                  <span className="text-[var(--teal)] font-semibold">
                    Miễn phí
                  </span>
                </div>
                <div className="flex justify-between border-t border-[var(--border)] pt-2 text-sm font-extrabold">
                  <span className="text-[var(--text)]">Tổng thanh toán:</span>
                  <span className="text-[var(--amber)]">
                    {formatVnd(finalPayableAmount)}
                  </span>
                </div>
                {paymentMethod === "COD" &&
                  codDepositAmount > 0 &&
                  (deliveryMethod === "DELIVERY" || Boolean(form.watch("optionalDeposit"))) && (
                  <div className="mt-2 rounded-lg border border-amber-400/40 bg-amber-500/10 p-2.5 space-y-1 text-[11px]">
                    <div className="flex justify-between font-bold text-[var(--amber)]">
                      <span>
                        {deliveryMethod === "SHOP_PICKUP" || deliveryMethod === "FREE_CITY_20KM"
                          ? "Cọc ưu tiên giữ máy (quét VietQR sau khi đặt):"
                          : "Cọc giao hàng (quét VietQR sau khi đặt):"}
                      </span>
                      <span>
                        {formatVnd(Math.min(finalPayableAmount, codDepositAmount))}
                      </span>
                    </div>
                    <div className="flex justify-between text-[var(--muted)]">
                      <span>Còn lại thanh toán COD khi nhận máy:</span>
                      <span className="font-semibold text-[var(--text)]">
                        {formatVnd(Math.max(0, finalPayableAmount - codDepositAmount))}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <TurnstileWidget
                action="order"
                onTokenChange={setTurnstileToken}
                resetSignal={turnstileReset}
              />

              <button
                type="submit"
                disabled={
                  form.formState.isSubmitting ||
                  (turnstileEnabled && !turnstileToken)
                }
                className="hud-btn-gold hud-chamfer-sm flex w-full items-center justify-center gap-2 px-4 py-3.5 text-sm font-extrabold disabled:opacity-60"
              >
                {form.formState.isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {form.formState.isSubmitting
                  ? "Đang gửi đơn hàng..."
                  : "Xác nhận đặt hàng"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
