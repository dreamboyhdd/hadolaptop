"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BatteryCharging,
  CalendarClock,
  Camera,
  CheckCircle2,
  Cpu,
  HardDrive,
  Keyboard,
  Laptop,
  Mic,
  Monitor,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  clearChecklist,
  detectQuickHardwareSync,
  DIAGNOSTIC_TOOLS,
  loadChecklist,
  type DiagnosticChecklistMap,
  type DiagnosticToolId,
  type QuickHardwareSnapshot,
} from "@/lib/diagnostics";

const TOOL_ICONS: Record<DiagnosticToolId, React.ComponentType<{ className?: string }>> = {
  "ban-phim": Keyboard,
  "man-hinh": Monitor,
  camera: Camera,
  micro: Mic,
  loa: Volume2,
};

const ACCENT_STYLES: Record<string, string> = {
  cyan: "text-[var(--cyan)] border-cyan-400/35 bg-cyan-500/12",
  amber: "text-[var(--amber)] border-amber-400/35 bg-amber-500/12",
  teal: "text-[var(--teal)] border-emerald-400/35 bg-emerald-500/12",
  purple: "text-purple-300 border-purple-400/35 bg-purple-500/12",
};

interface DiagnosticHubClientProps {
  storeName: string;
}

export function DiagnosticHubClient({ storeName }: DiagnosticHubClientProps) {
  const [hw, setHw] = useState<QuickHardwareSnapshot>(() => detectQuickHardwareSync());
  const [measuredHz, setMeasuredHz] = useState<number | null>(null);
  const [checklist, setChecklist] = useState<DiagnosticChecklistMap>({});

  useEffect(() => {
    setHw(detectQuickHardwareSync());
    setChecklist(loadChecklist());

    // Async Battery API (Chromium)
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean }>;
    };
    if (typeof nav.getBattery === "function") {
      nav
        .getBattery()
        .then((bat) => {
          setHw((prev) => ({
            ...prev,
            batterySupported: true,
            batteryLevel: Math.round(bat.level * 100),
            batteryCharging: bat.charging,
          }));
        })
        .catch(() => {});
    }

    // Measure refresh rate over ~1 second
    let rafId = 0;
    let frames = 0;
    let startTime = 0;
    const measure = (ts: number) => {
      if (!startTime) startTime = ts;
      frames += 1;
      const elapsed = ts - startTime;
      if (elapsed >= 900) {
        const rawHz = Math.round((frames * 1000) / elapsed);
        const standardRates = [60, 75, 90, 100, 120, 144, 165, 240, 300, 360];
        const snapped =
          standardRates.find((r) => Math.abs(r - rawHz) <= 4) ?? rawHz;
        setMeasuredHz(snapped);
        return;
      }
      rafId = requestAnimationFrame(measure);
    };
    rafId = requestAnimationFrame(measure);

    const onSync = () => setChecklist(loadChecklist());
    window.addEventListener("diagnostics:checklist-updated", onSync);
    window.addEventListener("storage", onSync);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("diagnostics:checklist-updated", onSync);
      window.removeEventListener("storage", onSync);
    };
  }, []);

  const totalTools = DIAGNOSTIC_TOOLS.length;
  const passCount = DIAGNOSTIC_TOOLS.filter(
    (t) => checklist[t.id]?.status === "pass"
  ).length;
  const failCount = DIAGNOSTIC_TOOLS.filter(
    (t) => checklist[t.id]?.status === "fail"
  ).length;
  const doneCount = passCount + failCount;
  const progressPct = Math.round((doneCount / totalTools) * 100);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Hero Banner */}
      <section className="hud-frame hud-chamfer p-5 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/45 bg-cyan-500/12 px-3 py-1 font-hud text-xs font-bold text-[var(--cyan)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            MIỄN PHÍ 100% • KHÔNG QUẢNG CÁO • CHẠY TRỰC TIẾP TRÊN TRÌNH DUYỆT
          </div>
          <Link
            href="/quy-trinh-test"
            className="inline-flex items-center gap-1.5 font-hud text-xs font-semibold text-[var(--amber)] hover:underline"
          >
            Xem Quy Trình Test 15 Bước tại {storeName}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight hud-gradient-text">
            Bộ Công Cụ Kiểm Tra Laptop Online Chuẩn Kỹ Thuật Viên
          </h1>
          <p className="max-w-3xl text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
            Kiểm tra nhanh toàn diện bàn phím, màn hình điểm chết &amp; tần số quét, cảm ứng đa điểm,
            chuột/touchpad, webcam, micro (có ghi âm nghe lại) và loa trái/phải không quảng cáo — ngay trên
            trình duyệt mà không cần cài phần mềm.
          </p>
        </div>

        {/* Live Hardware Snapshot */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="liquid-glass rounded-2xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-hud uppercase text-[var(--muted)]">
              <Cpu className="h-3.5 w-3.5 text-[var(--cyan)]" />
              CPU &amp; Hệ điều hành
            </div>
            <p className="text-xs sm:text-sm font-bold text-[var(--text)] truncate">
              {hw.cpuThreads ? `${hw.cpuThreads} luồng CPU` : "Không rõ"} • {hw.os}
            </p>
            <p className="text-[11px] text-[var(--muted)] truncate">
              {hw.browser}
              {hw.memoryGbEstimate ? ` • RAM ~≥${hw.memoryGbEstimate}GB` : ""}
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-hud uppercase text-[var(--muted)]">
              <Monitor className="h-3.5 w-3.5 text-purple-300" />
              Màn hình &amp; Tần số quét
            </div>
            <p className="text-xs sm:text-sm font-bold text-[var(--text)] truncate">
              {measuredHz ? `${measuredHz} Hz` : "Đang đo Hz..."} • {hw.colorDepth}-bit
            </p>
            <p className="text-[11px] text-[var(--muted)] truncate">
              {hw.screenResolution}
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-hud uppercase text-[var(--muted)]">
              <Laptop className="h-3.5 w-3.5 text-[var(--amber)]" />
              Card đồ họa (WebGL)
            </div>
            <p className="text-xs sm:text-sm font-bold text-[var(--text)] line-clamp-2" title={hw.gpuRenderer}>
              {hw.gpuRenderer}
            </p>
          </div>

          <div className="liquid-glass rounded-2xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-hud uppercase text-[var(--muted)]">
              <BatteryCharging className="h-3.5 w-3.5 text-[var(--teal)]" />
              Pin &amp; Cảm ứng
            </div>
            <p className="text-xs sm:text-sm font-bold text-[var(--text)]">
              {hw.batteryLevel !== null
                ? `Pin ${hw.batteryLevel}% (${hw.batteryCharging ? "Đang sạc" : "Dùng pin"})`
                : "Trình duyệt ẩn thông số pin"}
            </p>
            <p className="text-[11px] text-[var(--muted)]">
              {hw.touchPoints > 0
                ? `Hỗ trợ cảm ứng (${hw.touchPoints} điểm)`
                : "Màn hình không cảm ứng"}
            </p>
          </div>
        </div>
      </section>

      {/* Checklist Progress Bar */}
      <section className="hud-frame hud-chamfer-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
            <span className="font-hud font-bold text-[var(--text)]">
              Tiến độ kiểm tra máy: {doneCount}/{totalTools} hạng mục ({progressPct}%)
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-0.5 font-hud text-[11px] font-bold text-emerald-300">
              <CheckCircle2 className="h-3 w-3" /> {passCount} Đạt
            </span>
            {failCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-400/35 px-2.5 py-0.5 font-hud text-[11px] font-bold text-rose-300">
                <XCircle className="h-3 w-3" /> {failCount} Có lỗi
              </span>
            )}
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--cyan)] via-emerald-400 to-[var(--amber)] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {doneCount > 0 && (
          <button
            type="button"
            onClick={() => setChecklist(clearChecklist())}
            className="liquid-glass-pill shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-hud text-xs font-semibold text-[var(--muted)] hover:text-rose-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Làm mới phiếu test
          </button>
        )}
      </section>

      {/* 6 Active Tools Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-hud text-base sm:text-lg font-bold text-[var(--text)]">
            Công cụ kiểm tra trực tiếp (Sẵn sàng)
          </h2>
          <span className="text-xs text-[var(--muted)]">
            Chọn từng mục để test &amp; lưu kết quả Đạt/Lỗi
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DIAGNOSTIC_TOOLS.map((tool) => {
            const Icon = TOOL_ICONS[tool.id];
            const item = checklist[tool.id];
            const status = item?.status || "untested";

            return (
              <Link
                key={tool.id}
                href={tool.href}
                className="group hud-frame hud-chamfer p-5 flex flex-col justify-between gap-4 hover:border-[var(--cyan)] transition-all duration-200"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${ACCENT_STYLES[tool.accent]}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    {status === "pass" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1 font-hud text-[11px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Đạt
                      </span>
                    ) : status === "fail" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/45 bg-rose-500/15 px-2.5 py-1 font-hud text-[11px] font-bold text-rose-300">
                        <XCircle className="h-3.5 w-3.5" />
                        Có lỗi
                      </span>
                    ) : (
                      <span className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 font-hud text-[11px] text-[var(--muted)]">
                        Chưa test
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-base sm:text-lg font-bold text-[var(--text)] group-hover:text-[var(--cyan)] transition-colors">
                      {tool.title}
                    </h3>
                    <p className="text-xs text-[var(--muted)] leading-relaxed">
                      {tool.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {tool.highlights.map((h) => (
                      <span
                        key={h}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] text-[var(--text)]/85"
                      >
                        {h}
                      </span>
                    ))}
                  </div>

                  {item?.note && (
                    <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-[var(--amber)]">
                      Ghi chú: {item.note}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] font-hud text-xs font-bold text-[var(--cyan)]">
                  <span>Bắt đầu kiểm tra</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Upcoming Phase 2 Preview */}
      <section className="hud-frame hud-chamfer p-5 space-y-3">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4 text-[var(--amber)]" />
          <h2 className="font-hud text-sm sm:text-base font-bold text-[var(--text)]">
            Đợt 2 sắp mở khóa: Kiểm tra Phần cứng Sâu &amp; Xuất Phiếu Kiểm Định
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="liquid-glass rounded-xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-[var(--teal)]">
              <BatteryCharging className="h-4 w-4" />
              Pin &amp; Phân tích độ chai pin
            </div>
            <p className="text-[var(--muted)]">
              Biểu đồ tụt pin trực tiếp + kéo thả file battery-report.html đọc % chai pin &amp; số lần sạc.
            </p>
          </div>
          <div className="liquid-glass rounded-xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-[var(--cyan)]">
              <Cpu className="h-4 w-4" />
              CPU / GPU Stress &amp; RAM / SSD
            </div>
            <p className="text-[var(--muted)]">
              Ép tải CPU đa luồng, GPU 3D FPS, đo tốc độ đọc/ghi ổ đĩa OPFS &amp; PowerShell Quick Check.
            </p>
          </div>
          <div className="liquid-glass rounded-xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-[var(--amber)]">
              <HardDrive className="h-4 w-4" />
              Phiếu Kiểm Định &amp; Test Wi-Fi
            </div>
            <p className="text-[var(--muted)]">
              Đo Ping/Jitter Wi-Fi và xuất PDF phiếu kiểm định có logo &amp; thông tin bảo hành cửa hàng.
            </p>
          </div>
        </div>
      </section>

      {/* Store CTA */}
      <section className="hud-frame hud-chamfer p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-bold text-[var(--text)]">
            Phát hiện lỗi bàn phím, màn hình, pin hoặc muốn nâng cấp máy mới?
          </h2>
          <p className="text-xs sm:text-sm text-[var(--muted)]">
            Mang máy qua {storeName} để kỹ thuật viên kiểm tra chuyên sâu miễn phí hoặc định giá Thu Cũ Đổi Mới trợ giá cao.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/dat-lich"
            className="hud-btn-cyan hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2.5 font-hud text-xs font-bold"
          >
            <CalendarClock className="h-4 w-4" />
            Đặt lịch kiểm tra miễn phí
          </Link>
          <Link
            href="/thu-cu-doi-moi"
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2.5 font-hud text-xs font-bold"
          >
            <Sparkles className="h-4 w-4" />
            Thu cũ đổi mới
          </Link>
        </div>
      </section>
    </div>
  );
}
