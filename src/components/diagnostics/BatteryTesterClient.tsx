"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  BatteryCharging,
  Check,
  Copy,
  FileUp,
  Info,
  Play,
  Square,
} from "lucide-react";
import { DiagnosticShell } from "./DiagnosticShell";

interface BatterySample {
  time: string;
  levelPct: number;
  charging: boolean;
}

interface ParsedBatteryReport {
  name: string | null;
  manufacturer: string | null;
  chemistry: string | null;
  designCapacityMwh: number | null;
  fullChargeCapacityMwh: number | null;
  cycleCount: number | null;
  wearPct: number | null;
  healthPct: number | null;
}

function parseMwh(text: string): number | null {
  const match = text.match(/([\d.,]+)\s*mWh/i);
  if (!match) return null;
  const digits = match[1].replace(/[.,]/g, "");
  const val = Number(digits);
  return Number.isFinite(val) && val > 0 ? val : null;
}

function parseBatteryReportHtml(html: string): ParsedBatteryReport {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const rows = Array.from(doc.querySelectorAll("tr"));

  let name: string | null = null;
  let manufacturer: string | null = null;
  let chemistry: string | null = null;
  let designCapacityMwh: number | null = null;
  let fullChargeCapacityMwh: number | null = null;
  let cycleCount: number | null = null;

  for (const row of rows) {
    const cells = Array.from(row.querySelectorAll("td, th")).map((c) =>
      (c.textContent || "").trim()
    );
    if (cells.length < 2) continue;
    const label = cells[0].toUpperCase();
    const val = cells[1];

    if (label === "NAME" && !name && val) name = val;
    else if (label === "MANUFACTURER" && !manufacturer && val) manufacturer = val;
    else if (label === "CHEMISTRY" && !chemistry && val) chemistry = val;
    else if (label.includes("DESIGN CAPACITY") && !designCapacityMwh) {
      designCapacityMwh = parseMwh(val);
    } else if (label.includes("FULL CHARGE CAPACITY") && !fullChargeCapacityMwh) {
      fullChargeCapacityMwh = parseMwh(val);
    } else if (label.includes("CYCLE COUNT") && cycleCount === null) {
      const n = Number(val.replace(/[^\d]/g, ""));
      if (Number.isFinite(n) && n > 0) cycleCount = n;
    }
  }

  let healthPct: number | null = null;
  let wearPct: number | null = null;
  if (designCapacityMwh && fullChargeCapacityMwh) {
    healthPct = Math.min(
      100,
      Math.round((fullChargeCapacityMwh / designCapacityMwh) * 1000) / 10
    );
    wearPct = Math.max(0, Math.round((100 - healthPct) * 10) / 10);
  }

  return {
    name,
    manufacturer,
    chemistry,
    designCapacityMwh,
    fullChargeCapacityMwh,
    cycleCount,
    wearPct,
    healthPct,
  };
}

const BATTERY_CMD =
  'powercfg /batteryreport /output "$env:USERPROFILE\\Desktop\\battery-report.html"; Start-Process "$env:USERPROFILE\\Desktop\\battery-report.html"';

