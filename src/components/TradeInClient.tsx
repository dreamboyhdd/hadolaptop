"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ImagePlus,
  Laptop,
  Loader2,
  Phone,
  Repeat,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { formatVnd } from "@/lib/format";
import { useStore } from "./StoreProvider";

interface TargetLaptopOption {
  id: string;
  title: string;
  slug: string;
  price: number;
}

interface TradeInClientProps {
  targetLaptops: TargetLaptopOption[];
  initialTargetId?: string;
  storePhone: string;
}

const CONDITIONS = [
  { value: "EXCELLENT", label: "Đẹp keng 98–99%, zin, pin tốt", mult: 1.08 },
  { value: "GOOD", label: "Khá đẹp 95%, trầy nhẹ, full chức năng", mult: 0.95 },
  { value: "FAIR", label: "Trầy cấn vừa hoặc chai pin", mult: 0.78 },
  { value: "POOR", label: "Lỗi nhẹ / vỡ vỏ / cần sửa", mult: 0.58 },
] as const;

export function TradeInClient({
  targetLaptops,
  initialTargetId = "",
  storePhone,
}: TradeInClientProps) {
  const { user } = useStore();

  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [deviceBrand, setDeviceBrand] = useState("Dell");
  const [deviceModel, setDeviceModel] = useState("");
  const [cpu, setCpu] = useState("");
  const [ram, setRam] = useState("16GB");
  const [ssd, setSsd] = useState("512GB");
  const [conditionGrade, setConditionGrade] = useState<
    "EXCELLENT" | "GOOD" | "FAIR" | "POOR"
  >("GOOD");
  const [targetLaptopId, setTargetLaptopId] = useState(initialTargetId);
  const [note, setNote] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<{
    id: string;
    estimatedMin: number;
    estimatedMax: number;
    targetTitle: string;
  } | null>(null);

  const liveEstimate = useMemo(() => {
    let base = 4_500_000;
    const c = cpu.toLowerCase();
    const b = deviceBrand.toLowerCase();
    if (/apple|macbook/i.test(b) || /m[1-4]/i.test(c)) {
      base = /m3|m4/i.test(c) ? 16_000_000 : /m2/i.test(c) ? 12_500_000 : 9_500_000;
    } else if (/i9|ultra\s*9|ryzen\s*9/i.test(c)) base = 14_000_000;
    else if (/i7|ultra\s*7|ryzen\s*7/i.test(c)) base = 8_500_000;
    else if (/i5|ultra\s*5|ryzen\s*5/i.test(c)) base = 6_000_000;
    else if (/i3|ryzen\s*3/i.test(c)) base = 3_800_000;

    if (/32gb/i.test(ram)) base += 1_500_000;
    else if (/16gb/i.test(ram)) base += 700_000;
    if (/1tb|2tb/i.test(ssd)) base += 800_000;
    else if (/512gb/i.test(ssd)) base += 400_000;

    const mult =
      CONDITIONS.find((x) => x.value === conditionGrade)?.mult || 0.95;
    const mid = Math.round((base * mult) / 100_000) * 100_000;
    return {
      min: Math.max(1_000_000, Math.round((mid * 0.88) / 100_000) * 100_000),
      max: Math.max(1_500_000, Math.round((mid * 1.12) / 100_000) * 100_000),
    };
  }, [deviceBrand, cpu, ram, ssd, conditionGrade]);

  const selectedTarget = targetLaptops.find((t) => t.id === targetLaptopId);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    const remaining = 15 - imageUrls.length;
    if (remaining <= 0) {
      toast.error("Tối đa 15 ảnh cho mỗi yêu cầu thu cũ.");
      return;
    }

    const batch = files.slice(0, remaining);
    if (files.length > remaining) {
      toast.info(`Chỉ tải thêm ${remaining} ảnh đầu tiên (giới hạn 15 ảnh).`);
    }

    setUploading(true);
    let successCount = 0;
    try {
      for (const file of batch) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/chat/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error || `Upload ảnh ${file.name} thất bại`);
          continue;
        }
        if (data.url) {
          successCount++;
          setImageUrls((prev) =>
            prev.includes(data.url) ? prev : [...prev, data.url]
          );
        }
      }
      if (successCount > 0) {
        toast.success(`Đã tải lên ${successCount} ảnh máy cũ.`);
      }
    } catch {
      toast.error("Lỗi tải ảnh.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/trade-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          deviceBrand,
          deviceModel,
          cpu,
          ram,
          ssd,
          conditionGrade,
          targetLaptopId,
          note,
          imageUrls,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gửi yêu cầu thất bại.");
        return;
      }
      setSubmittedRecord(data.request);
      toast.success("Đã gửi yêu cầu định giá thu cũ đổi mới tới Shop!");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--teal)]/45 bg-[var(--teal)]/12 px-3 py-1 font-hud text-xs font-bold text-[var(--teal)]">
          <Repeat className="h-3.5 w-3.5" />
          CHƯƠNG TRÌNH THU CŨ ĐỔI MỚI — TRỢ GIÁ LÊN ĐỜI
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
          Định Giá Laptop Cũ & Lên Đời Máy Mới
        </h1>
        <p className="text-xs sm:text-sm text-[var(--muted)] max-w-2xl">
          Nhập thông tin cấu hình máy cũ của bạn để nhận báo giá thu mua dự kiến
          tức thì và xem ngay số tiền cần bù nếu muốn đổi sang máy tại shop.
        </p>
      </div>

      {submittedRecord ? (
        <div className="hud-frame hud-chamfer p-6 sm:p-8 text-center space-y-4">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--teal)]" />
          <h2 className="font-hud text-xl font-bold text-[var(--amber)]">
            Đã tiếp nhận yêu cầu định giá!
          </h2>
          <p className="text-sm text-[var(--muted)] max-w-lg mx-auto">
            Giá thu dự kiến cho máy của bạn:{" "}
            <strong className="text-[var(--amber)]">
              {formatVnd(submittedRecord.estimatedMin)} –{" "}
              {formatVnd(submittedRecord.estimatedMax)}
            </strong>
            . Shop đã nhận thông báo và sẽ liên hệ qua SĐT/Zalo để chốt giá
            thu tốt nhất cho bạn!
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a
              href={`tel:${storePhone}`}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold"
            >
              <Phone className="h-4 w-4" /> Gọi ngay {storePhone}
            </a>
            <button
              type="button"
              onClick={() => setSubmittedRecord(null)}
              className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-xs font-semibold text-[var(--cyan)]"
            >
              Định giá thêm máy khác
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 hud-frame hud-chamfer p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-hud text-sm font-bold uppercase text-[var(--cyan)] border-b border-[var(--border)] pb-2.5">
              1. Thông tin laptop hiện tại của bạn
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Hãng máy *
                </label>
                <select
                  value={deviceBrand}
                  onChange={(e) => setDeviceBrand(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
                >
                  {["Dell", "HP", "Lenovo", "Asus", "Acer", "Apple / MacBook", "MSI", "Khác"].map(
                    (b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Tên / Dòng máy *
                </label>
                <input
                  type="text"
                  required
                  value={deviceModel}
                  onChange={(e) => setDeviceModel(e.target.value)}
                  placeholder="vd: Latitude 7410, MacBook Air M1..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  CPU
                </label>
                <input
                  type="text"
                  value={cpu}
                  onChange={(e) => setCpu(e.target.value)}
                  placeholder="vd: Core i7 1185G7"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  RAM
                </label>
                <input
                  type="text"
                  value={ram}
                  onChange={(e) => setRam(e.target.value)}
                  placeholder="8GB / 16GB"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Ổ cứng SSD
                </label>
                <input
                  type="text"
                  value={ssd}
                  onChange={(e) => setSsd(e.target.value)}
                  placeholder="256GB / 512GB"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                Tình trạng máy thực tế
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CONDITIONS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setConditionGrade(c.value)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      conditionGrade === c.value
                        ? "border-cyan-400 bg-cyan-500/15 text-[var(--text)] font-semibold"
                        : "border-[var(--border)] bg-[var(--surface-2)]/70 text-[var(--muted)]"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Chọn mẫu laptop tại shop muốn đổi lên (tùy chọn)
              </label>
              <select
                value={targetLaptopId}
                onChange={(e) => setTargetLaptopId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
              >
                <option value="">-- Chỉ bán lại / Chưa chọn máy lên đời --</option>
                {targetLaptops.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({formatVnd(t.price)})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20">
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4" />
                  )}
                  {uploading
                    ? "Đang tải ảnh lên..."
                    : `Thêm nhiều ảnh máy cũ (${imageUrls.length}/15)`}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleUpload}
                  />
                </label>
                <span className="text-[11px] text-[var(--muted)]">
                  Có thể chọn nhiều ảnh (mặt A, phím, màn hình, tem đáy...) cùng lúc
                </span>
              </div>
              {imageUrls.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {imageUrls.map((url, idx) => (
                    <div key={url} className="relative aspect-square">
                      <img
                        src={url}
                        alt={`Máy cũ ${idx + 1}`}
                        className="h-full w-full rounded-lg border border-[var(--border)] object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImageUrls((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Xóa ảnh"
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white shadow"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Họ tên của bạn *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Số điện thoại / Zalo *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="09xx xxx xxx"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Mô tả thêm (pin, sạc zin, hộp, lỗi nếu có)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ví dụ: Còn sạc zin theo máy, pin dùng ~4 tiếng..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--amber)] py-3 text-sm font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Gửi yêu cầu định giá ngay
            </button>
          </form>

          {/* Right Live Estimate Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="hud-frame hud-chamfer p-5 space-y-4 border border-cyan-400/40">
              <div className="flex items-center gap-2 font-hud text-xs font-bold uppercase text-[var(--cyan)]">
                <Sparkles className="h-4 w-4 text-[var(--amber)]" />
                Ước Lượng Giá Thu Tham Khảo
              </div>

              <div className="rounded-xl border border-[var(--amber)]/40 bg-[var(--amber)]/10 p-4 text-center space-y-1">
                <p className="text-[11px] font-hud uppercase text-[var(--muted)]">
                  Khoảng giá thu dự kiến
                </p>
                <p className="font-hud text-2xl font-extrabold text-[var(--amber)]">
                  {formatVnd(liveEstimate.min)} – {formatVnd(liveEstimate.max)}
                </p>
              </div>

              {selectedTarget && (
                <div className="rounded-xl border border-[var(--teal)]/40 bg-[var(--teal)]/10 p-4 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[var(--teal)]">
                    <Laptop className="h-4 w-4" />
                    Ước tính khi đổi lên {selectedTarget.title}
                  </div>
                  <div className="flex justify-between text-[var(--muted)]">
                    <span>Giá máy muốn lên đời:</span>
                    <span className="font-bold text-[var(--text)]">
                      {formatVnd(selectedTarget.price)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border)] pt-2">
                    <span className="font-bold text-[var(--text)]">
                      Số tiền dự kiến bù thêm:
                    </span>
                    <span className="font-hud text-sm font-extrabold text-[var(--amber)]">
                      {formatVnd(
                        Math.max(0, selectedTarget.price - liveEstimate.max)
                      )}{" "}
                      –{" "}
                      {formatVnd(
                        Math.max(0, selectedTarget.price - liveEstimate.min)
                      )}
                    </span>
                  </div>
                </div>
              )}

              <ul className="space-y-2 text-xs text-[var(--muted)] leading-relaxed">
                <li>• Kiểm tra trực tiếp trong 15 phút, thanh toán hoặc trừ thẳng vào giá máy mới.</li>
                <li>• Trợ giá thêm khi thu cũ lên đời các mẫu Laptop sẵn kho.</li>
                <li>• Hỗ trợ chép toàn bộ dữ liệu sang máy mới miễn phí.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
