"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bluetooth,
  CheckCircle2,
  Info,
  Play,
  Search,
  Wifi,
} from "lucide-react";
import { DiagnosticShell } from "./DiagnosticShell";

interface PingSample {
  idx: number;
  ms: number | null;
}

interface ScannedBtDevice {
  id: string;
  name: string;
  gattConnected: boolean;
  scannedAt: string;
}

export function ConnectivityTesterClient() {
  // Wi-Fi state
  const [netInfo, setNetInfo] = useState<{
    online: boolean;
    effectiveType?: string;
    downlinkMbps?: number;
  }>({ online: true });
  const [packetCount, setPacketCount] = useState<20 | 50>(20);
  const [pingRunning, setPingRunning] = useState(false);
  const [pings, setPings] = useState<PingSample[]>([]);

  // Bluetooth state
  const [btSupported, setBtSupported] = useState<boolean | null>(null);
  const [btAvailable, setBtAvailable] = useState<boolean | null>(null);
  const [btScanning, setBtScanning] = useState(false);
  const [btError, setBtError] = useState<string | null>(null);
  const [btDevices, setBtDevices] = useState<ScannedBtDevice[]>([]);

  useEffect(() => {
    const nav = navigator as Navigator & {
      connection?: { effectiveType?: string; downlink?: number };
      bluetooth?: {
        getAvailability?: () => Promise<boolean>;
      };
    };

    setNetInfo({
      online: navigator.onLine,
      effectiveType: nav.connection?.effectiveType,
      downlinkMbps: nav.connection?.downlink,
    });

    if (!nav.bluetooth) {
      setBtSupported(false);
      return;
    }
    setBtSupported(true);
    if (typeof nav.bluetooth.getAvailability === "function") {
      nav.bluetooth
        .getAvailability()
        .then((avail) => setBtAvailable(avail))
        .catch(() => setBtAvailable(null));
    }
  }, []);

  const runPingTest = async () => {
    setPingRunning(true);
    setPings([]);

    for (let i = 1; i <= packetCount; i++) {
      const start = performance.now();
      let ms: number | null = null;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3000);
        const res = await fetch(`/api/diagnostics/ping?i=${i}&t=${Date.now()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok) {
          ms = Math.round(performance.now() - start);
        }
      } catch {
        ms = null;
      }
      setPings((prev) => [...prev, { idx: i, ms }]);
      await new Promise((r) => setTimeout(r, 100));
    }
    setPingRunning(false);
  };

  const scanBluetooth = async () => {
    setBtError(null);
    const nav = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (opts: {
          acceptAllDevices: boolean;
          optionalServices?: string[];
        }) => Promise<{
          id: string;
          name?: string;
          gatt?: { connect: () => Promise<{ disconnect: () => void }> };
        }>;
      };
    };

    if (!nav.bluetooth?.requestDevice) {
      setBtError(
        "Trình duyệt này không hỗ trợ Web Bluetooth. Hãy mở bằng Google Chrome hoặc Microsoft Edge trên Windows/macOS."
      );
      return;
    }

    setBtScanning(true);
    try {
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ["battery_service", "device_information"],
      });

      let gattOk = false;
      if (device.gatt) {
        try {
          const server = await device.gatt.connect();
          gattOk = true;
          server.disconnect();
        } catch {
          gattOk = false;
        }
      }

      const now = new Date().toLocaleTimeString("vi-VN");
      setBtDevices((prev) => [
        {
          id: device.id,
          name: device.name || "Thiết bị Bluetooth không tên",
          gattConnected: gattOk,
          scannedAt: now,
        },
        ...prev.filter((d) => d.id !== device.id),
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (/cancelled|canceled/i.test(msg)) {
        // User closed picker — if they saw devices in the picker, Bluetooth works
        setBtError(
          "Bạn đã đóng hộp thoại chọn thiết bị. Nếu danh sách quét hiện ra các thiết bị xung quanh, nghĩa là card Bluetooth hoạt động bình thường."
        );
      } else if (/adapter not available|not found/i.test(msg)) {
        setBtError(
          "Không tìm thấy bộ thu phát Bluetooth hoặc Bluetooth trên Windows đang bị tắt."
        );
      } else {
        setBtError(`Không thể quét Bluetooth: ${msg || "Lỗi không xác định"}`);
      }
    } finally {
      setBtScanning(false);
    }
  };

  const validPings = pings
    .map((p) => p.ms)
    .filter((v): v is number => v !== null);
  const lossCount = pings.filter((p) => p.ms === null).length;
  const avgPing =
    validPings.length > 0
      ? Math.round(validPings.reduce((a, b) => a + b, 0) / validPings.length)
      : null;
  const minPing = validPings.length > 0 ? Math.min(...validPings) : null;
  const maxPing = validPings.length > 0 ? Math.max(...validPings) : null;

  let jitterMs: number | null = null;
  if (validPings.length >= 2) {
    let diffSum = 0;
    for (let i = 1; i < validPings.length; i++) {
      diffSum += Math.abs(validPings[i] - validPings[i - 1]);
    }
    jitterMs = Math.round(diffSum / (validPings.length - 1));
  }

  return (
    <DiagnosticShell
      toolId="ket-noi"
      title="Kiểm Tra Wi-Fi & Bluetooth Laptop"
      subtitle="Đo độ ổn định card Wi-Fi (Ping, Jitter, tỷ lệ rớt gói) và kiểm tra khả năng dò tìm thiết bị Bluetooth của laptop ngay trên trình duyệt."
    >
      <div className="space-y-5">
        {/* Section 1: Wi-Fi */}
        <section className="hud-frame hud-chamfer p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-hud text-sm font-bold text-[var(--cyan)] flex items-center gap-2">
                <Wifi className="h-4 w-4" />
                1. Kiểm Tra Độ Ổn Định Card Wi-Fi (Ping &amp; Jitter)
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Trạng thái: {netInfo.online ? "Đang kết nối" : "Mất mạng"}
                {netInfo.effectiveType
                  ? ` • Chuẩn: ${netInfo.effectiveType.toUpperCase()}`
                  : ""}
                {netInfo.downlinkMbps
                  ? ` • Băng thông ước tính: ~${netInfo.downlinkMbps} Mbps`
                  : ""}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {([20, 50] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  disabled={pingRunning}
                  onClick={() => setPacketCount(cnt)}
                  className={`rounded-xl px-3 py-1.5 font-hud text-xs font-bold cursor-pointer ${
                    packetCount === cnt
                      ? "liquid-glass-pill-active text-[var(--cyan)]"
                      : "liquid-glass-pill text-[var(--muted)]"
                  }`}
                >
                  {cnt} gói
                </button>
              ))}
              <button
                type="button"
                disabled={pingRunning}
                onClick={runPingTest}
                className="hud-btn-cyan hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                {pingRunning
                  ? `Đang đo (${pings.length}/${packetCount})...`
                  : `Chạy Test Wi-Fi`}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="liquid-glass rounded-xl p-3">
              <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                Ping Trung Bình
              </div>
              <div className="text-xl font-extrabold font-hud text-[var(--cyan)]">
                {avgPing !== null ? `${avgPing} ms` : "—"}
              </div>
            </div>
            <div className="liquid-glass rounded-xl p-3">
              <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                Min / Max Ping
              </div>
              <div className="text-base font-extrabold font-hud text-[var(--text)] mt-1">
                {minPing !== null && maxPing !== null
                  ? `${minPing} / ${maxPing} ms`
                  : "—"}
              </div>
            </div>
            <div className="liquid-glass rounded-xl p-3">
              <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                Jitter (Dao động)
              </div>
              <div className="text-xl font-extrabold font-hud text-emerald-300">
                {jitterMs !== null ? `${jitterMs} ms` : "—"}
              </div>
            </div>
            <div className="liquid-glass rounded-xl p-3">
              <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                Rớt gói (Loss)
              </div>
              <div
                className={`text-xl font-extrabold font-hud ${
                  lossCount > 0 ? "text-rose-400" : "text-emerald-300"
                }`}
              >
                {pings.length > 0 ? `${lossCount}/${pings.length}` : "—"}
              </div>
            </div>
          </div>

          {pings.length > 0 && (
            <div className="liquid-glass rounded-xl p-3.5 space-y-2">
              <div className="flex items-end gap-1 h-24">
                {pings.map((p) => {
                  const hPct =
                    p.ms === null
                      ? 100
                      : Math.min(100, Math.max(12, Math.round((p.ms / 150) * 100)));
                  const color =
                    p.ms === null
                      ? "bg-rose-500"
                      : p.ms < 40
                        ? "bg-emerald-400"
                        : p.ms < 90
                          ? "bg-amber-400"
                          : "bg-rose-400";
                  return (
                    <div
                      key={p.idx}
                      className="flex-1 flex flex-col items-center justify-end h-full"
                      title={`Gói #${p.idx}: ${p.ms !== null ? `${p.ms}ms` : "Timeout"}`}
                    >
                      <div
                        className={`w-full rounded-t ${color} transition-all`}
                        style={{ height: `${hPct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between text-[10px] font-hud text-[var(--muted)]">
                <span>Gói #1</span>
                <span>Cột xanh đều nhau = Wi-Fi ổn định, không chập chờn</span>
                <span>Gói #{pings.length}</span>
              </div>
            </div>
          )}
        </section>

        {/* Section 2: Bluetooth */}
        <section className="hud-frame hud-chamfer p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-hud text-sm font-bold text-purple-300 flex items-center gap-2">
                <Bluetooth className="h-4 w-4" />
                2. Kiểm Tra Card Bluetooth (Quét Thiết Bị Xung Quanh)
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Mở bộ quét Bluetooth của trình duyệt (Chrome / Edge) để kiểm tra xem laptop có nhận adapter Bluetooth và dò được loa, tai nghe, điện thoại xung quanh không.
              </p>
            </div>

            <button
              type="button"
              disabled={btScanning || btSupported === false}
              onClick={scanBluetooth}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              {btScanning ? "Đang mở bộ quét..." : "Quét thiết bị Bluetooth"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="liquid-glass rounded-xl p-3.5 flex items-center justify-between">
              <span className="text-[var(--muted)]">Hỗ trợ Web Bluetooth:</span>
              <strong
                className={`font-hud ${
                  btSupported ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {btSupported === null
                  ? "Đang kiểm tra..."
                  : btSupported
                    ? "Có hỗ trợ"
                    : "Không hỗ trợ (Hãy dùng Chrome/Edge)"}
              </strong>
            </div>
            <div className="liquid-glass rounded-xl p-3.5 flex items-center justify-between">
              <span className="text-[var(--muted)]">Adapter Bluetooth trên máy:</span>
              <strong
                className={`font-hud ${
                  btAvailable === true
                    ? "text-emerald-300"
                    : btAvailable === false
                      ? "text-rose-300"
                      : "text-[var(--amber)]"
                }`}
              >
                {btAvailable === true
                  ? "Đã bật & Sẵn sàng"
                  : btAvailable === false
                    ? "Đang tắt hoặc thiếu driver"
                    : "Bấm Quét để kiểm tra"}
              </strong>
            </div>
          </div>

          {btError && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2.5 text-xs text-[var(--amber)]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{btError}</span>
            </div>
          )}

          {btDevices.length > 0 ? (
            <div className="space-y-2">
              <div className="text-xs font-hud font-bold text-emerald-300">
                Thiết bị Bluetooth đã xác nhận kết nối:
              </div>
              {btDevices.map((dev) => (
                <div
                  key={dev.id}
                  className="liquid-glass rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <strong className="text-[var(--text)]">{dev.name}</strong>
                    <span className="text-[11px] text-[var(--muted)]">
                      ({dev.scannedAt})
                    </span>
                  </div>
                  <span className="font-hud text-[11px] text-[var(--cyan)]">
                    {dev.gattConnected
                      ? "GATT Kết nối thành công"
                      : "Đã nhận diện thiết bị"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-[var(--cyan)]" />
              <span>
                Bấm <strong>Quét thiết bị Bluetooth</strong>, bật Bluetooth trên điện thoại hoặc tai nghe gần laptop và chọn thiết bị trong hộp thoại để xác nhận khả năng thu/phát.
              </span>
            </div>
          )}
        </section>
      </div>
    </DiagnosticShell>
  );
}
