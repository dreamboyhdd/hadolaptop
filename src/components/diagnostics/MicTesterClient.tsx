"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Circle,
  Download,
  Mic,
  MicOff,
  Play,
  Square,
} from "lucide-react";
import { DiagnosticShell } from "./DiagnosticShell";

export function MicTesterClient() {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [noiseSuppression, setNoiseSuppression] = useState(false);
  const [echoCancellation, setEchoCancellation] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [levelPct, setLevelPct] = useState(0);
  const [peakPct, setPeakPct] = useState(0);
  const [dbValue, setDbValue] = useState(-60);

  // Recording state
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number>(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const stopMic = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setRunning(false);
    setRecording(false);
    setLevelPct(0);
    setDbValue(-60);
  }, []);

  const refreshDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const list = await navigator.mediaDevices.enumerateDevices();
      const mics = list.filter((d) => d.kind === "audioinput");
      setDevices(mics);
      if (mics.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(mics[0].deviceId);
      }
    } catch {
      // Ignore
    }
  }, [selectedDeviceId]);

  const startMic = useCallback(
    async (deviceId?: string) => {
      setError(null);
      stopMic();
      setPeakPct(0);

      if (!navigator.mediaDevices?.getUserMedia) {
        setError(
          "Trình duyệt không hỗ trợ truy cập Micro (cần chạy trên HTTPS hoặc localhost)."
        );
        return;
      }

      try {
        const targetId = deviceId ?? selectedDeviceId;
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: targetId ? { exact: targetId } : undefined,
            noiseSuppression,
            echoCancellation,
            autoGainControl: false,
          },
          video: false,
        });

        streamRef.current = stream;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;

        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);
        analyserRef.current = analyser;

        setRunning(true);
        await refreshDevices();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (/NotAllowedError|Permission/i.test(msg)) {
          setError(
            "Bạn đã từ chối quyền Micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ trình duyệt để cấp quyền."
          );
        } else if (/NotFoundError/i.test(msg)) {
          setError("Không tìm thấy thiết bị Micro nào trên máy tính này.");
        } else {
          setError(`Không thể bật Micro: ${msg || "Lỗi không xác định"}`);
        }
      }
    },
    [selectedDeviceId, noiseSuppression, echoCancellation, stopMic, refreshDevices]
  );

  useEffect(() => {
    refreshDevices();
    return () => {
      stopMic();
    };
  }, [refreshDevices, stopMic]);

  // Waveform + dB animation loop
  useEffect(() => {
    if (!running || !analyserRef.current) return;
    const analyser = analyserRef.current;
    const dataArray = new Uint8Array(analyser.fftSize);

    const draw = () => {
      analyser.getByteTimeDomainData(dataArray);

      // Compute RMS -> dB
      let sumSq = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const norm = (dataArray[i] - 128) / 128;
        sumSq += norm * norm;
      }
      const rms = Math.sqrt(sumSq / dataArray.length);
      const db = rms > 0.0001 ? Math.max(-60, Math.round(20 * Math.log10(rms))) : -60;
      const pct = Math.min(100, Math.max(0, Math.round(((db + 60) / 60) * 100)));

      setDbValue(db);
      setLevelPct(pct);
      setPeakPct((p) => Math.max(p, pct));

      // Draw waveform
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = "#060b16";
          ctx.fillRect(0, 0, w, h);

          // Center hairline
          ctx.strokeStyle = "rgba(148,163,184,0.18)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
          ctx.stroke();

          ctx.strokeStyle = pct > 82 ? "#fb7185" : pct > 50 ? "#f7c34f" : "#22d3ee";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          const slice = w / dataArray.length;
          let x = 0;
          for (let i = 0; i < dataArray.length; i++) {
            const v = dataArray[i] / 128;
            const y = (v * h) / 2;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            x += slice;
          }
          ctx.stroke();
        }
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running]);

  // Recording timer
  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setRecordSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  const startRecording = () => {
    if (!streamRef.current || typeof MediaRecorder === "undefined") {
      setError("Trình duyệt không hỗ trợ ghi âm MediaRecorder.");
      return;
    }
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }
    chunksRef.current = [];
    const rec = new MediaRecorder(streamRef.current);
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
      setRecordedUrl(URL.createObjectURL(blob));
      setRecording(false);
    };
    recorderRef.current = rec;
    setRecordSec(0);
    setRecording(true);
    rec.start();
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  };

  return (
    <DiagnosticShell
      toolId="micro"
      title="Kiểm Tra Micro Laptop (Sóng Âm & Ghi Âm Nghe Lại)"
      subtitle="Nói thử vào micro để kiểm tra độ nhạy sóng âm (dB), sau đó bấm Ghi âm & Nghe lại ngay để phát hiện tiếng rè, sôi nền hoặc lẫn tiếng quạt tản nhiệt."
    >
      <div className="space-y-4">
        {/* Controls */}
        <section className="hud-frame hud-chamfer p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {!running ? (
              <button
                type="button"
                onClick={() => startMic()}
                className="hud-btn-cyan hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2 font-hud text-xs font-bold cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                Bật Micro
              </button>
            ) : (
              <button
                type="button"
                onClick={stopMic}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-400/60 bg-rose-500/20 px-4 py-2 font-hud text-xs font-bold text-rose-200 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5" />
                Tắt Micro
              </button>
            )}

            {devices.length > 0 && (
              <select
                value={selectedDeviceId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedDeviceId(id);
                  if (running) startMic(id);
                }}
                aria-label="Chọn nguồn micro"
                className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)] max-w-[260px]"
              >
                {devices.map((d, idx) => (
                  <option key={d.deviceId || idx} value={d.deviceId}>
                    {d.label || `Micro #${idx + 1}`}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--text)]">
              <input
                type="checkbox"
                checked={noiseSuppression}
                onChange={(e) => setNoiseSuppression(e.target.checked)}
                className="accent-cyan-400"
              />
              Lọc ồn (Noise Suppression)
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--text)]">
              <input
                type="checkbox"
                checked={echoCancellation}
                onChange={(e) => setEchoCancellation(e.target.checked)}
                className="accent-cyan-400"
              />
              Khử vang (Echo)
            </label>
          </div>
        </section>

        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-rose-400/50 bg-rose-500/15 p-4 text-xs sm:text-sm text-rose-200">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Waveform & dB Meter */}
        <section className="hud-frame hud-chamfer p-5 space-y-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="liquid-glass rounded-xl p-3">
              <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                Cường độ hiện tại
              </div>
              <div className="text-xl font-extrabold font-hud text-[var(--cyan)]">
                {dbValue} dB
              </div>
            </div>
            <div className="liquid-glass rounded-xl p-3">
              <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                Độ lớn (%)
              </div>
              <div className="text-xl font-extrabold font-hud text-emerald-300">
                {levelPct}%
              </div>
            </div>
            <div className="liquid-glass rounded-xl p-3">
              <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                Đỉnh âm lượng (Peak)
              </div>
              <div className="text-xl font-extrabold font-hud text-[var(--amber)]">
                {peakPct}%
              </div>
            </div>
          </div>

          {/* Horizontal Level Bar */}
          <div className="h-3 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
            <div
              className="h-full transition-all duration-75 rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500"
              style={{ width: `${levelPct}%` }}
            />
          </div>

          {/* Live Waveform Canvas */}
          <div className="relative h-48 w-full rounded-2xl border border-[var(--border)] bg-[#060b16] overflow-hidden flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={900}
              height={192}
              className={`h-full w-full ${running ? "block" : "hidden"}`}
            />
            {!running && (
              <div className="flex flex-col items-center gap-2 text-center p-4">
                <MicOff className="h-8 w-8 text-[var(--muted)]" />
                <p className="text-xs sm:text-sm text-[var(--muted)]">
                  Bấm <strong>Bật Micro</strong> để xem sóng âm trực tiếp và ghi âm nghe lại
                </p>
              </div>
            )}
          </div>

          {/* Record & Playback Bar */}
          <div className="liquid-glass rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {!recording ? (
                <button
                  type="button"
                  disabled={!running}
                  onClick={startRecording}
                  className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2 font-hud text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  <Circle className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                  Ghi âm thử giọng
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-400 bg-rose-500/25 px-4 py-2 font-hud text-xs font-bold text-rose-200 animate-pulse cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5" />
                  Dừng ghi âm ({recordSec}s)
                </button>
              )}
              <span className="text-xs text-[var(--muted)]">
                <Mic className="inline h-3.5 w-3.5 mr-1 text-[var(--cyan)]" />
                Mẹo: Tắt <em>Lọc ồn</em> khi test để nghe rõ tiếng rè/sôi gốc của micro.
              </span>
            </div>

            {recordedUrl && (
              <div className="flex flex-wrap items-center gap-2">
                <audio controls src={recordedUrl} className="h-9 max-w-[260px]" />
                <a
                  href={recordedUrl}
                  download={`mic-test-${Date.now()}.webm`}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-hud text-xs font-semibold text-[var(--text)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Tải
                </a>
              </div>
            )}
          </div>
        </section>
      </div>
    </DiagnosticShell>
  );
}
