"use client";

import React, { useState } from "react";
import { BellRing, Check, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { TurnstileWidget, useTurnstileEnabled } from "./TurnstileWidget";

const TOPIC_OPTIONS = [
  { key: "NEW_LAPTOP", label: "Máy mới" },
  { key: "PRICE_DROP", label: "Giảm giá" },
  { key: "FLASH_SALE", label: "Flash Sale" },
] as const;

type TopicKey = (typeof TOPIC_OPTIONS)[number]["key"];

export function StoreSubscribeBox() {
  const [topics, setTopics] = useState<TopicKey[]>([
    "NEW_LAPTOP",
    "PRICE_DROP",
    "FLASH_SALE",
  ]);
  const [channel, setChannel] = useState<"EMAIL" | "PHONE" | "BOTH">("EMAIL");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const turnstileEnabled = useTurnstileEnabled();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const toggleTopic = (key: TopicKey) => {
    setTopics((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((k) => k !== key)
          : prev
        : [...prev, key]
    );
  };

  const needEmail = channel === "EMAIL" || channel === "BOTH";
  const needPhone = channel === "PHONE" || channel === "BOTH";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (needEmail && !email.trim()) {
      toast.error("Vui lòng nhập Email nhận thông báo");
      return;
    }
    if (needPhone && phone.trim().length < 8) {
      toast.error("Vui lòng nhập số điện thoại / Zalo hợp lệ");
      return;
    }

    if (turnstileEnabled && !turnstileToken) {
      toast.error("Vui lòng hoàn tất xác minh bảo mật trước khi đăng ký");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/stock-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          laptopTitle: "Đăng ký nhận tin toàn web",
          notifyChannel: channel,
          customerEmail: email.trim(),
          customerPhone: phone.trim(),
          alertType: topics[0] || "NEW_LAPTOP",
          alertTypes: topics,
          turnstileToken,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Không thể đăng ký lúc này");
      } else {
        setDone(true);
        setEmail("");
        setPhone("");
        toast.success("Đăng ký nhận thông báo máy mới, giảm giá & Flash Sale thành công!");
      }
    } catch {
      toast.error("Lỗi kết nối máy chủ");
    } finally {
      setSubmitting(false);
      setTurnstileReset((v) => v + 1);
    }
  };

  return (
    <div className="liquid-glass rounded-xl p-3 border border-[var(--border)] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BellRing className="h-3.5 w-3.5 text-[var(--amber)] shrink-0" />
          <span className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--text)] truncate">
            Nhận tin máy mới &amp; Sale
          </span>
        </div>
        <div className="inline-flex shrink-0 rounded-md border border-[var(--border)] bg-[var(--surface-2)] p-0.5 text-[10px]">
          {(
            [
              { key: "EMAIL", label: "Email" },
              { key: "PHONE", label: "SĐT" },
              { key: "BOTH", label: "Cả 2" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setChannel(opt.key)}
              className={`rounded px-1.5 py-0.5 font-hud font-bold transition cursor-pointer whitespace-nowrap ${
                channel === opt.key
                  ? "bg-[var(--cyan)] text-[#09111e]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {TOPIC_OPTIONS.map((t) => {
          const active = topics.includes(t.key);
          return (
            <button
              key={t.key}
              type="button"
              aria-pressed={active}
              onClick={() => toggleTopic(t.key)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition cursor-pointer whitespace-nowrap ${
                active
                  ? "border-cyan-400/45 bg-cyan-500/10 text-[var(--text)]"
                  : "border-[var(--border)]/60 bg-[var(--surface-2)]/50 text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <span
                className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition ${
                  active
                    ? "border-[var(--cyan)] bg-[var(--cyan)] text-[#09111e]"
                    : "border-[var(--muted)]/50 bg-transparent"
                }`}
              >
                {active && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              </span>
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {done ? (
        <div className="inline-flex w-full items-center justify-between gap-2 rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1.5 font-hud text-[11px] font-bold text-emerald-300">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            Đã đăng ký!
          </span>
          <button
            type="button"
            onClick={() => setDone(false)}
            className="underline text-[10px] cursor-pointer"
          >
            Thêm
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            {needEmail && (
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email của bạn..."
                className="h-8 min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)]"
              />
            )}
            {needPhone && (
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="SĐT / Zalo..."
                className="h-8 min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)]"
              />
            )}
            <button
              type="submit"
              disabled={submitting || (turnstileEnabled && !turnstileToken)}
              className="hud-btn-gold hud-chamfer-sm h-8 shrink-0 px-3 font-hud text-[11px] font-extrabold uppercase whitespace-nowrap disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "..." : "Đăng ký"}
            </button>
          </div>
          <TurnstileWidget
            action="stock_alert"
            onTokenChange={setTurnstileToken}
            resetSignal={turnstileReset}
            compact
            className="mt-1"
          />
        </form>
      )}
    </div>
  );
}
