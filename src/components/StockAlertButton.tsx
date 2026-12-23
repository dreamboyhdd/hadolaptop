"use client";

import React, { useState } from "react";
import { BellRing, CheckCircle2 } from "lucide-react";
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
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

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
          alertType: isSold ? "BACK_IN_STOCK" : "PRICE_DROP",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không thể đăng ký lúc này");
      } else {
        setDone(true);
        toast.success("Đã ghi nhận! Shop sẽ nhắn Zalo/gọi bạn ngay khi có máy phù hợp.");
      }
    } catch {
      toast.error("Lỗi kết nối máy chủ");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-3 py-2 text-xs font-semibold text-emerald-300">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        Đã đăng ký nhận tin báo {isSold ? "hàng về" : "giảm giá"}!
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/10 px-3 py-1.5 font-hud text-xs font-bold text-[var(--amber)] hover:bg-amber-500/20 transition-colors"
      >
        <BellRing className="h-3.5 w-3.5" />
        {isSold ? "Báo tôi khi có máy tương tự về kho" : "Nhận thông báo khi máy giảm giá / Flash Sale"}
      </button>

      {open && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên của bạn (tùy chọn)"
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)]"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Số điện thoại / Zalo *"
            className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="hud-btn-gold hud-chamfer-sm px-4 py-1.5 font-hud text-xs font-bold uppercase disabled:opacity-60"
          >
            {submitting ? "Đang gửi..." : "Đăng ký"}
          </button>
        </form>
      )}
    </div>
  );
}