export function BatteryTesterClient() {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [levelPct, setLevelPct] = useState<number | null>(null);
  const [charging, setCharging] = useState<boolean | null>(null);
  const [chargingTimeSec, setChargingTimeSec] = useState<number | null>(null);
  const [dischargingTimeSec, setDischargingTimeSec] = useState<number | null>(null);

  const [monitoring, setMonitoring] = useState(false);
  const [samples, setSamples] = useState<BatterySample[]>([]);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [report, setReport] = useState<ParsedBatteryReport | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  useEffect(() => {
    type BatteryManager = {
      level: number;
      charging: boolean;
      chargingTime: number;
      dischargingTime: number;
      addEventListener: (ev: string, fn: () => void) => void;
      removeEventListener: (ev: string, fn: () => void) => void;
    };
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManager>;
    };

    if (typeof nav.getBattery !== "function") {
      setSupported(false);
      return;
    }

    let activeBat: BatteryManager | null = null;
    const sync = () => {
      if (!activeBat) return;
      setLevelPct(Math.round(activeBat.level * 100));
      setCharging(activeBat.charging);
      setChargingTimeSec(
        Number.isFinite(activeBat.chargingTime) ? activeBat.chargingTime : null
      );
      setDischargingTimeSec(
        Number.isFinite(activeBat.dischargingTime)
          ? activeBat.dischargingTime
          : null
      );
    };

    nav
      .getBattery()
      .then((bat) => {
        activeBat = bat;
        setSupported(true);
        sync();
        bat.addEventListener("levelchange", sync);
        bat.addEventListener("chargingchange", sync);
      })
      .catch(() => setSupported(false));

    return () => {
      if (activeBat) {
        activeBat.removeEventListener("levelchange", sync);
        activeBat.removeEventListener("chargingchange", sync);
      }
    };
  }, []);

  // Drain monitor interval (every 15 seconds)
  useEffect(() => {
    if (!monitoring || levelPct === null || charging === null) return;
    const record = () => {
      const now = new Date();
      const label = now.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      setSamples((prev) => [
        ...prev.slice(-29),
        { time: label, levelPct, charging },
      ]);
    };
    record();
    const t = setInterval(record, 15000);
    return () => clearInterval(t);
  }, [monitoring, levelPct, charging]);

  const formatDuration = (sec: number | null) => {
    if (sec === null || sec <= 0 || !Number.isFinite(sec)) return "Chưa ước tính";
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return h > 0 ? `${h} giờ ${m} phút` : `${m} phút`;
  };

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(BATTERY_CMD);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // Ignore
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setReportError(null);
    try {
      const text = await file.text();
      const parsed = parseBatteryReportHtml(text);
      if (!parsed.designCapacityMwh && !parsed.fullChargeCapacityMwh) {
        setReportError(
          "Không tìm thấy dữ liệu dung lượng pin trong file này. Hãy chắc chắn bạn chọn đúng file battery-report.html từ Windows."
        );
        setReport(null);
        return;
      }
      setReport(parsed);
    } catch {
      setReportError("Không thể đọc file HTML vừa chọn.");
    }
  };

  const drainDelta =
    samples.length >= 2
      ? samples[0].levelPct - samples[samples.length - 1].levelPct
      : 0;

  return (
    <DiagnosticShell
      toolId="pin"
      title="Kiểm Tra Pin Laptop & Phân Tích Độ Chai Pin"
      subtitle="Theo dõi % pin, trạng thái sạc/xả trực tiếp trên trình duyệt và phân tích file battery-report.html của Windows để biết chính xác độ chai pin & số lần sạc (Cycle Count)."
    >
      <div className="space-y-5">
        {/* Tier 1: Live Browser Battery API */}
        <section className="hud-frame hud-chamfer p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-2">
              <BatteryCharging className="h-4 w-4" />
              1. Trạng thái Pin Trực Tiếp (Battery API)
            </h2>

            {supported && (
              <button
                type="button"
                onClick={() => {
                  if (!monitoring) setSamples([]);
                  setMonitoring((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-hud text-xs font-bold cursor-pointer ${
                  monitoring
                    ? "border border-rose-400/60 bg-rose-500/20 text-rose-200"
                    : "hud-btn-cyan hud-chamfer-sm"
                }`}
              >
                {monitoring ? (
                  <>
                    <Square className="h-3.5 w-3.5" /> Dừng theo dõi tụt pin
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" /> Theo dõi tốc độ tụt pin
                  </>
                )}
              </button>
            )}
          </div>

          {supported === false ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-500/10 p-3.5 text-xs text-[var(--amber)]">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Trình duyệt hiện tại (Firefox / Safari) ẩn API đọc pin trực tiếp để chống tracking. Bạn hãy dùng <strong>Chrome / Edge</strong> hoặc dùng mục <strong>Phân tích file battery-report.html</strong> bên dưới để xem chính xác 100%.
              </span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="liquid-glass rounded-xl p-3.5">
                  <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                    Mức pin hiện tại
                  </div>
                  <div className="text-2xl font-extrabold font-hud text-emerald-300">
                    {levelPct !== null ? `${levelPct}%` : "—"}
                  </div>
                </div>
                <div className="liquid-glass rounded-xl p-3.5">
                  <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                    Trạng thái nguồn
                  </div>
                  <div
                    className={`text-sm font-bold font-hud mt-1.5 ${
                      charging ? "text-[var(--cyan)]" : "text-[var(--amber)]"
                    }`}
                  >
                    {charging === null
                      ? "—"
                      : charging
                        ? "Đang cắm sạc"
                        : "Đang dùng Pin"}
                  </div>
                </div>
                <div className="liquid-glass rounded-xl p-3.5">
                  <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                    {charging ? "Sạc đầy sau" : "Còn lại ước tính"}
                  </div>
                  <div className="text-sm font-bold font-hud text-[var(--text)] mt-1.5">
                    {charging
                      ? formatDuration(chargingTimeSec)
                      : formatDuration(dischargingTimeSec)}
                  </div>
                </div>
                <div className="liquid-glass rounded-xl p-3.5">
                  <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                    Biến động ghi nhận
                  </div>
                  <div className="text-sm font-bold font-hud text-purple-300 mt-1.5">
                    {samples.length < 2
                      ? "Chưa đo"
                      : drainDelta > 0
                        ? `Tụt ${drainDelta}%`
                        : drainDelta < 0
                          ? `Tăng ${Math.abs(drainDelta)}%`
                          : "Ổn định (0%)"}
                  </div>
                </div>
              </div>

              {samples.length > 0 && (
                <div className="liquid-glass rounded-xl p-3 space-y-2">
                  <div className="text-[11px] font-hud text-[var(--muted)]">
                    Nhật ký mức pin (cập nhật mỗi 15 giây — rút sạc và chạy video/stress test để kiểm tra pin có tụt ảo không):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {samples.map((s, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 font-hud text-[11px] text-[var(--text)]"
                      >
                        {s.time}:{" "}
                        <strong className="text-emerald-300">{s.levelPct}%</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Tier 2: Windows battery-report.html Analyzer */}
        <section className="hud-frame hud-chamfer p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="font-hud text-sm font-bold text-[var(--cyan)]">
              2. Đọc Chính Xác Độ Chai Pin Từ Windows (battery-report.html)
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Vì trình duyệt không được phép đọc trực tiếp thông số chai pin từ BIOS, bạn chỉ cần chạy 1 lệnh sau trong PowerShell rồi chọn file <code>battery-report.html</code> vừa tạo trên Desktop (xử lý 100% trên máy bạn).
            </p>
          </div>

          <div className="liquid-glass rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <code className="text-[11px] font-hud text-[var(--cyan)] break-all">
              {BATTERY_CMD}
            </code>
            <button
              type="button"
              onClick={handleCopyCmd}
              className="hud-btn-cyan hud-chamfer-sm shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 font-hud text-xs font-bold cursor-pointer"
            >
              {copiedCmd ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Đã copy lệnh
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy lệnh PowerShell
                </>
              )}
            </button>
          </div>

          {/* Upload / Dropzone */}
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFile(e.dataTransfer.files?.[0]);
            }}
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--cyan)]/45 bg-[var(--surface-2)]/50 p-6 text-center hover:border-[var(--cyan)] transition-colors cursor-pointer"
          >
            <FileUp className="h-7 w-7 text-[var(--cyan)]" />
            <span className="text-xs sm:text-sm font-bold text-[var(--text)]">
              Kéo thả file <code>battery-report.html</code> vào đây hoặc bấm để chọn file
            </span>
            <span className="text-[11px] text-[var(--muted)]">
              Mở Start → gõ PowerShell → dán lệnh trên (Enter) → chọn file ở Desktop
            </span>
            <input
              type="file"
              accept=".html,.htm"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
          </label>

          {reportError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{reportError}</span>
            </div>
          )}

          {report && (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="liquid-glass rounded-xl p-3.5">
                  <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                    Dung lượng thiết kế
                  </div>
                  <div className="text-lg font-extrabold font-hud text-[var(--text)]">
                    {report.designCapacityMwh?.toLocaleString("vi-VN") ?? "—"} mWh
                  </div>
                </div>
                <div className="liquid-glass rounded-xl p-3.5">
                  <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                    Sạc đầy thực tế
                  </div>
                  <div className="text-lg font-extrabold font-hud text-[var(--cyan)]">
                    {report.fullChargeCapacityMwh?.toLocaleString("vi-VN") ?? "—"} mWh
                  </div>
                </div>
                <div className="liquid-glass rounded-xl p-3.5">
                  <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                    Độ chai pin (Wear)
                  </div>
                  <div
                    className={`text-lg font-extrabold font-hud ${
                      (report.wearPct ?? 0) <= 15
                        ? "text-emerald-300"
                        : (report.wearPct ?? 0) <= 30
                          ? "text-[var(--amber)]"
                          : "text-rose-400"
                    }`}
                  >
                    {report.wearPct !== null ? `${report.wearPct}%` : "—"}
                  </div>
                </div>
                <div className="liquid-glass rounded-xl p-3.5">
                  <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                    Số lần sạc (Cycle)
                  </div>
                  <div className="text-lg font-extrabold font-hud text-purple-300">
                    {report.cycleCount !== null ? `${report.cycleCount} lần` : "Không báo cáo"}
                  </div>
                </div>
              </div>

              <div className="liquid-glass rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-x-3 text-[var(--muted)]">
                  {report.manufacturer && (
                    <span>Hãng: <strong className="text-[var(--text)]">{report.manufacturer}</strong></span>
                  )}
                  {report.name && (
                    <span>Mã pin: <strong className="text-[var(--text)]">{report.name}</strong></span>
                  )}
                  {report.chemistry && (
                    <span>Loại cell: <strong className="text-[var(--text)]">{report.chemistry}</strong></span>
                  )}
                </div>
                {report.healthPct !== null && (
                  <span className="font-hud font-bold text-emerald-300">
                    Sức khỏe pin còn lại: {report.healthPct}%{" "}
                    {report.healthPct >= 85
                      ? "(Rất tốt)"
                      : report.healthPct >= 70
                        ? "(Khá ổn)"
                        : "(Pin chai nhiều, nên cân nhắc thay)"}
                  </span>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </DiagnosticShell>
  );
}
