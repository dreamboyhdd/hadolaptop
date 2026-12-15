"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  BatteryCharging,
  Check,
  Copy,
  Cpu,
  HardDrive,
  Laptop,
  Monitor,
  RotateCcw,
  Terminal,
} from "lucide-react";

interface DeepSystemReport {
  model?: string;
  manufacturer?: string;
  serial?: string;
  cpu?: string;
  cores?: number;
  threads?: number;
  ramModules: Array<{
    capacityGb: number;
    speedMhz?: number;
    configuredSpeedMhz?: number;
    manufacturer?: string;
    partNumber?: string;
  }>;
  disks: Array<{
    friendlyName: string;
    mediaType?: string;
    busType?: string;
    sizeGb: number;
    healthStatus?: string;
  }>;
  gpus: Array<{
    name: string;
    vramGb?: number | null;
    resolution?: string;
    refreshHz?: number | null;
  }>;
  monitors: Array<{
    manufacturer?: string;
    name?: string;
    productCode?: string;
    diagonalInch?: number | null;
    sizeCm?: string;
  }>;
  battery?: {
    chargeRemainingPct?: number | null;
    designCapacityMwh?: number | null;
    fullChargeCapacityMwh?: number | null;
    cycleCount?: number | null;
    wearPct?: number | null;
  } | null;
}

const STORAGE_KEY = "laptop_tb_deep_system_report_v1";

// Fast, non-admin read-only PowerShell command
const POWERSHELL_CMD = `$disks=@(Get-PhysicalDisk|Select FriendlyName,@{N='MediaType';E={"$($_.MediaType)"}},@{N='BusType';E={"$($_.BusType)"}},Size,@{N='HealthStatus';E={"$($_.HealthStatus)"}});$vramMap=@{};Get-ItemProperty "HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}\\0*" -ErrorAction SilentlyContinue|ForEach-Object{if($_.DriverDesc -and $_.'HardwareInformation.qwMemorySize'){$vramMap[$_.DriverDesc]=[uint64]$_.'HardwareInformation.qwMemorySize'}};$gpus=@(Get-CimInstance Win32_VideoController|ForEach-Object{$qw=$vramMap[$_.Name];if(-not $qw){$qw=$_.AdapterRAM};[ordered]@{Name=$_.Name;AdapterRAM=$qw;CurrentHorizontalResolution=$_.CurrentHorizontalResolution;CurrentVerticalResolution=$_.CurrentVerticalResolution;CurrentRefreshRate=$_.CurrentRefreshRate}});$dec={param($a)if(-not $a){return ""};(($a|Where-Object{$_ -gt 0}|ForEach-Object{[char]$_}) -join "").Trim()};$mons=@();try{$ids=Get-CimInstance -Namespace root\\wmi -ClassName WmiMonitorID -ErrorAction SilentlyContinue;$parms=Get-CimInstance -Namespace root\\wmi -ClassName WmiMonitorBasicDisplayParams -ErrorAction SilentlyContinue;foreach($m in $ids){$p=$parms|Where-Object{$_.InstanceName -eq $m.InstanceName}|Select -First 1;$w=$p.MaxHorizontalImageSize;$h=$p.MaxVerticalImageSize;$inch=$null;if($w -gt 0 -and $h -gt 0){$inch=[math]::Round([math]::Sqrt($w*$w+$h*$h)/2.54,1)};$mons+=[ordered]@{Manufacturer=(&$dec $m.ManufacturerName);Name=(&$dec $m.UserFriendlyName);ProductCode=(&$dec $m.ProductCodeID);DiagonalInch=$inch;WidthCm=$w;HeightCm=$h}}}catch{};$bat=$null;try{$wb=Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue|Select -First 1;if($wb){$bs=Get-CimInstance -Namespace root\\wmi -ClassName BatteryStaticData -ErrorAction SilentlyContinue|Select -First 1;$bf=Get-CimInstance -Namespace root\\wmi -ClassName BatteryFullChargedCapacity -ErrorAction SilentlyContinue|Select -First 1;$bc=Get-CimInstance -Namespace root\\wmi -ClassName BatteryCycleCount -ErrorAction SilentlyContinue|Select -First 1;$bat=[ordered]@{chargeRemainingPct=$wb.EstimatedChargeRemaining;designCapacityMwh=$bs.DesignedCapacity;fullChargeCapacityMwh=$bf.FullChargedCapacity;cycleCount=$bc.CycleCount}}}catch{};$d=[ordered]@{model=(Get-CimInstance Win32_ComputerSystem).Model;manufacturer=(Get-CimInstance Win32_ComputerSystem).Manufacturer;serial=(Get-CimInstance Win32_BIOS).SerialNumber;cpu=(Get-CimInstance Win32_Processor|Select -First 1).Name;cores=(Get-CimInstance Win32_Processor|Select -First 1).NumberOfCores;threads=(Get-CimInstance Win32_Processor|Select -First 1).NumberOfLogicalProcessors;ram=@(Get-CimInstance Win32_PhysicalMemory|Select Capacity,Speed,ConfiguredClockSpeed,Manufacturer,PartNumber);disks=$disks;gpus=$gpus;monitors=$mons;battery=$bat};$d|ConvertTo-Json -Depth 4|Set-Clipboard;Write-Host "Da copy cau hinh may vao Clipboard! Hay dan (Ctrl+V) vao web."`;

