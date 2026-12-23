"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, CheckCircle2, CreditCard, Phone } from "lucide-react";
import { formatVnd } from "@/lib/format";

export interface InstallmentLaptopOption {
  id: string;
  title: string;
  slug: string;
  price: number;
}

const TENOR_OPTIONS = [3, 6, 9, 12];

export function InstallmentCalculatorClient({
  laptops,
  initialPrice,
  storePhone,
}: {
  laptops: InstallmentLaptopOption[];
  initialPrice: number;
  storePhone: string;
}) {
  const [price, setPrice] = useState(initialPrice || 15_000_000);
  const [downPercent, setDownPercent] = useState(20);
  const [months, setMonths] = useState(6);

  const calc = useMemo(() => {
    const downPayment = Math.round((price * downPercent) / 100);
    const loanAmount = Math.max(0, price - downPayment);
    const monthlyZero = months > 0 ? Math.round(loanAmount / months) : 0;
    return { downPayment, loanAmount, monthlyZero };
  }, [price, downPercent, months]);

  return (
    <div className="space-y-6">
      <section className="hud-frame hud-chamfer p-5 sm:p-7 space-y-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/12 px-3 py-0.5 font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--cyan)]">
            <CreditCard className="h-3.5 w-3.5" />
            ƯỚC TÍNH TRẢ GÓP LINH HOẠT
          </span>
          <h1 className="text-xl sm:text-3xl font-extrabold hud-gradient-text">
            Tính Nhanh Khoản Trả Góp Mua Laptop
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)]">
            Chọn mẫu máy sẵn kho hoặc nhập mức giá mong muốn để xem ước tính số tiền trả trước và khoản góp hàng tháng.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            {laptops.length > 0 && (
              <div className="space-y-1.5">
                <label className="font-hud text-xs font-bold text-[var(--cyan)]">
                  Chọn nhanh máy sẵn kho
                </label>
                <select
                  onChange={(e) => {
                    const found = laptops.find((l) => l.id === e.target.value);
                    if (found) setPrice(found.price);
                  }}
                  defaultValue=""
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs sm:text-sm text-[var(--text)] outline-none focus:border-[var(--cyan)]"
                >
                  <option value="">-- Tự nhập giá hoặc chọn mẫu máy --</option>
                  {laptops.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title} ({formatVnd(l.price)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-hud font-bold text-[var(--text)]">Giá trị máy</span>
                <span className="font-hud font-extrabold text-[var(--amber)]">
                  {formatVnd(price)}
                </span>
              </div>
              <input
                type="range"
                min={5_000_000}
                max={45_000_000}
                step={500_000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-hud font-bold text-[var(--text)]">
                  Trả trước ({downPercent}%)
                </span>
                <span className="font-hud font-bold text-[var(--cyan)]">
                  {formatVnd(calc.downPayment)}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[0, 10, 20, 30, 40, 50].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDownPercent(pct)}
                    className={`rounded-full px-3 py-1 font-hud text-xs font-bold ${
                      downPercent === pct
                        ? "liquid-glass-pill-active"
                        : "liquid-glass-pill text-[var(--muted)]"
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="font-hud text-xs font-bold text-[var(--text)]">
                Kỳ hạn góp
              </div>
              <div className="flex flex-wrap gap-2">
                {TENOR_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMonths(m)}
                    className={`rounded-xl px-4 py-2 font-hud text-xs font-bold ${
                      months === m
                        ? "liquid-glass-pill-gold"
                        : "liquid-glass-pill text-[var(--muted)]"
                    }`}
                  >
                    {m} tháng
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-amber-400/40 bg-[var(--surface-2)]/85 p-5 space-y-4">
            <div className="flex items-center gap-2 font-hud text-sm font-bold text-[var(--amber)]">
              <Calculator className="h-4 w-4" />
              KẾT QUẢ ƯỚC TÍNH ({months} THÁNG)
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between border-b hairline-border pb-2">
                <span className="text-[var(--muted)]">Trả trước ({downPercent}%)</span>
                <span className="font-hud font-bold text-[var(--text)]">
                  {formatVnd(calc.downPayment)}
                </span>
              </div>
              <div className="flex justify-between border-b hairline-border pb-2">
                <span className="text-[var(--muted)]">Số tiền còn lại góp</span>
                <span className="font-hud font-bold text-[var(--cyan)]">
                  {formatVnd(calc.loanAmount)}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-1">
                <span className="text-[var(--muted)]">Góp tham khảo (0% gốc)</span>
                <span className="font-hud text-xl font-black text-[var(--amber)]">
                  ~{formatVnd(calc.monthlyZero)}/tháng
                </span>
              </div>
            </div>

            <ul className="space-y-1.5 text-[11px] text-[var(--muted)]">
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>Số liệu mang tính tham khảo cho gói 0% lãi suất; phí chuyển đổi (nếu có) phụ thuộc ngân hàng phát hành thẻ.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>Có thể kết hợp <Link href="/thu-cu-doi-moi" className="text-[var(--cyan)] underline">Thu cũ đổi mới</Link> làm khoản trả trước.</span>
              </li>
            </ul>

            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={`tel:${storePhone}`}
                className="hud-btn-gold hud-chamfer-sm flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 font-hud text-xs font-bold uppercase"
              >
                <Phone className="h-3.5 w-3.5" />
                Tư vấn hồ sơ: {storePhone}
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
