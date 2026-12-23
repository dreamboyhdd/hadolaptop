"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Phone, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { formatDateTimeVi } from "@/lib/format";

interface WarrantyRecord {
  id: string;
  orderCode: string;
  customerMasked: string;
  title: string;
  slug: string;
  serialNumber: string;
  upgradeSummary: string;
  warrantyMonths: number;
  purchasedAt: string;
  warrantyExpiresAt: string;
  isActiveWarranty: boolean;
  remainingDays: number;
  warrantyNotes: string;
}

export function WarrantyLookupClient({
  storeName,
  storePhone,
}: {
  storeName: string;
  storePhone: string;
}) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [records, setRecords] = useState<WarrantyRecord[] | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/warranty/lookup?q=${encodeURIComponent(query.trim())}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không thể tra cứu lúc này.");
        setRecords(null);
      } else {
        setRecords(data.records || []);
      }
    } catch {
      setError("Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-3 sm:px-6 py-6 sm:py-10 space-y-6">
      <section className="hud-frame hud-chamfer p-5 sm:p-7 space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/12 px-3 py-0.5 font-hud text-[11px] font-bold uppercase tracking-wider text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          BẢO HÀNH ĐIỆN TỬ • {storeName.toUpperCase()}
        </span>
        <h1 className="text-xl sm:text-3xl font-extrabold hud-gradient-text">
          Tra Cứu Bảo Hành Điện Tử Theo Serial / SĐT
        </h1>
        <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
          Nhập số <strong>Serial / Service Tag</strong> trên đáy máy, <strong>Số điện thoại mua hàng</strong> hoặc <strong>Mã đơn hàng</strong> để kiểm tra thời hạn bảo hành còn lại và lịch sử tiếp nhận kỹ thuật.
        </p>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--cyan)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ví dụ: 5CG1234567 hoặc 0901234567 hoặc HD-..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] pl-10 pr-4 py-2.5 text-sm text-[var(--text)] outline-none focus:border-[var(--cyan)]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="hud-btn-gold hud-chamfer-sm px-6 py-2.5 font-hud text-xs font-extrabold uppercase disabled:opacity-60"
          >
            {loading ? "Đang tra cứu..." : "Tra cứu ngay"}
          </button>
        </form>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}
      </section>

      {records !== null && (
        <section className="space-y-3">
          {records.length === 0 ? (
            <div className="hud-frame rounded-2xl p-6 text-center space-y-2.5">
              <p className="text-sm font-bold text-[var(--text)]">
                Chưa tìm thấy thông tin bảo hành khớp với &quot;{query}&quot;.
              </p>
              <p className="text-xs text-[var(--muted)]">
                Nếu bạn mua máy trực tiếp trước khi hệ thống số hóa hoặc cần hỗ trợ gấp, vui lòng gọi hotline{" "}
                <a href={`tel:${storePhone}`} className="font-bold text-[var(--amber)] underline">
                  {storePhone}
                </a>
                .
              </p>
            </div>
          ) : (
            records.map((rec) => (
              <div
                key={rec.id}
                className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <div>
                    <Link
                      href={`/laptop/${rec.slug}`}
                      className="font-hud text-sm sm:text-base font-bold text-[var(--text)] hover:text-[var(--cyan)]"
                    >
                      {rec.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
                      <span>Mã đơn: <strong className="text-[var(--text)]">{rec.orderCode}</strong></span>
                      <span>Khách: <strong className="text-[var(--text)]">{rec.customerMasked}</strong></span>
                      <span>Serial: <strong className="text-[var(--cyan)]">{rec.serialNumber}</strong></span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-hud text-xs font-bold ${
                      rec.isActiveWarranty
                        ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-300"
                        : "border-rose-400/45 bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {rec.isActiveWarranty ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Còn bảo hành ({rec.remainingDays} ngày)
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Đã hết hạn bảo hành
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-lg bg-[var(--surface-2)]/70 p-2.5">
                    <div className="text-[var(--muted)]">Ngày mua</div>
                    <div className="font-semibold text-[var(--text)] mt-0.5">
                      {formatDateTimeVi(rec.purchasedAt)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-2)]/70 p-2.5">
                    <div className="text-[var(--muted)]">Gói bảo hành</div>
                    <div className="font-semibold text-[var(--amber)] mt-0.5">
                      {rec.warrantyMonths} tháng phần cứng
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-2)]/70 p-2.5">
                    <div className="text-[var(--muted)]">Hết hạn bảo hành</div>
                    <div className="font-semibold text-[var(--text)] mt-0.5">
                      {formatDateTimeVi(rec.warrantyExpiresAt)}
                    </div>
                  </div>
                </div>

                {rec.upgradeSummary && (
                  <div className="text-xs text-[var(--muted)]">
                    Nâng cấp kèm máy: <strong className="text-[var(--text)]">{rec.upgradeSummary}</strong>
                  </div>
                )}
                {rec.warrantyNotes && (
                  <div className="rounded-lg border border-cyan-400/30 bg-cyan-500/8 p-2.5 text-xs text-[var(--text)]">
                    <strong className="text-[var(--cyan)]">Ghi chú kỹ thuật / bảo dưỡng:</strong>{" "}
                    {rec.warrantyNotes}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href="/chinh-sach-bao-hanh"
                    className="text-xs font-semibold text-[var(--cyan)] hover:underline"
                  >
                    Xem chính sách bảo hành →
                  </Link>
                  <a
                    href={`tel:${storePhone}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--amber)] hover:underline ml-auto"
                  >
                    <Phone className="h-3 w-3" /> Hỗ trợ kỹ thuật: {storePhone}
                  </a>
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