function toArray<T>(val: T | T[] | null | undefined): T[] {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function numOrNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function parseSystemJson(raw: string): DeepSystemReport {
  const obj = JSON.parse(raw.trim());
  if (!obj || typeof obj !== "object") {
    throw new Error("Invalid JSON");
  }

  const ramModules = toArray(obj.ram).map((r: Record<string, unknown>) => ({
    capacityGb: Math.round(((Number(r.Capacity) || 0) / 1024 ** 3) * 10) / 10,
    speedMhz: r.Speed ? Number(r.Speed) : undefined,
    configuredSpeedMhz: r.ConfiguredClockSpeed
      ? Number(r.ConfiguredClockSpeed)
      : undefined,
    manufacturer: r.Manufacturer ? String(r.Manufacturer).trim() : undefined,
    partNumber: r.PartNumber ? String(r.PartNumber).trim() : undefined,
  }));

  const disks = toArray(obj.disks).map((d: Record<string, unknown>) => ({
    friendlyName: String(d.FriendlyName || "Ổ đĩa"),
    mediaType: d.MediaType ? String(d.MediaType) : undefined,
    busType: d.BusType ? String(d.BusType) : undefined,
    sizeGb: Math.round(((Number(d.Size) || 0) / 1024 ** 3) * 10) / 10,
    healthStatus: d.HealthStatus ? String(d.HealthStatus) : undefined,
  }));

  const gpus = toArray(obj.gpus)
    .map((g: unknown): DeepSystemReport["gpus"][number] | null => {
      if (typeof g === "string") {
        return { name: g.trim(), vramGb: null, resolution: undefined, refreshHz: null };
      }
      if (g && typeof g === "object") {
        const rec = g as Record<string, unknown>;
        const name = String(rec.Name || "").trim();
        const rawRam = Number(rec.AdapterRAM || 0);
        const vramGb =
          rawRam > 0 ? Math.round((rawRam / 1024 ** 3) * 10) / 10 : null;
        const w = Number(rec.CurrentHorizontalResolution || 0);
        const h = Number(rec.CurrentVerticalResolution || 0);
        const hz = Number(rec.CurrentRefreshRate || 0);
        return name
          ? {
              name,
              vramGb,
              resolution: w > 0 && h > 0 ? `${w}×${h}` : undefined,
              refreshHz: hz > 0 ? hz : null,
            }
          : null;
      }
      return null;
    })
    .filter((x): x is DeepSystemReport["gpus"][number] => Boolean(x));

  const monitors = toArray(obj.monitors).map((m: Record<string, unknown>) => {
    const w = Number(m.WidthCm || 0);
    const h = Number(m.HeightCm || 0);
    return {
      manufacturer: m.Manufacturer ? String(m.Manufacturer).trim() : undefined,
      name: m.Name ? String(m.Name).trim() : undefined,
      productCode: m.ProductCode ? String(m.ProductCode).trim() : undefined,
      diagonalInch: numOrNull(m.DiagonalInch),
      sizeCm: w > 0 && h > 0 ? `${w}×${h} cm` : undefined,
    };
  });

  let battery: DeepSystemReport["battery"] = null;
  if (obj.battery && typeof obj.battery === "object") {
    const b = obj.battery as Record<string, unknown>;
    const design = numOrNull(b.designCapacityMwh);
    const full = numOrNull(b.fullChargeCapacityMwh);
    const wearPct =
      design && full && design > 0
        ? Math.max(0, Math.round((1 - full / design) * 1000) / 10)
        : null;
    battery = {
      chargeRemainingPct: numOrNull(b.chargeRemainingPct),
      designCapacityMwh: design,
      fullChargeCapacityMwh: full,
      cycleCount: numOrNull(b.cycleCount),
      wearPct,
    };
  }

  return {
    model: obj.model ? String(obj.model).trim() : undefined,
    manufacturer: obj.manufacturer ? String(obj.manufacturer).trim() : undefined,
    serial: obj.serial ? String(obj.serial).trim() : undefined,
    cpu: obj.cpu ? String(obj.cpu).trim() : undefined,
    cores: obj.cores ? Number(obj.cores) : undefined,
    threads: obj.threads ? Number(obj.threads) : undefined,
    ramModules,
    disks,
    gpus,
    monitors,
    battery,
  };
}

interface QuickSystemScannerCardProps {
  onReportChange?: (hasReport: boolean) => void;
}

export function QuickSystemScannerCard({
  onReportChange,
}: QuickSystemScannerCardProps) {
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [jsonInput, setJsonInput] = useState("");
  const [report, setReport] = useState<DeepSystemReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setReport(JSON.parse(saved));
        onReportChange?.(true);
      }
    } catch {
      // Ignore
    }
  }, [onReportChange]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(POWERSHELL_CMD);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // Ignore
    }
  };

  const handlePasteChange = (val: string) => {
    setJsonInput(val);
    setError(null);
    if (!val.trim()) return;
    try {
      const parsed = parseSystemJson(val);
      setReport(parsed);
      onReportChange?.(true);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    } catch {
      setError(
        "Dữ liệu chưa đúng định dạng JSON từ lệnh PowerShell. Hãy copy đúng lệnh bên trên, chạy trong PowerShell và dán (Ctrl+V) vào đây."
      );
    }
  };

  const handleClear = () => {
    setJsonInput("");
    setReport(null);
    setError(null);
    onReportChange?.(false);
    window.localStorage.removeItem(STORAGE_KEY);
  };

  const totalRamGb = report
    ? Math.round(
        report.ramModules.reduce((acc, m) => acc + m.capacityGb, 0) * 10
      ) / 10
    : 0;

  return (
    <section
      id="cau-hinh-sau"
      className="hud-frame hud-chamfer p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-hud text-sm sm:text-base font-bold text-purple-300 flex items-center gap-2">
            <Terminal className="h-4 w-4" />
            Đọc Cấu Hình Chi Tiết Bằng 1 Lệnh PowerShell (Tùy chọn)
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Copy 1 lệnh bên dưới → mở PowerShell (Windows) dán chạy → quay lại đây bấm <code>Ctrl + V</code> để hiển thị đầy đủ Hãng/Mã RAM, Hãng/Dung lượng SSD, CPU, GPU VRAM, Mã Panel màn hình &amp; Pin.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-2 font-hud text-xs font-bold cursor-pointer"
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
          {report && (
            <button
              type="button"
              onClick={handleClear}
              className="liquid-glass-pill inline-flex items-center gap-1 rounded-xl px-3 py-2 font-hud text-xs text-[var(--muted)] hover:text-rose-300 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Xóa
            </button>
          )}
        </div>
      </div>

      {!report && (
        <textarea
          rows={2}
          value={jsonInput}
          onChange={(e) => handlePasteChange(e.target.value)}
          placeholder="Dán (Ctrl+V) kết quả từ PowerShell vào đây để hiển thị bảng cấu hình chi tiết..."
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2 font-hud text-xs text-[var(--text)] placeholder:text-[var(--muted)] outline-none focus:border-[var(--cyan)]"
        />
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {report && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1 text-xs">
          {/* Machine + CPU + GPU */}
          <div className="liquid-glass rounded-xl p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 font-hud font-bold text-[var(--cyan)]">
              <Laptop className="h-3.5 w-3.5" />
              Máy &amp; CPU / GPU
            </div>
            <p className="font-bold text-[var(--text)]">
              {report.manufacturer} {report.model}
            </p>
            <p className="text-[11px] font-hud text-[var(--muted)]">
              Serial: <strong className="text-[var(--amber)]">{report.serial || "—"}</strong>
            </p>
            <p className="text-[11px] text-[var(--text)]">
              <Cpu className="inline h-3 w-3 mr-1 text-emerald-300" />
              {report.cpu}{" "}
              {report.cores && report.threads ? `(${report.cores}C/${report.threads}T)` : ""}
            </p>
            <p className="text-[11px] text-[var(--muted)]">
              GPU:{" "}
              {report.gpus
                .map((g) =>
                  [
                    g.name,
                    g.vramGb ? `${g.vramGb}GB` : null,
                    g.resolution && g.refreshHz ? `${g.resolution} @${g.refreshHz}Hz` : null,
                  ]
                    .filter(Boolean)
                    .join(" • ")
                )
                .join(" | ") || "—"}
            </p>
          </div>

          {/* RAM */}
          <div className="liquid-glass rounded-xl p-3.5 space-y-1.5">
            <div className="font-hud font-bold text-[var(--amber)]">
              RAM: {totalRamGb} GB ({report.ramModules.length} khe)
            </div>
            <div className="space-y-1">
              {report.ramModules.map((m, idx) => (
                <div
                  key={idx}
                  className="rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                >
                  <span className="font-semibold text-[var(--text)]">
                    #{idx + 1}: {m.capacityGb}GB{" "}
                    {m.configuredSpeedMhz || m.speedMhz
                      ? `${m.configuredSpeedMhz || m.speedMhz}MHz`
                      : ""}
                  </span>
                  <span className="font-hud text-[var(--muted)] truncate">
                    {[m.manufacturer, m.partNumber].filter(Boolean).join(" • ")}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* SSD + Monitor + Battery */}
          <div className="liquid-glass rounded-xl p-3.5 space-y-2">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-hud font-bold text-[var(--teal)]">
                <HardDrive className="h-3.5 w-3.5" />
                Ổ cứng ({report.disks.length})
              </div>
              {report.disks.map((d, idx) => (
                <div
                  key={idx}
                  className="rounded-lg bg-[var(--surface-2)] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                >
                  <span className="font-semibold text-[var(--text)] truncate">
                    {d.friendlyName} ({d.sizeGb}GB {d.busType || d.mediaType})
                  </span>
                  <span className="font-hud text-emerald-300 shrink-0">
                    {d.healthStatus || "OK"}
                  </span>
                </div>
              ))}
            </div>

            {report.monitors.length > 0 && (
              <div className="space-y-1 pt-1 border-t border-[var(--border)]">
                <div className="flex items-center gap-1.5 font-hud font-bold text-[var(--cyan)]">
                  <Monitor className="h-3.5 w-3.5" />
                  Màn hình EDID
                </div>
                {report.monitors.map((mon, idx) => (
                  <p key={idx} className="text-[11px] text-[var(--text)]">
                    {[mon.manufacturer, mon.name || mon.productCode].filter(Boolean).join(" ")}{" "}
                    {mon.diagonalInch ? `• ${mon.diagonalInch}"` : ""}{" "}
                    {mon.productCode ? `(EDID ${mon.productCode})` : ""}
                  </p>
                ))}
              </div>
            )}

            <div className="space-y-0.5 pt-1 border-t border-[var(--border)] text-[11px]">
              {report.battery ? (
                <>
                  <div className="flex items-center gap-1.5 font-hud font-bold text-[var(--amber)]">
                    <BatteryCharging className="h-3.5 w-3.5" />
                    Pin: {report.battery.chargeRemainingPct ?? "—"}%
                    {report.battery.wearPct !== null &&
                    report.battery.wearPct !== undefined
                      ? ` (Chai ${report.battery.wearPct}%)`
                      : ""}
                  </div>
                  <p className="text-[var(--muted)] font-hud">
                    {report.battery.fullChargeCapacityMwh ?? "—"} /{" "}
                    {report.battery.designCapacityMwh ?? "—"} mWh
                    {report.battery.cycleCount
                      ? ` • ${report.battery.cycleCount} lần sạc`
                      : ""}
                  </p>
                </>
              ) : (
                <div className="flex items-center gap-1.5 font-hud text-[var(--muted)]">
                  <BatteryCharging className="h-3.5 w-3.5" />
                  Pin: Không phát hiện (PC bàn hoặc chưa gắn pin)
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
