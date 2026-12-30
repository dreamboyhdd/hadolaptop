"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Select } from "antd";
import {
  BatteryCharging,
  Box,
  CheckCircle2,
  Cpu,
  ExternalLink,
  ImagePlus,
  Laptop,
  Loader2,
  Monitor,
  Phone,
  PlugZap,
  Repeat,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { formatVnd } from "@/lib/format";
import {
  CHARGER_TYPE_LABELS,
  TRADE_IN_CONDITIONS,
  estimateTradeInRange,
  type TradeInChargerType,
  type TradeInConditionGrade,
} from "@/lib/trade-in-estimate";
import type { TradeInPricingConfig } from "@/lib/site-tools-config";
import { useStore } from "./StoreProvider";
import { TurnstileWidget, useTurnstileEnabled } from "./TurnstileWidget";

export interface TargetLaptopOption {
  id: string;
  title: string;
  slug: string;
  brand?: string;
  cpu?: string;
  ram?: string;
  ssd?: string;
  gpu?: string;
  price: number;
  coverImageUrl?: string | null;
}

interface TradeInClientProps {
  targetLaptops: TargetLaptopOption[];
  initialTargetId?: string;
  storePhone: string;
  pricingConfig?: TradeInPricingConfig;
}

const SCREEN_SIZE_OPTIONS = [
  "",
  '13.3"',
  '14"',
  '14.5"',
  '15.6"',
  '16"',
  '17.3"',
  "Khác",
];

const SCREEN_RESOLUTION_OPTIONS = [
  "",
  "FHD (1920×1080)",
  "FHD+ (1920×1200)",
  "2K / QHD (2560×1440)",
  "2.5K / WQXGA (2560×1600)",
  "2.8K / 3K OLED",
  "4K UHD",
  "Retina (MacBook)",
  "HD (1366×768)",
];

const SCREEN_REFRESH_OPTIONS = [
  "",
  "60Hz",
  "90Hz",
  "120Hz",
  "144Hz",
  "165Hz",
  "240Hz+",
];

const BATTERY_PRESETS = [
  "Pin tốt >85% (dùng 4–6 tiếng)",
  "Pin khá 70–85% (dùng 2–3 tiếng)",
  "Chai pin nhiều (<1.5 tiếng / cần cắm sạc)",
];

export function TradeInClient({
  targetLaptops,
  initialTargetId = "",
  storePhone,
  pricingConfig,
}: TradeInClientProps) {
  const { user } = useStore();

  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");

  // 1. Cấu hình phần cứng lõi + Card màn hình
  const [deviceBrand, setDeviceBrand] = useState("Dell");
  const [deviceModel, setDeviceModel] = useState("");
  const [cpu, setCpu] = useState("");
  const [ram, setRam] = useState("16GB");
  const [ssd, setSsd] = useState("512GB");
  const [gpu, setGpu] = useState("");

  // 2. Cụm Màn hình (Kích thước, Độ phân giải, Tần số quét, Mô tả)
  const [screenSize, setScreenSize] = useState('15.6"');
  const [screenResolution, setScreenResolution] = useState("FHD (1920×1080)");
  const [screenRefreshRate, setScreenRefreshRate] = useState("60Hz");
  const [screenNote, setScreenNote] = useState("");

  // 3. Pin & Cụm Sạc (Sạc chính hãng / Sạc lô / Mô tả) + Checkbox Máy Fullbox
  const [batteryInfo, setBatteryInfo] = useState("Pin tốt >85% (dùng 4–6 tiếng)");
  const [chargerType, setChargerType] = useState<TradeInChargerType>("ORIGINAL");
  const [chargerNote, setChargerNote] = useState("");
  const [isFullbox, setIsFullbox] = useState(false);

  // 4. Ngoại hình tổng thể & Máy sẵn kho muốn đổi lên
  const [conditionGrade, setConditionGrade] =
    useState<TradeInConditionGrade>("GOOD");
  const [targetLaptopId, setTargetLaptopId] = useState(initialTargetId);
  const [note, setNote] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const turnstileEnabled = useTurnstileEnabled();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [submittedRecord, setSubmittedRecord] = useState<{
    id: string;
    estimatedMin: number;
    estimatedMax: number;
    targetTitle: string;
  } | null>(null);

  const hasEnoughInfo = Boolean(
    deviceBrand.trim() &&
      deviceModel.trim() &&
      cpu.trim() &&
      ram.trim() &&
      ssd.trim()
  );

  const missingFields = [
    !deviceModel.trim() ? "Tên máy" : null,
    !cpu.trim() ? "CPU" : null,
    !ram.trim() ? "RAM" : null,
    !ssd.trim() ? "SSD" : null,
  ].filter(Boolean);

  const liveEstimate = useMemo(
    () =>
      estimateTradeInRange(
        {
          deviceBrand,
          deviceModel,
          cpu,
          ram,
          ssd,
          gpu,
          batteryInfo,
          chargerType,
          chargerNote,
          screenSize,
          screenResolution,
          screenRefreshRate,
          screenNote,
          isFullbox,
          conditionGrade,
        },
        pricingConfig
      ),
    [
      deviceBrand,
      cpu,
      ram,
      ssd,
      gpu,
      batteryInfo,
      chargerType,
      chargerNote,
      screenSize,
      screenResolution,
      screenRefreshRate,
      screenNote,
      isFullbox,
      conditionGrade,
      deviceModel,
      pricingConfig,
    ]
  );

  const selectedTarget = useMemo(
    () => targetLaptops.find((t) => t.id === targetLaptopId),
    [targetLaptops, targetLaptopId]
  );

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
    if (turnstileEnabled && !turnstileToken) {
      toast.error("Vui lòng hoàn tất xác minh bảo mật trước khi gửi.");
      return;
    }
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
          gpu,
          batteryInfo,
          chargerType,
          chargerNote,
          screenSize,
          screenResolution,
          screenRefreshRate,
          screenNote,
          isFullbox,
          conditionGrade,
          targetLaptopId,
          note,
          imageUrls,
          turnstileToken,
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
      setTurnstileReset((v) => v + 1);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400 transition-colors";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/12 px-3 py-1 font-hud text-xs font-bold text-[var(--teal)]">
          <Repeat className="h-3.5 w-3.5" />
          CHƯƠNG TRÌNH THU CŨ ĐỔI MỚI — TRỢ GIÁ LÊN ĐỜI
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
          Định Giá Laptop Cũ &amp; Lên Đời Máy Mới
        </h1>
        <p className="text-xs sm:text-sm text-[var(--muted)] max-w-3xl">
          Điền đầy đủ thông số máy cũ (CPU, Card màn hình, Cụm màn hình, Pin, Cụm sạc, Fullbox...) để nhận báo giá thu mua dự kiến sát thực tế nhất và tính ngay mức bù khi lên đời máy sẵn hàng tại shop.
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
            {submittedRecord.targetTitle && (
              <>
                {" "}
                (đổi lên <strong>{submittedRecord.targetTitle}</strong>)
              </>
            )}
            . Shop đã nhận đầy đủ thông số máy và sẽ liên hệ qua SĐT/Zalo để chốt giá thu tốt nhất cho bạn!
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
          {/* Left Detailed Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 hud-frame hud-chamfer p-5 sm:p-6 space-y-5"
          >
            {/* KHỐI 1: CẤU HÌNH PHẦN CỨNG & CARD MÀN HÌNH */}
            <div className="space-y-3.5">
              <h2 className="flex items-center gap-2 font-hud text-xs sm:text-sm font-bold uppercase text-[var(--cyan)] border-b hairline-border pb-2">
                <Cpu className="h-4 w-4 text-[var(--amber)]" />
                1. Thông tin máy &amp; Cấu hình phần cứng
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-4">
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Hãng máy *
                  </label>
                  <select
                    value={deviceBrand}
                    onChange={(e) => setDeviceBrand(e.target.value)}
                    className={inputClass}
                  >
                    {[
                      "Dell",
                      "HP",
                      "Lenovo",
                      "Asus",
                      "Acer",
                      "Apple / MacBook",
                      "MSI",
                      "LG",
                      "Gigabyte",
                      "Surface",
                      "Khác",
                    ].map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-8">
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Tên / Dòng máy *
                  </label>
                  <input
                    type="text"
                    required
                    value={deviceModel}
                    onChange={(e) => setDeviceModel(e.target.value)}
                    placeholder="vd: Dell Latitude 7420, Asus TUF F15, MacBook Air M2..."
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Vi xử lý (CPU)
                  </label>
                  <input
                    type="text"
                    value={cpu}
                    onChange={(e) => setCpu(e.target.value)}
                    placeholder="vd: Core i5-12500H / Ryzen 7 6800H"
                    className={inputClass}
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
                    placeholder="vd: 8GB / 16GB / 32GB DDR5"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Ổ cứng SSD / HDD
                  </label>
                  <input
                    type="text"
                    value={ssd}
                    onChange={(e) => setSsd(e.target.value)}
                    placeholder="vd: 256GB / 512GB / 1TB NVMe"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Card màn hình (GPU Onboard / Card rời)
                </label>
                <input
                  type="text"
                  value={gpu}
                  onChange={(e) => setGpu(e.target.value)}
                  placeholder="vd: RTX 3050 4GB, RTX 4060 8GB, GTX 1650, Intel Iris Xe, Radeon..."
                  className={inputClass}
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[
                    "Onboard (Iris Xe / Radeon)",
                    "GTX 1650",
                    "RTX 2050",
                    "RTX 3050 / 3050Ti",
                    "RTX 3060",
                    "RTX 4050",
                    "RTX 4060",
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setGpu(preset)}
                      className={`rounded-lg border px-2 py-0.5 text-[10.5px] transition-colors ${
                        gpu === preset
                          ? "border-cyan-400/60 bg-cyan-500/18 text-[var(--cyan)] font-semibold"
                          : "border-[var(--border)] bg-[var(--surface-2)]/60 text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* KHỐI 2: CỤM MÀN HÌNH */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/35 p-3.5 sm:p-4 space-y-3">
              <div className="flex items-center gap-2 font-hud text-xs font-bold uppercase text-[var(--cyan)]">
                <Monitor className="h-4 w-4 text-[var(--cyan)]" />
                2. Cụm Màn hình (Kích thước • Độ phân giải • Tần số quét • Mô tả)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block font-hud text-[11px] text-[var(--muted)]">
                    Kích thước màn hình
                  </label>
                  <select
                    value={screenSize}
                    onChange={(e) => setScreenSize(e.target.value)}
                    className={inputClass}
                  >
                    {SCREEN_SIZE_OPTIONS.map((opt) => (
                      <option key={opt || "empty"} value={opt}>
                        {opt || "-- Chọn kích thước --"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-hud text-[11px] text-[var(--muted)]">
                    Độ phân giải
                  </label>
                  <select
                    value={screenResolution}
                    onChange={(e) => setScreenResolution(e.target.value)}
                    className={inputClass}
                  >
                    {SCREEN_RESOLUTION_OPTIONS.map((opt) => (
                      <option key={opt || "empty"} value={opt}>
                        {opt || "-- Chọn độ phân giải --"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-hud text-[11px] text-[var(--muted)]">
                    Tần số quét
                  </label>
                  <select
                    value={screenRefreshRate}
                    onChange={(e) => setScreenRefreshRate(e.target.value)}
                    className={inputClass}
                  >
                    {SCREEN_REFRESH_OPTIONS.map((opt) => (
                      <option key={opt || "empty"} value={opt}>
                        {opt || "-- Chọn Hz --"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-hud text-[11px] text-[var(--muted)]">
                  Mô tả chi tiết màn hình
                </label>
                <input
                  type="text"
                  value={screenNote}
                  onChange={(e) => setScreenNote(e.target.value)}
                  placeholder="vd: Màn IPS sáng đẹp không điểm chết, 100% sRGB / cảm ứng / hoặc có đốm sáng nhẹ..."
                  className={inputClass}
                />
              </div>
            </div>

            {/* KHỐI 3: PIN + CỤM SẠC + CHECKBOX FULLBOX */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/35 p-3.5 sm:p-4 space-y-3.5">
              <div className="flex items-center gap-2 font-hud text-xs font-bold uppercase text-[var(--cyan)]">
                <BatteryCharging className="h-4 w-4 text-emerald-400" />
                3. Pin, Cụm Sạc &amp; Hộp Phụ Kiện (Fullbox)
              </div>

              {/* Pin */}
              <div>
                <label className="mb-1 block font-hud text-[11px] text-[var(--muted)]">
                  Tình trạng Pin (% sức khỏe pin / thời lượng dùng thực tế)
                </label>
                <input
                  type="text"
                  value={batteryInfo}
                  onChange={(e) => setBatteryInfo(e.target.value)}
                  placeholder="vd: Pin còn 88% dùng khoảng 4 tiếng, hoặc Cycle count 120 lần..."
                  className={inputClass}
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {BATTERY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBatteryInfo(preset)}
                      className={`rounded-lg border px-2.5 py-1 text-[10.5px] transition-colors ${
                        batteryInfo === preset
                          ? "border-emerald-400/55 bg-emerald-500/15 text-emerald-300 font-semibold"
                          : "border-[var(--border)] bg-[var(--surface-2)]/60 text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cụm Sạc: Sạc chính hãng / Sạc lô / Không sạc + Mô tả */}
              <div className="border-t hairline-border pt-3 space-y-2.5">
                <label className="flex items-center gap-1.5 font-hud text-[11px] font-semibold text-[var(--text)]">
                  <PlugZap className="h-3.5 w-3.5 text-[var(--amber)]" />
                  Cụm Sạc đi kèm máy
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      {
                        value: "ORIGINAL" as const,
                        title: "Sạc chính hãng",
                        sub: "Zin theo máy (Giữ nguyên giá)",
                      },
                      {
                        value: "REPLACEMENT" as const,
                        title: "Sạc lô",
                        sub: "Sạc thay thế (Trừ chi phí)",
                      },
                      {
                        value: "NONE" as const,
                        title: "Không kèm sạc",
                        sub: "Chỉ có thân máy (Trừ tiền sạc)",
                      },
                    ]
                  ).map((opt) => {
                    const active = chargerType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setChargerType(opt.value)}
                        className={`rounded-xl px-3 py-2 text-left transition-all ${
                          active
                            ? "liquid-glass-pill-gold font-semibold"
                            : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        <div className="text-xs font-bold">{opt.title}</div>
                        <div className="text-[10.5px] opacity-80">{opt.sub}</div>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="mb-1 block font-hud text-[11px] text-[var(--muted)]">
                    Mô tả sạc (công suất, chuẩn đầu sạc, tình trạng dây...)
                  </label>
                  <input
                    type="text"
                    value={chargerNote}
                    onChange={(e) => setChargerNote(e.target.value)}
                    placeholder="vd: Sạc zin Type-C 65W / Sạc 230W theo máy dây còn mới, không đứt gãy..."
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Checkbox: Máy Fullbox */}
              <div className="border-t hairline-border pt-3">
                <label className="flex cursor-pointer items-start sm:items-center gap-3 rounded-xl border border-amber-400/35 bg-amber-500/[0.08] px-3.5 py-2.5 hover:border-amber-400/60 transition-colors">
                  <input
                    type="checkbox"
                    checked={isFullbox}
                    onChange={(e) => setIsFullbox(e.target.checked)}
                    className="mt-0.5 sm:mt-0 h-4 w-4 rounded accent-amber-400 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 font-hud text-xs font-bold text-[var(--text)]">
                      <Box className="h-3.5 w-3.5 text-[var(--amber)]" />
                      Máy Fullbox (Còn hộp &amp; phụ kiện gốc theo máy)
                      <span className="rounded-full border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 text-[10px] text-[var(--amber)]">
                        +Ưu tiên cộng thêm giá thu
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--muted)] mt-0.5">
                      Tick chọn nếu bạn còn giữ hộp giấy gốc trùng Serial / sách hướng dẫn theo máy.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* KHỐI 4: NGOẠI HÌNH TỔNG THỂ */}
            <div>
              <label className="mb-1.5 block font-hud text-xs font-bold uppercase text-[var(--cyan)]">
                4. Tình trạng ngoại hình tổng thể
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TRADE_IN_CONDITIONS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setConditionGrade(c.value)}
                    className={`rounded-xl px-3 py-2.5 text-left text-xs ${
                      conditionGrade === c.value
                        ? "liquid-glass-pill-gold font-semibold"
                        : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* KHỐI 5: CHỌN MẪU LAPTOP TẠI SHOP MUỐN ĐỔI LÊN (CHỈ HIỆN MÁY CÒN HÀNG) */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block font-hud text-xs font-bold uppercase text-[var(--cyan)]">
                  5. Chọn mẫu laptop tại shop muốn đổi lên (Chỉ hiện máy còn hàng)
                </label>
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/12 px-2 py-0.5 font-hud text-[10px] font-bold text-emerald-300">
                  {targetLaptops.length} máy sẵn kho
                </span>
              </div>
              <Select
                showSearch
                allowClear
                listHeight={360}
                value={targetLaptopId || undefined}
                onChange={(val) => setTargetLaptopId(val || "")}
                optionFilterProp="searchLabel"
                placeholder="-- Chỉ bán lại máy cũ / Gõ tìm mẫu máy sẵn hàng muốn đổi lên --"
                className="!w-full"
                options={targetLaptops.map((t) => {
                  const specShort = [t.cpu, t.ram, t.ssd, t.gpu]
                    .filter(Boolean)
                    .map((s) => (s || "").split("(")[0].trim())
                    .filter(Boolean)
                    .join(" • ");
                  return {
                    value: t.id,
                    searchLabel: `${t.title} ${t.brand || ""} ${specShort} ${t.price}`,
                    label: `${t.title} — ${formatVnd(t.price)}`,
                    laptop: t,
                    specShort,
                  };
                })}
                labelRender={(item) => {
                  const t = targetLaptops.find((x) => x.id === item.value);
                  if (!t) return item.label;
                  return (
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        {t.coverImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={t.coverImageUrl}
                            alt={t.title}
                            className="h-5 w-7 shrink-0 rounded object-cover border border-[var(--border)]"
                          />
                        ) : (
                          <Laptop className="h-4 w-4 shrink-0 text-[var(--cyan)]" />
                        )}
                        <span className="truncate text-xs font-semibold text-[var(--text)]">
                          {t.title}
                        </span>
                      </div>
                      <span className="shrink-0 font-hud text-xs font-extrabold text-[var(--amber)] whitespace-nowrap">
                        {formatVnd(t.price)}
                      </span>
                    </div>
                  );
                }}
                optionRender={(option) => {
                  const data = option.data as {
                    laptop: TargetLaptopOption;
                    specShort: string;
                  };
                  const t = data.laptop;
                  return (
                    <div className="flex items-center justify-between gap-3 py-1">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="h-10 w-14 shrink-0 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center">
                          {t.coverImageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={t.coverImageUrl}
                              alt={t.title}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Laptop className="h-5 w-5 text-[var(--muted)]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-[var(--text)]">
                            {t.title}
                          </div>
                          {data.specShort && (
                            <div className="truncate text-[11px] text-[var(--muted)]">
                              {data.specShort}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-hud text-xs font-extrabold text-[var(--amber)] whitespace-nowrap">
                          {formatVnd(t.price)}
                        </div>
                        <div className="text-[10px] font-semibold text-[var(--teal)]">
                          Sẵn hàng
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
            </div>

            {/* KHỐI 6: ẢNH MÁY CŨ */}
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
                  Chụp mặt nắp, bàn phím, màn hình, củ sạc, hộp (nếu có) để báo giá chuẩn nhất
                </span>
              </div>
              {imageUrls.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {imageUrls.map((url, idx) => (
                    <div key={url} className="relative aspect-square">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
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

            {/* KHỐI 7: LIÊN HỆ & GHI CHÚ */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t hairline-border">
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
                  className={inputClass}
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
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Ghi chú thêm (lịch sử nâng cấp, bảo hành hãng còn lại, lỗi vặt nếu có...)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ví dụ: Máy mua chính hãng còn BH 3 tháng, đã nâng thêm 1 thanh RAM 8GB..."
                className={inputClass}
              />
            </div>

            <TurnstileWidget
              action="trade_in"
              onTokenChange={setTurnstileToken}
              resetSignal={turnstileReset}
            />

            <button
              type="submit"
              disabled={submitting || (turnstileEnabled && !turnstileToken)}
              className="hud-btn-gold hud-chamfer-sm flex w-full items-center justify-center gap-2 py-3 text-sm font-extrabold disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Gửi yêu cầu định giá ngay
            </button>
          </form>

          {/* Right Live Estimate & Spec Telemetry Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="hud-frame hud-chamfer p-5 space-y-4">
              <div className="flex items-center gap-2 font-hud text-xs font-bold uppercase text-[var(--cyan)]">
                <Sparkles className="h-4 w-4 text-[var(--amber)]" />
                Ước Lượng Giá Thu Tham Khảo Trực Tiếp
              </div>

              <div className="cyber-hologram-card rounded-2xl p-4 text-center space-y-1">
                <p className="text-[11px] font-hud uppercase text-[var(--muted)]">
                  Khoảng giá thu dự kiến
                </p>
                {hasEnoughInfo ? (
                  <p className="font-hud text-2xl font-extrabold text-[var(--amber)]">
                    {formatVnd(liveEstimate.min)} – {formatVnd(liveEstimate.max)}
                  </p>
                ) : (
                  <div className="space-y-1 py-1">
                    <p className="font-hud text-base font-bold text-[var(--muted)]">
                      Chưa đủ thông tin để ước tính giá
                    </p>
                    <p className="text-[11px] text-[var(--cyan)]">
                      Vui lòng nhập đầy đủ: {missingFields.join(", ")}
                    </p>
                  </div>
                )}
              </div>

              {/* Tóm tắt nhanh cấu hình đang tính giá */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 border-b hairline-border pb-1.5">
                  <span className="font-hud text-[11px] font-bold uppercase text-[var(--cyan)]">
                    Hồ sơ máy đang định giá
                  </span>
                  {isFullbox && (
                    <span className="rounded-full border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-hud text-[10px] font-bold text-[var(--amber)]">
                      FULLBOX
                    </span>
                  )}
                </div>
                <div className="space-y-1 text-[11.5px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--muted)]">Dòng máy:</span>
                    <span className="font-semibold text-[var(--text)] text-right truncate">
                      {deviceBrand} {deviceModel || "(Chưa nhập tên máy)"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--muted)]">CPU / RAM / SSD:</span>
                    <span className="font-semibold text-[var(--text)] text-right truncate">
                      {[cpu || "CPU —", ram, ssd].filter(Boolean).join(" • ")}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--muted)]">Card màn hình:</span>
                    <span className="font-semibold text-[var(--text)] text-right truncate">
                      {gpu || "Onboard / Chưa nhập"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--muted)]">Màn hình:</span>
                    <span className="font-semibold text-[var(--text)] text-right truncate">
                      {[screenSize, screenResolution, screenRefreshRate]
                        .filter(Boolean)
                        .join(" • ") || "Tiêu chuẩn"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--muted)]">Pin &amp; Sạc:</span>
                    <span className="font-semibold text-[var(--text)] text-right truncate">
                      {CHARGER_TYPE_LABELS[chargerType]?.split("(")[0].trim()}
                      {batteryInfo ? ` • ${batteryInfo.split("(")[0].trim()}` : ""}
                    </span>
                  </div>
                </div>
              </div>

              {selectedTarget && (
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0 font-bold text-[var(--teal)]">
                      {selectedTarget.coverImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedTarget.coverImageUrl}
                          alt={selectedTarget.title}
                          className="h-10 w-14 shrink-0 rounded-md object-cover border border-[var(--border)]"
                        />
                      ) : (
                        <Laptop className="h-4 w-4 shrink-0" />
                      )}
                      <span className="line-clamp-2">Đổi lên: {selectedTarget.title}</span>
                    </div>
                    <Link
                      href={`/laptop/${selectedTarget.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 shrink-0 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 font-hud text-[10px] font-semibold text-[var(--cyan)] hover:bg-cyan-500/25"
                    >
                      Xem máy <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                  <div className="flex justify-between text-[var(--muted)]">
                    <span>Giá máy sẵn hàng tại shop:</span>
                    <span className="font-bold text-[var(--text)]">
                      {formatVnd(selectedTarget.price)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t hairline-border pt-2">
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
                <li>• Kiểm tra trực tiếp trong 15 phút, thanh toán tiền mặt/CK hoặc trừ thẳng vào giá máy lên đời.</li>
                <li>• Sạc zin giữ nguyên giá thu; máy dùng sạc lô hoặc không kèm sạc sẽ trừ chi phí sạc zin.</li>
                <li>• Các dòng Laptop Gaming có card đồ họa rời (RTX/GTX) được thu giá tốt hơn máy văn phòng/card không chuyên gaming.</li>
                <li>• Hỗ trợ sao chép toàn bộ dữ liệu sang máy mới hoàn toàn miễn phí.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
