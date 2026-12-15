"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Download,
  FlipHorizontal2,
  Grid3X3,
  Maximize2,
  Play,
  Square,
} from "lucide-react";
import { DiagnosticShell } from "./DiagnosticShell";

export function CameraTesterClient() {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mirror, setMirror] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [resolution, setResolution] = useState<string>("—");
  const [measuredFps, setMeasuredFps] = useState<number>(0);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setRunning(false);
    setMeasuredFps(0);
    setResolution("—");
  }, []);

  const refreshDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const list = await navigator.mediaDevices.enumerateDevices();
      const cams = list.filter((d) => d.kind === "videoinput");
      setDevices(cams);
      if (cams.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(cams[0].deviceId);
      }
    } catch {
      // Ignore
    }
  }, [selectedDeviceId]);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      setError(null);
      stopCamera();

      if (!navigator.mediaDevices?.getUserMedia) {
        setError(
          "Trình duyệt không hỗ trợ truy cập Camera (cần chạy trên HTTPS hoặc localhost)."
        );
        return;
      }

      try {
        const targetId = deviceId ?? selectedDeviceId;
        const stream = await navigator.mediaDevices.getUserMedia({
          video: targetId
            ? {
                deviceId: { exact: targetId },
                width: { ideal: 1920 },
                height: { ideal: 1080 },
              }
            : { width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setRunning(true);
        await refreshDevices();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (/NotAllowedError|Permission/i.test(msg)) {
          setError(
            "Bạn đã từ chối quyền truy cập Camera. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ trình duyệt để cấp quyền."
          );
        } else if (/NotFoundError/i.test(msg)) {
          setError("Không tìm thấy thiết bị Camera nào trên máy tính này.");
        } else if (/NotReadableError/i.test(msg)) {
          setError(
            "Camera đang được ứng dụng khác sử dụng (Zoom, Teams, Zalo...) hoặc công tắc che cam đang khóa."
          );
        } else {
          setError(`Không thể mở Camera: ${msg || "Lỗi không xác định"}`);
        }
      }
    },
    [selectedDeviceId, stopCamera, refreshDevices]
  );

  useEffect(() => {
    refreshDevices();
    return () => stopCamera();
  }, [refreshDevices, stopCamera]);

  // Measure actual video resolution & FPS
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let frameCount = 0;
    let lastTime = performance.now();
    let lastVideoTime = -1;

    const loop = (now: number) => {
      const video = videoRef.current;
      if (video && video.videoWidth > 0) {
        setResolution(`${video.videoWidth} × ${video.videoHeight}`);
        if (video.currentTime !== lastVideoTime) {
          frameCount += 1;
          lastVideoTime = video.currentTime;
        }
      }
      if (now - lastTime >= 1000) {
        setMeasuredFps(frameCount);
        frameCount = 0;
        lastTime = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  const captureSnapshot = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (mirror) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setSnapshotUrl(canvas.toDataURL("image/png"));
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && stageRef.current) {
        await stageRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore
    }
  };

  return (
    <DiagnosticShell
      toolId="camera"
      title="Kiểm Tra Camera / Webcam Laptop"
      subtitle="Kiểm tra độ nét ống kính, ánh sáng, độ phân giải thực, FPS và chuyển đổi giữa nhiều camera trên máy. Dữ liệu hình ảnh xử lý 100% cục bộ trên trình duyệt, không gửi lên máy chủ."
    >
      <div className="space-y-4">
        {/* Controls */}
        <section className="hud-frame hud-chamfer p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {!running ? (
              <button
                type="button"
                onClick={() => startCamera()}
                className="hud-btn-cyan hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2 font-hud text-xs font-bold cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                Bật Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-400/60 bg-rose-500/20 px-4 py-2 font-hud text-xs font-bold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5" />
                Tắt Camera
              </button>
            )}

            {devices.length > 0 && (
              <select
                value={selectedDeviceId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedDeviceId(id);
                  if (running) startCamera(id);
                }}
                aria-label="Chọn thiết bị camera"
                className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)] max-w-[260px]"
              >
                {devices.map((d, idx) => (
                  <option key={d.deviceId || idx} value={d.deviceId}>
                    {d.label || `Camera #${idx + 1}`}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMirror((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-hud text-xs font-semibold cursor-pointer ${
                mirror
                  ? "liquid-glass-pill-active text-[var(--cyan)]"
                  : "liquid-glass-pill text-[var(--muted)]"
              }`}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              Lật gương
            </button>
            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-hud text-xs font-semibold cursor-pointer ${
                showGrid
                  ? "liquid-glass-pill-active text-[var(--cyan)]"
                  : "liquid-glass-pill text-[var(--muted)]"
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              Lưới căn góc
            </button>
            <button
              type="button"
              onClick={captureSnapshot}
              disabled={!running}
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-hud text-xs font-semibold text-[var(--text)] disabled:opacity-40 cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5 text-[var(--amber)]" />
              Chụp ảnh test
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              disabled={!running}
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-hud text-xs font-semibold text-[var(--text)] disabled:opacity-40 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Toàn màn hình
            </button>
          </div>
        </section>

        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-rose-400/50 bg-rose-500/15 p-4 text-xs sm:text-sm text-rose-200">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Viewport */}
        <section
          ref={stageRef}
          className="hud-frame hud-chamfer relative aspect-video w-full overflow-hidden bg-slate-950 flex items-center justify-center"
        >
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-full w-full object-contain ${
              mirror ? "scale-x-[-1]" : ""
            } ${running ? "block" : "hidden"}`}
          />

          {!running && (
            <div className="flex flex-col items-center gap-3 p-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-cyan-400/40 bg-cyan-500/10 text-[var(--cyan)]">
                <CameraOff className="h-7 w-7" />
              </div>
              <p className="text-sm font-bold text-[var(--text)]">
                Camera chưa bật
              </p>
              <p className="max-w-md text-xs text-[var(--muted)]">
                Bấm nút <strong>Bật Camera</strong> bên dưới và chọn{" "}
                <strong>Cho phép (Allow)</strong> khi trình duyệt hỏi quyền truy cập.
              </p>
              <button
                type="button"
                onClick={() => startCamera()}
                className="hud-btn-cyan hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs font-bold cursor-pointer"
              >
                <Play className="h-4 w-4" />
                Bật Camera ngay
              </button>
            </div>
          )}

          {/* Rule-of-thirds Grid */}
          {running && showGrid && (
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/25" />
              ))}
            </div>
          )}

          {/* Live HUD Badges */}
          {running && (
            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-black/70 px-2.5 py-1 font-hud text-xs font-bold text-emerald-300 backdrop-blur">
                ● LIVE • {resolution}
              </span>
              <span className="rounded-lg bg-black/70 px-2.5 py-1 font-hud text-xs font-bold text-cyan-300 backdrop-blur">
                {measuredFps} FPS
              </span>
            </div>
          )}
        </section>

        {/* Snapshot Preview */}
        {snapshotUrl && (
          <section className="hud-frame hud-chamfer p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-hud text-xs sm:text-sm font-bold text-[var(--amber)]">
                Ảnh chụp test mới nhất
              </h2>
              <a
                href={snapshotUrl}
                download={`camera-test-${Date.now()}.png`}
                className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3 py-1.5 font-hud text-xs font-bold"
              >
                <Download className="h-3.5 w-3.5" />
                Tải ảnh PNG
              </a>
            </div>
            <img
              src={snapshotUrl}
              alt="Ảnh chụp test webcam"
              className="max-h-72 rounded-xl border border-[var(--border)] object-contain"
            />
          </section>
        )}
      </div>
    </DiagnosticShell>
  );
}
