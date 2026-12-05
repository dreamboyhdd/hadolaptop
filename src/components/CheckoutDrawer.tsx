"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { RhfInput, RhfTextArea } from "./FormFields";
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  CheckCircle2,
  Phone,
  MapPin,
  Loader2,
} from "lucide-react";
import { useStore } from "./StoreProvider";
import { SmartMedia } from "./SmartMedia";
import { formatVnd } from "@/lib/format";

interface CheckoutDrawerProps {
  storePhone: string;
  storeAddress: string;
  googleMapUrl: string;
}

interface OrderSuccessData {
  orderCode: string;
  totalAmount: number;
  deliveryMethod: string;
  paymentMethod: string;
}

const checkoutSchema = z
  .object({
    customerName: z.string().trim().min(2, "Vui lòng nhập họ và tên").max(100),
    customerPhone: z
      .string()
      .trim()
      .regex(/^(0|\+84)[0-9]{8,10}$/, "Số điện thoại chưa đúng định dạng Việt Nam"),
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

export function CheckoutDrawer({
  storePhone,
  storeAddress,
  googleMapUrl,
}: CheckoutDrawerProps) {
  const {
    cart,
    totalAmount,
    isCheckoutOpen,
    closeCheckout,
    updateQuantity,
    removeFromCart,
    clearCart,
    user,
  } = useStore();

  const [error, setError] = useState("");
  const [successOrder, setSuccessOrder] = useState<OrderSuccessData | null>(null);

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
    if (!isCheckoutOpen || !user) return;
    if (!form.getValues("customerName") && user.name) {
      form.setValue("customerName", user.name);
    }
    if (!form.getValues("customerPhone") && user.phone) {
      form.setValue("customerPhone", user.phone);
    }
    if (!form.getValues("shippingAddress") && user.defaultAddress) {
      form.setValue("shippingAddress", user.defaultAddress);
    }
  }, [isCheckoutOpen, user, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    setError("");
    if (cart.length === 0) {
      const msg = "Giỏ hàng đang trống. Vui lòng chọn laptop trước.";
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
          items: cart.map((i) => ({ laptopId: i.laptopId, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Không thể tạo đơn hàng. Vui lòng thử lại.";
        setError(msg);
        toast.error(msg);
        return;
      }

      setSuccessOrder(data.order);
      clearCart();
      form.reset();
      toast.success(`Đặt hàng thành công! Mã đơn #${data.order.orderCode}`);
    } catch {
      const msg = "Lỗi kết nối mạng. Vui lòng gọi trực tiếp " + storePhone;
      setError(msg);
      toast.error(msg);
    }
  });

  const handleClose = () => {
    setSuccessOrder(null);
    setError("");
    closeCheckout();
  };

  return (
    <AnimatePresence>
      {isCheckoutOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[90] flex justify-end bg-black/75 backdrop-blur-sm"
          onClick={handleClose}
        >
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative flex h-full w-full max-w-lg flex-col border-l border-cyan-400/35 bg-[var(--bg)] shadow-[0_0_40px_rgba(37,244,238,0.15)]"
            onClick={(e) => e.stopPropagation()}
          >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[var(--amber)]" />
            <h2 className="font-hud text-base font-bold text-[var(--text)]">
              {successOrder ? "Đặt Hàng Thành Công" : "Giỏ Hàng & Đặt Mua Nhanh"}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng giỏ hàng"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {!successOrder && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs">
              {user ? (
                <span className="text-cyan-300">
                  Giỏ hàng riêng của <strong>{user.name}</strong> • Đã đồng bộ tài khoản
                </span>
              ) : (
                <>
                  <span className="text-[var(--muted)]">
                    Đăng nhập để lưu giỏ hàng riêng theo tài khoản
                  </span>
                  <Link
                    href="/tai-khoan/dang-nhap"
                    onClick={handleClose}
                    className="shrink-0 font-hud font-bold text-cyan-300 hover:underline"
                  >
                    Đăng nhập →
                  </Link>
                </>
              )}
            </div>
          )}

          {successOrder ? (
            <div className="hud-frame hud-chamfer p-5 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--teal)]/20 text-[var(--teal)] border border-[var(--teal)]/50">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <p className="font-hud text-xs uppercase tracking-wider text-[var(--teal)]">
                  Hệ thống đã tiếp nhận đơn hàng
                </p>
                <h3 className="mt-1 font-hud text-xl font-bold text-[var(--amber)]">
                  Mã đơn: #{successOrder.orderCode}
                </h3>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Thông tin đơn đã được gửi trực tiếp tới điện thoại chủ shop. Shop sẽ liên hệ xác nhận trong ít phút!
                </p>
              </div>

              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-3.5 text-left text-sm space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">Tổng thanh toán:</span>
                  <span className="font-hud font-bold text-[var(--amber)]">
                    {formatVnd(successOrder.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">Hình thức nhận:</span>
                  <span>
                    {successOrder.deliveryMethod === "SHOP_PICKUP"
                      ? "Nhận tại cửa hàng"
                      : "Giao tận nơi"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">Thanh toán:</span>
                  <span>
                    {successOrder.paymentMethod === "COD"
                      ? "COD kiểm tra máy"
                      : "Chuyển khoản"}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <a
                  href={`tel:${storePhone}`}
                  className="hud-btn-gold hud-chamfer-sm flex items-center justify-center gap-2 py-2.5 text-sm"
                >
                  <Phone className="h-4 w-4" />
                  Gọi ngay {storePhone} nếu cần gấp
                </a>
                <a
                  href={googleMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] py-2.5 text-sm font-medium text-[var(--text)] hover:border-cyan-400"
                >
                  <MapPin className="h-4 w-4 text-cyan-400" />
                  Xem đường đến {storeAddress}
                </a>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-1 text-xs text-[var(--muted)] underline hover:text-[var(--text)]"
                >
                  Tiếp tục xem thêm laptop
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="hud-frame hud-chamfer p-8 text-center space-y-3">
              <ShoppingBag className="mx-auto h-10 w-10 text-[var(--muted)]" />
              <p className="font-hud text-sm text-[var(--text)]">
                Bạn chưa chọn chiếc laptop nào
              </p>
              <p className="text-xs text-[var(--muted)]">
                Hãy chọn laptop bạn thích và bấm &quot;Mua Ngay&quot; hoặc thêm vào giỏ để đặt giữ máy nhanh.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="hud-btn-purple hud-chamfer-sm mt-2 px-5 py-2 text-xs uppercase"
              >
                Xem Danh Sách Laptop
              </button>
            </div>
          ) : (
            <>
              {/* Cart Items */}
              <div className="space-y-2.5">
                {cart.map((item) => (
                  <div
                    key={item.laptopId}
                    className="flex gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5"
                  >
                    <Link
                      href={`/laptop/${item.slug}`}
                      onClick={handleClose}
                      className="h-16 w-24 shrink-0 overflow-hidden rounded"
                    >
                      <SmartMedia
                        src={item.coverImageUrl}
                        alt={item.title}
                        placeholderColor={item.placeholderColor}
                        compact
                        className="h-full w-full"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <Link
                        href={`/laptop/${item.slug}`}
                        onClick={handleClose}
                        className="font-hud text-xs font-bold text-[var(--text)] line-clamp-2 hover:text-[var(--amber)]"
                      >
                        {item.title}
                      </Link>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="font-hud text-xs font-bold text-[var(--amber)]">
                          {formatVnd(item.price)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.laptopId, -1)}
                            className="flex h-6 w-6 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-xs"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center font-hud text-xs">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.laptopId, 1)}
                            className="flex h-6 w-6 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] text-xs"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.laptopId)}
                            className="ml-1 text-[var(--red)] hover:opacity-80"
                            title="Xóa"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total */}
              <div className="flex items-center justify-between rounded-lg border border-[var(--amber)]/40 bg-[var(--amber)]/10 px-3.5 py-2.5">
                <span className="font-hud text-xs uppercase text-[var(--text)]">
                  Tổng tiền tạm tính:
                </span>
                <span className="font-hud text-lg font-bold text-[var(--amber)]">
                  {formatVnd(totalAmount)}
                </span>
              </div>

              {/* Checkout Form */}
              {!user && (
                <div className="flex items-center justify-between rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs">
                  <span className="text-[var(--muted)]">Có tài khoản? Lưu đơn hàng tự động</span>
                  <Link
                    href="/tai-khoan/dang-nhap"
                    onClick={handleClose}
                    className="font-hud font-bold text-cyan-300 hover:underline shrink-0"
                  >
                    Đăng nhập →
                  </Link>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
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
                  placeholder="Ví dụ: Nguyễn Văn A"
                />

                <RhfInput
                  control={form.control}
                  name="customerPhone"
                  label="Số điện thoại / Zalo"
                  required
                  type="tel"
                  placeholder="09xx xxx xxx"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => form.setValue("deliveryMethod", "SHOP_PICKUP")}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      deliveryMethod === "SHOP_PICKUP"
                        ? "border-cyan-400 bg-cyan-500/15 text-[var(--text)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                    }`}
                  >
                    <div className="font-hud font-bold">Lấy Tại Shop</div>
                    <div className="mt-0.5 text-[11px] opacity-80">Không bắt buộc cọc</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => form.setValue("deliveryMethod", "FREE_CITY_20KM")}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      deliveryMethod === "FREE_CITY_20KM"
                        ? "border-emerald-400 bg-emerald-500/15 text-[var(--text)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                    }`}
                  >
                    <div className="font-hud font-bold">Miễn phí nội thành ≤20km</div>
                    <div className="mt-0.5 text-[11px] opacity-80">Giao miễn phí 0đ</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => form.setValue("deliveryMethod", "DELIVERY")}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      deliveryMethod === "DELIVERY"
                        ? "border-cyan-400 bg-cyan-500/15 text-[var(--text)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                    }`}
                  >
                    <div className="font-hud font-bold">Giao Hàng Tận Nơi</div>
                    <div className="mt-0.5 text-[11px] opacity-80">COD toàn quốc</div>
                  </button>
                </div>

                {(deliveryMethod === "SHOP_PICKUP" || deliveryMethod === "FREE_CITY_20KM") && (
                  <div className="rounded-lg border border-cyan-400/35 bg-cyan-500/10 p-2.5 text-[11px] text-cyan-200 space-y-1.5">
                    <div>
                      {deliveryMethod === "SHOP_PICKUP" ? (
                        <>
                          Nhận tại shop ({storeAddress}): <strong>Không bắt buộc cọc</strong>. Bạn có thể chọn cọc trước để Shop ưu tiên giữ máy cho bạn.
                        </>
                      ) : (
                        <>
                          Giao miễn phí nội thành (≤20km): <strong>Không bắt buộc cọc</strong>. Bạn có thể chọn cọc trước để Shop ưu tiên giữ máy cho bạn.
                        </>
                      )}
                    </div>
                    {paymentMethod === "COD" && (
                      <label className="flex items-center gap-2 cursor-pointer text-[var(--amber)] font-semibold">
                        <input
                          type="checkbox"
                          checked={Boolean(form.watch("optionalDeposit"))}
                          onChange={(e) =>
                            form.setValue("optionalDeposit", e.target.checked)
                          }
                          className="h-3.5 w-3.5 accent-amber-400"
                        />
                        <span>Đặt cọc trước để ưu tiên giữ máy (tùy chọn)</span>
                      </label>
                    )}
                  </div>
                )}

                {(deliveryMethod === "DELIVERY" || deliveryMethod === "FREE_CITY_20KM") && (
                  <RhfInput
                    control={form.control}
                    name="shippingAddress"
                    label={
                      deliveryMethod === "FREE_CITY_20KM"
                        ? "Địa chỉ nhận máy (nội thành ≤20km)"
                        : "Địa chỉ nhận máy"
                    }
                    required
                    placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                  />
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => form.setValue("paymentMethod", "COD")}
                    className={`rounded-lg border px-3 py-2 text-xs font-hud ${
                      paymentMethod === "COD"
                        ? "border-[var(--amber)] bg-[var(--amber)]/15 text-[var(--amber)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                    }`}
                  >
                    Kiểm tra máy mới trả (COD)
                  </button>
                  <button
                    type="button"
                    onClick={() => form.setValue("paymentMethod", "BANK_TRANSFER")}
                    className={`rounded-lg border px-3 py-2 text-xs font-hud ${
                      paymentMethod === "BANK_TRANSFER"
                        ? "border-[var(--amber)] bg-[var(--amber)]/15 text-[var(--amber)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                    }`}
                  >
                    Chuyển khoản ngân hàng
                  </button>
                </div>

                <RhfTextArea
                  control={form.control}
                  name="note"
                  label="Ghi chú (giờ ghé shop, nâng cấp RAM/SSD...)"
                  placeholder="Ví dụ: Chiều 5h ghé xem máy..."
                  rows={2}
                />

                {error && (
                  <p className="rounded-lg border border-[var(--red)]/50 bg-[var(--red)]/10 px-3 py-2 text-xs text-[var(--red)]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={form.formState.isSubmitting}
                  className="hud-btn-gold hud-chamfer-sm flex w-full items-center justify-center gap-2 py-3 font-hud text-sm uppercase tracking-wider disabled:opacity-60"
                >
                  {form.formState.isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Đang gửi đơn hàng...
                    </>
                  ) : (
                    <>Xác Nhận Đặt Mua ({formatVnd(totalAmount)})</>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
