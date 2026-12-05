"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  Hash,
  Loader2,
  MapPin,
  Package,
  Phone,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateTimeVi, formatVnd } from "@/lib/format";
import { buildVietQrUrl, getPaymentStatusMeta } from "@/lib/payment";

interface LookupOrderResult {
  orderCode: string;
  customerName: string;
  deliveryMethod: string;
  shippingAddress: string;
  paymentMethod: string;
  paymentStatus: string;
  depositAmount: number;
  couponCode: string;
  discountAmount: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  items: Array<{
    id: string;
    titleSnapshot: string;
    slugSnapshot: string;
    priceSnapshot: number;
    upgradeSummary: string;
    quantity: number;
  }>;
}

const STEPS = [
  { key: "NEW", label: "Mới tiếp nhận" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "SHIPPING", label: "Đang giao / Chuẩn bị" },
  { key: "COMPLETED", label: "Hoàn thành" },
];

export function OrderLookupClient({
  initialCode = "",
  storePhone,
  bankId = "MB",
  bankAccountNo = "",
  bankAccountName = "",
}: {
  initialCode?: string;
  storePhone: string;
  bankId?: string;
  bankAccountNo?: string;
  bankAccountName?: string;
}) {
  const [lookupMode, setLookupMode] = useState<"phone" | "code">(
    initialCode.trim() ? "code" : "phone"
  );
  const [orderCode, setOrderCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingPay, setCheckingPay] = useState(false);
  const [orders, setOrders] = useState<LookupOrderResult[]>([]);
  const [selectedCode, setSelectedCode] = useState("");
  const [error, setError] = useState("");

  const runLookup = async (payload: { orderCode?: string; phone?: string }) => {
    setError("");
    setOrders([]);
    setSelectedCode("");
    setLoading(true);
    try {
      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Không tìm thấy đơn hàng.";
        setError(msg);
        toast.error(msg);
        return;
      }
      const list: LookupOrderResult[] = Array.isArray(data.orders)
        ? data.orders
        : data.order
          ? [data.order]
          : [];
      setOrders(list);
      if (list[0]) setSelectedCode(list[0].orderCode);
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode.trim().length >= 4) {
      runLookup({ orderCode: initialCode.trim() });
    }
  }, [initialCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lookupMode === "phone") {
      if (phone.trim().length < 8) {
        setError("Vui lòng nhập số điện thoại đặt hàng (tối thiểu 8 số).");
        return;
      }
      await runLookup({ phone: phone.trim() });
    } else {
      if (orderCode.trim().length < 4) {
        setError("Vui lòng nhập mã đơn hàng (tối thiểu 4 ký tự).");
        return;
      }
      await runLookup({ orderCode: orderCode.trim() });
    }
  };

  const activeOrder =
    orders.find((o) => o.orderCode === selectedCode) || orders[0] || null;

  const handlePaymentAction = async (action: "check" | "report_transferred") => {
    if (!activeOrder) return;
    setCheckingPay(true);
    try {
      const res = await fetch("/api/orders/payment-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderCode: activeOrder.orderCode,
          phone: lookupMode === "phone" ? phone.trim() : "",
          action,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không thể kiểm tra thanh toán.");
        return;
      }
      const nextStatus: string =
        data.payment?.paymentStatus || activeOrder.paymentStatus;
      setOrders((prev) =>
        prev.map((o) =>
          o.orderCode === activeOrder.orderCode
            ? {
                ...o,
                paymentStatus: nextStatus,
                status: data.payment?.status || o.status,
              }
            : o
        )
      );
      if (action === "report_transferred") {
        toast.success(
          "Đã báo chuyển khoản tới shop! Admin sẽ đối soát và xác nhận ngay."
        );
      } else {
        toast.info(`Trạng thái thanh toán: ${getPaymentStatusMeta(nextStatus).label}`);
      }
    } catch {
      toast.error("Lỗi kết nối khi kiểm tra thanh toán.");
    } finally {
      setCheckingPay(false);
    }
  };

  const activeStepIdx = activeOrder
    ? STEPS.findIndex((s) => s.key === activeOrder.status)
    : -1;

  const isCodDeposit = Boolean(
    activeOrder &&
      activeOrder.paymentMethod === "COD" &&
      (activeOrder.depositAmount || 0) > 0
  );
  const payExpectedAmount = activeOrder
    ? isCodDeposit
      ? activeOrder.depositAmount
      : activeOrder.totalAmount
    : 0;
  const qrNote = activeOrder
    ? isCodDeposit
      ? `COC ${activeOrder.orderCode}`
      : `THANHTOAN ${activeOrder.orderCode}`
    : "";
  const qrUrl =
    activeOrder &&
    activeOrder.status !== "CANCELLED" &&
    (activeOrder.paymentStatus === "UNPAID" ||
      activeOrder.paymentStatus === "CUSTOMER_REPORTED" ||
      activeOrder.paymentStatus === "PAYMENT_ISSUE") &&
    (activeOrder.paymentMethod === "BANK_TRANSFER" || isCodDeposit)
      ? buildVietQrUrl({
          bankId,
          bankAccountNo,
          bankAccountName,
          amount: payExpectedAmount,
          description: qrNote,
        })
      : "";
  const payMeta = getPaymentStatusMeta(activeOrder?.paymentStatus);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/45 bg-cyan-500/12 px-3 py-1 font-hud text-xs font-bold text-[var(--cyan)]">
          <Package className="h-3.5 w-3.5" />
          THEO DÕI HÀNH TRÌNH ĐƠN HÀNG
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
          Tra Cứu Đơn Hàng Nhanh
        </h1>
        <p className="text-xs sm:text-sm text-[var(--muted)]">
          Chỉ cần nhập <strong className="text-[var(--text)]">Số điện thoại</strong>{" "}
          hoặc <strong className="text-[var(--text)]">Mã đơn hàng</strong> để kiểm tra
          tiến độ giao hàng và trạng thái thanh toán VietQR.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="hud-frame hud-chamfer p-5 sm:p-6 space-y-4"
      >
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
          <button
            type="button"
            onClick={() => {
              setLookupMode("phone");
              setError("");
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 font-hud text-xs font-bold transition-colors ${
              lookupMode === "phone"
                ? "bg-[var(--amber)] text-slate-950 shadow"
                : "text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Phone className="h-3.5 w-3.5" />
            Theo Số điện thoại
          </button>
          <button
            type="button"
            onClick={() => {
              setLookupMode("code");
              setError("");
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 font-hud text-xs font-bold transition-colors ${
              lookupMode === "code"
                ? "bg-[var(--cyan)] text-slate-950 shadow"
                : "text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Hash className="h-3.5 w-3.5" />
            Theo Mã đơn hàng
          </button>
        </div>

        {lookupMode === "phone" ? (
          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Nhập Số điện thoại bạn đã dùng để đặt hàng *
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--amber)]" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ví dụ: 09xx xxx xxx"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] pl-10 pr-3.5 py-3 text-sm text-[var(--text)] outline-none focus:border-[var(--amber)]"
              />
            </div>
          </div>
        ) : (
          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Nhập Mã đơn hàng *
            </label>
            <div className="relative">
              <Hash className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cyan)]" />
              <input
                type="text"
                required
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                placeholder="Ví dụ: LP261202-1234"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] pl-10 pr-3.5 py-3 text-sm font-hud uppercase text-[var(--text)] outline-none focus:border-cyan-400"
              />
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--amber)] py-3 text-sm font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          {lookupMode === "phone"
            ? "Tìm tất cả đơn hàng theo SĐT"
            : "Kiểm tra đơn hàng"}
        </button>
      </form>

      {/* Multi-order switcher when phone has multiple orders */}
      {orders.length > 1 && (
        <div className="hud-frame p-4 space-y-2.5">
          <div className="font-hud text-xs font-bold text-[var(--cyan)]">
            Tìm thấy {orders.length} đơn hàng cho số điện thoại {phone}:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {orders.map((o) => {
              const active = o.orderCode === activeOrder?.orderCode;
              const pMeta = getPaymentStatusMeta(o.paymentStatus);
              return (
                <button
                  key={o.orderCode}
                  type="button"
                  onClick={() => setSelectedCode(o.orderCode)}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    active
                      ? "border-cyan-400 bg-cyan-500/15"
                      : "border-[var(--border)] bg-[var(--surface-2)]/70 hover:border-cyan-400/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-hud text-xs font-bold text-[var(--amber)]">
                      #{o.orderCode}
                    </span>
                    <span className="font-hud text-xs font-extrabold text-[var(--text)]">
                      {formatVnd(o.totalAmount)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
                    <span>{formatDateTimeVi(o.createdAt)}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${pMeta.badgeClass}`}
                    >
                      {pMeta.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeOrder && (
        <div className="hud-frame hud-chamfer p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
            <div>
              <p className="font-hud text-lg font-extrabold text-[var(--amber)]">
                Đơn #{activeOrder.orderCode}
              </p>
              <p className="text-xs text-[var(--muted)]">
                Khách:{" "}
                <strong className="text-[var(--text)]">
                  {activeOrder.customerName}
                </strong>{" "}
                • Đặt lúc {formatDateTimeVi(activeOrder.createdAt)}
              </p>
            </div>
            <span className="font-hud text-lg font-extrabold text-[var(--cyan)]">
              {formatVnd(activeOrder.totalAmount)}
            </span>
          </div>

          {activeOrder.status === "CANCELLED" ? (
            <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs font-semibold text-red-400">
              <XCircle className="h-4 w-4 shrink-0" />
              Đơn hàng này đã bị hủy. Liên hệ {storePhone} nếu bạn cần hỗ trợ lại.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STEPS.map((st, idx) => {
                const done = activeStepIdx >= idx;
                return (
                  <div
                    key={st.key}
                    className={`rounded-xl border p-3 text-center transition-colors ${
                      done
                        ? "border-[var(--teal)]/60 bg-[var(--teal)]/15 text-[var(--teal)]"
                        : "border-[var(--border)] bg-[var(--surface-2)]/50 text-[var(--muted)]"
                    }`}
                  >
                    <CheckCircle2
                      className={`mx-auto h-4 w-4 mb-1 ${
                        done ? "text-[var(--teal)]" : "opacity-35"
                      }`}
                    />
                    <p className="font-hud text-[11px] font-bold">{st.label}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Payment Status & VietQR Lookup Card */}
          <div
            className={`rounded-2xl p-4 sm:p-5 space-y-3.5 ${
              activeOrder.paymentStatus === "PAID" ||
              activeOrder.paymentStatus === "DEPOSIT_PAID"
                ? "border-2 border-emerald-400 bg-gradient-to-br from-emerald-500/20 via-emerald-500/10 to-teal-500/15 shadow-[0_0_25px_rgba(16,185,129,0.2)]"
                : "border border-cyan-400/35 bg-cyan-500/5"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-hud text-xs font-bold uppercase text-[var(--text)] flex items-center gap-2">
                {activeOrder.paymentStatus === "PAID" ||
                activeOrder.paymentStatus === "DEPOSIT_PAID" ? (
                  <ShieldCheck className="h-5 w-5 text-emerald-300" />
                ) : (
                  <QrCode className="h-4 w-4 text-cyan-400" />
                )}
                {activeOrder.paymentStatus === "PAID"
                  ? "ĐÃ XÁC NHẬN THANH TOÁN ĐỦ"
                  : activeOrder.paymentStatus === "DEPOSIT_PAID"
                    ? "ĐÃ XÁC NHẬN ĐẶT CỌC GIAO HÀNG ĐỦ"
                    : "Trạng thái thanh toán (Admin xác nhận)"}
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-hud text-[11px] font-bold ${payMeta.badgeClass}`}
              >
                {payMeta.label}
              </span>
            </div>

            <div className="text-xs sm:text-sm text-[var(--muted)] space-y-1">
              <div>
                Phương thức:{" "}
                <strong className="text-[var(--text)]">
                  {activeOrder.paymentMethod === "COD"
                    ? isCodDeposit
                      ? `COD (Cọc giao hàng ${formatVnd(
                          activeOrder.depositAmount
                        )})`
                      : "Thanh toán khi nhận hàng (COD)"
                    : "Chuyển khoản VietQR"}
                </strong>
              </div>
              {activeOrder.paymentStatus === "PAID" && (
                <div className="text-emerald-300 font-semibold">
                  ✓ Admin đã xác nhận nhận đủ {formatVnd(activeOrder.totalAmount)} cho đơn hàng này.
                </div>
              )}
              {isCodDeposit && (
                <div>
                  Còn lại thanh toán COD khi nhận máy:{" "}
                  <strong className="text-[var(--amber)]">
                    {formatVnd(
                      Math.max(
                        0,
                        activeOrder.totalAmount - activeOrder.depositAmount
                      )
                    )}
                  </strong>
                </div>
              )}
              <p className="pt-0.5 text-xs">{payMeta.description}</p>
            </div>

            {qrUrl && (
              <div className="flex flex-col sm:flex-row items-center gap-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="rounded-2xl bg-white p-3 shrink-0 shadow-xl border-2 border-cyan-300/60">
                  <img
                    src={qrUrl}
                    alt="VietQR thanh toán"
                    className="h-72 w-72 sm:h-[340px] sm:w-[340px] object-contain"
                  />
                </div>
                <div className="text-xs sm:text-sm space-y-2 w-full">
                  <div className="font-bold text-[var(--amber)]">
                    Quét VietQR: {formatVnd(payExpectedAmount)}
                  </div>
                  <div className="text-[var(--muted)]">
                    {bankId} • STK:{" "}
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(bankAccountNo);
                        toast.success("Đã sao chép số tài khoản");
                      }}
                      className="inline-flex items-center gap-1 font-hud font-bold text-cyan-300 underline"
                    >
                      {bankAccountNo} <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {bankAccountName && (
                    <div className="text-[var(--muted)]">
                      Chủ TK: <strong className="text-[var(--text)]">{bankAccountName}</strong>
                    </div>
                  )}
                  <div className="text-[var(--muted)]">
                    Nội dung:{" "}
                    <strong className="text-[var(--text)]">{qrNote}</strong>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {activeOrder.status !== "CANCELLED" &&
                (activeOrder.paymentStatus === "UNPAID" ||
                  activeOrder.paymentStatus === "PAYMENT_ISSUE") &&
                (activeOrder.paymentMethod === "BANK_TRANSFER" || isCodDeposit) && (
                  <button
                    type="button"
                    disabled={checkingPay}
                    onClick={() => handlePaymentAction("report_transferred")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--teal)] px-3 py-1.5 text-xs font-bold text-slate-950 hover:brightness-110 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {activeOrder.paymentStatus === "PAYMENT_ISSUE"
                      ? "Tôi đã chuyển khoản lại xong"
                      : "Tôi đã chuyển khoản xong"}
                  </button>
                )}
              <button
                type="button"
                disabled={checkingPay}
                onClick={() => handlePaymentAction("check")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/25 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${checkingPay ? "animate-spin" : ""}`}
                />
                Kiểm tra lại trạng thái thanh toán
              </button>
            </div>
          </div>

          <div className="divide-y divide-[var(--border)]/60 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 px-3.5">
            {activeOrder.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div>
                  <Link
                    href={`/laptop/${item.slugSnapshot}`}
                    className="font-bold text-[var(--text)] hover:text-[var(--cyan)]"
                  >
                    {item.titleSnapshot}
                  </Link>{" "}
                  <span className="text-[var(--muted)]">× {item.quantity}</span>
                  {item.upgradeSummary && (
                    <p className="text-[11px] text-[var(--cyan)]">
                      Nâng cấp: {item.upgradeSummary}
                    </p>
                  )}
                </div>
                <span className="font-hud font-bold text-[var(--amber)]">
                  {formatVnd(item.priceSnapshot * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              {activeOrder.deliveryMethod === "DELIVERY" ||
              activeOrder.deliveryMethod === "FREE_CITY_20KM" ? (
                <Truck className="h-3.5 w-3.5 text-[var(--cyan)]" />
              ) : (
                <MapPin className="h-3.5 w-3.5 text-[var(--amber)]" />
              )}
              {activeOrder.shippingAddress}
            </span>
            <a
              href={`tel:${storePhone}`}
              className="inline-flex items-center gap-1 font-bold text-[var(--cyan)] hover:underline"
            >
              <Phone className="h-3.5 w-3.5" /> Hỗ trợ: {storePhone}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
