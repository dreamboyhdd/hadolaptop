"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BellRing, CheckCircle2, X } from "lucide-react";
import { toast } from "sonner";

export function StockAlertButton({
  laptopId,
  laptopTitle,
  isSold,
}: {
  laptopId: string;
  laptopTitle: string;
  isSold: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/stock-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          laptopId,
          laptopTitle,
          customerName: name.trim(),
          customerPhone: phone.trim(),
          note: note.trim(),
          alertType: isSold ? "BACK_IN_STOCK" : "PRICE_DROP",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không thể đăng ký lúc này");
      } else {
        setDone(true);
        setOpen(false);
        toast.success(
          "Đã gửi thông tin tới shop! Nhân viên sẽ nhắn Zalo hoặc gọi bạn ngay khi có máy phù hợp."
        );
      }
    } catch {
      toast.error("Lỗi kết nối máy chủ");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <span className="liquid-glass-pill hud-chamfer-sm inline-flex h-8 items-center gap-1.5 border-emerald-400/45 bg-emerald-500/15 px-3 font-hud text-[11.5px] font-bold text-emerald-300 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        Đã đăng ký
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="liquid-glass-pill-gold hud-chamfer-sm inline-flex h-8 shrink-0 items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 font-hud text-[11px] sm:text-[11.5px] font-bold cursor-pointer whitespace-nowrap"
      >
        <BellRing className="h-3.5 w-3.5 shrink-0" />
        <span className="sm:hidden">{isSold ? "Báo hàng về" : "Báo giảm giá"}</span>
        <span className="hidden sm:inline">
          {isSold ? "Nhận thông báo hàng về" : "Nhận thông báo giảm giá"}
        </span>
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="stock-alert-modal-title"
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          >
          <div
            className="hud-frame hud-chamfer w-full max-w-md p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h3
                  id="stock-alert-modal-title"
                  className="font-hud text-sm sm:text-base font-bold text-[var(--amber)] flex items-center gap-2"
                >
                  <BellRing className="h-4 w-4 shrink-0" />
                  {isSold
                    ? "Đăng ký báo khi có máy tương tự"
                    : "Đăng ký nhận báo giảm giá"}
                </h3>
                <p className="mt-1 text-xs text-[var(--muted)] line-clamp-2">
                  Sản phẩm: <strong className="text-[var(--text)]">{laptopTitle}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng"
                className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-hud font-bold text-[var(--text)]">
                  Tên của bạn
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Anh Minh"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-[var(--cyan)]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-hud font-bold text-[var(--text)]">
                  Số điện thoại / Zalo nhận tin <span className="text-rose-400">*</span>
                </label>
                <input
                  type="tel"
                  required
                  autoFocus
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="090xxxxxxx"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-[var(--cyan)]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-hud font-bold text-[var(--text)]">
                  Ghi chú thêm (tùy chọn)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Cần bản RAM 16GB, tầm giá dưới 14tr..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-[var(--cyan)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-[var(--border)] px-4 py-2 font-hud text-xs font-bold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="hud-btn-gold hud-chamfer-sm px-5 py-2 font-hud text-xs font-bold uppercase disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? "Đang gửi..." : "Gửi đăng ký"}
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
