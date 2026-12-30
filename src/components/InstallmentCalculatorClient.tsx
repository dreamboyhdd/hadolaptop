"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, CheckCircle2, CreditCard, Phone } from "lucide-react";
import { formatVnd } from "@/lib/format";
import {
  DEFAULT_INSTALLMENT_CONFIG,
  type InstallmentConfig,
} from "@/lib/site-tools-config";

export interface InstallmentLaptopOption {
  id: string;
  title: string;
  slug: string;
  price: number;
}

export function InstallmentCalculatorClient({
  laptops,
  initialPrice,
  storePhone,
  config = DEFAULT_INSTALLMENT_CONFIG,
}: {
  laptops: InstallmentLaptopOption[];
  initialPrice: number;
  storePhone: string;
  config?: InstallmentConfig;
}) {
  const tenors =
    config.tenors.length > 0 ? config.tenors : DEFAULT_INSTALLMENT_CONFIG.tenors;
  const downOptions =
    config.downPercentOptions.length > 0
      ? config.downPercentOptions
      : DEFAULT_INSTALLMENT_CONFIG.downPercentOptions;
  const minPrice = Math.max(1_000_000, config.minPrice || 5_000_000);
  const maxPrice = Math.max(minPrice + 5_000_000, config.maxPrice || 45_000_000);

  const [price, setPrice] = useState(initialPrice || 15_000_000);
  const [downPercent, setDownPercent] = useState(
    downOptions.includes(config.defaultDownPercent)
      ? config.defaultDownPercent
      : downOptions[0] ?? 20
  );
  const [months, setMonths] = useState(
    tenors[1]?.months ?? tenors[0]?.months ?? 6
  );

  const activeTenor = useMemo(
    () => tenors.find((t) => t.months === months) || tenors[0],
    [tenors, months]
  );

  const sliderMin = Math.min(minPrice, price);
  const sliderMax = Math.max(maxPrice, price);

  const calc = useMemo(() => {
    const downPayment = Math.round((price * downPercent) / 100);
    const loanAmount = Math.max(0, price - downPayment);
    const feePercent = activeTenor?.feePercent ?? 0;
    const monthlyRatePercent = activeTenor?.monthlyRatePercent ?? 0;
    const conversionFee = Math.round((loanAmount * feePercent) / 100);
    const totalInterest = Math.round(
      loanAmount * (monthlyRatePercent / 100) * months
    );
    const totalPayable = loanAmount + conversionFee + totalInterest;
    const monthlyPayment = months > 0 ? Math.round(totalPayable / months) : 0;
    return {
      downPayment,
      loanAmount,
      feePercent,
      monthlyRatePercent,
      conversionFee,
      totalInterest,
      monthlyPayment,
    };
  }, [price, downPercent, months, activeTenor]);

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
            {config.subtitle}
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
                min={sliderMin}
                max={sliderMax}
                step={500_000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full accent-amber-400"
              />
              <div className="flex justify-between text-[10.5px] text-[var(--muted)]">
                <span>{formatVnd(sliderMin)}</span>
                <span>{formatVnd(sliderMax)}</span>
              </div>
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
                {downOptions.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDownPercent(pct)}
                    className={`rounded-full px-3 py-1 font-hud text-xs font-bold cursor-pointer ${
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
                {tenors.map((t) => (
                  <button
                    key={t.months}
                    type="button"
                    onClick={() => setMonths(t.months)}
                    className={`rounded-xl px-4 py-2 font-hud text-xs font-bold cursor-pointer ${
                      months === t.months
                        ? "liquid-glass-pill-gold"
                        : "liquid-glass-pill text-[var(--muted)]"
                    }`}
                  >
                    {t.months} tháng
                    {t.feePercent > 0 || t.monthlyRatePercent > 0 ? (
                      <span className="ml-1 text-[10px] opacity-80">
                        (
                        {[
                          t.feePercent > 0 ? `phí ${t.feePercent}%` : null,
                          t.monthlyRatePercent > 0
                            ? `${t.monthlyRatePercent}%/th`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                        )
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            {config.partnersText && (
              <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/8 px-3.5 py-2.5 text-xs text-[var(--muted)]">
                {config.partnersText}
              </div>
            )}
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
              {calc.conversionFee > 0 && (
                <div className="flex justify-between border-b hairline-border pb-2">
                  <span className="text-[var(--muted)]">
                    Phí chuyển đổi ({calc.feePercent}%)
                  </span>
                  <span className="font-hud font-semibold text-[var(--text)]">
                    {formatVnd(calc.conversionFee)}
                  </span>
                </div>
              )}
              {calc.totalInterest > 0 && (
                <div className="flex justify-between border-b hairline-border pb-2">
                  <span className="text-[var(--muted)]">
                    Lãi dự kiến ({calc.monthlyRatePercent}%/tháng)
                  </span>
                  <span className="font-hud font-semibold text-[var(--text)]">
                    {formatVnd(calc.totalInterest)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-1">
                <span className="text-[var(--muted)]">
                  {calc.conversionFee === 0 && calc.totalInterest === 0
                    ? "Góp tham khảo (0% gốc)"
                    : "Ước tính góp mỗi tháng"}
                </span>
                <span className="font-hud text-xl font-black text-[var(--amber)]">
                  ~{formatVnd(calc.monthlyPayment)}/tháng
                </span>
              </div>
            </div>

            <ul className="space-y-1.5 text-[11px] text-[var(--muted)]">
              {config.notes.map((note, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{note}</span>
                </li>
              ))}
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Xem thêm{" "}
                  <Link href="/thu-cu-doi-moi" className="text-[var(--cyan)] underline">
                    Thu cũ đổi mới
                  </Link>{" "}
                  để trừ thẳng vào khoản trả trước.
                </span>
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
