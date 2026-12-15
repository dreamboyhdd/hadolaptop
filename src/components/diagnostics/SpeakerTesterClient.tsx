"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  Music,
  Play,
  Square,
  Upload,
  Volume2,
} from "lucide-react";
import { DiagnosticShell } from "./DiagnosticShell";

type SynthTrackId = "acoustic" | "sub-bass" | "stereo-ping" | "hifi-chords";

interface SynthTrack {
  id: SynthTrackId;
  title: string;
  desc: string;
  badge: string;
}

const SYNTH_TRACKS: SynthTrack[] = [
  {
    id: "acoustic",
    title: "Acoustic Arpeggio (Dải Mid & Treble)",
    desc: "Giai điệu sạch, trong trẻo giúp kiểm tra độ chi tiết loa laptop và tiếng rè ở âm cao.",
    badge: "Mid / High",
  },
  {
    id: "sub-bass",
    title: "Deep Bass Groove (60Hz – 140Hz)",
    desc: "Đánh nhịp trầm sâu liên tục — phát hiện ngay loa bị rè màng hoặc rung vỏ máy.",
    badge: "Bass Test",
  },
  {
    id: "stereo-ping",
    title: "Stereo L ⇄ R Auto-Pan",
    desc: "Âm thanh luân phiên chạy qua loa Trái rồi sang loa Phải giúp kiểm tra cân bằng 2 bên.",
    badge: "Stereo L/R",
  },
  {
    id: "hifi-chords",
    title: "Full-Range Warm Chords",
    desc: "Hợp âm dày phủ rộng toàn dải tần để đánh giá tổng thể âm lượng và độ vang của loa.",
    badge: "Full Range",
  },
];

const FREQ_PRESETS = [
  { label: "Sub-Bass 60Hz", hz: 60 },
  { label: "Bass 120Hz", hz: 120 },
  { label: "Low-Mid 440Hz", hz: 440 },
  { label: "Vocal 1kHz", hz: 1000 },
  { label: "High 4kHz", hz: 4000 },
  { label: "Treble 10kHz", hz: 10000 },
];

export function SpeakerTesterClient() {
  const [volume, setVolume] = useState(0.65);
  const [balance, setBalance] = useState(0); // -1 Left, 0 Center, +1 Right
  const [activeChannel, setActiveChannel] = useState<"left" | "right" | "both" | null>(null);
  const [toneHz, setToneHz] = useState(440);
  const [tonePlaying, setTonePlaying] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [playingTrack, setPlayingTrack] = useState<SynthTrackId | null>(null);
  const [localAudioUrl, setLocalAudioUrl] = useState<string | null>(null);
  const [localAudioName, setLocalAudioName] = useState<string>("");

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const pannerRef = useRef<StereoPannerNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const activeNodesRef = useRef<Set<AudioScheduledSourceNode>>(new Set());
  const localAudioRef = useRef<HTMLAudioElement | null>(null);
  const trackIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);

  const ensureAudioEngine = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      const gain = ctx.createGain();
      const panner = ctx.createStereoPanner();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;

      gain.gain.value = volume;
      panner.pan.value = balance;

      panner.connect(gain);
      gain.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      masterGainRef.current = gain;
      pannerRef.current = panner;
      analyserRef.current = analyser;
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return {
      ctx: audioCtxRef.current,
      panner: pannerRef.current!,
      gain: masterGainRef.current!,
      analyser: analyserRef.current!,
    };
  }, [volume, balance]);

  const channelTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const registerNode = (node: AudioScheduledSourceNode) => {
    activeNodesRef.current.add(node);
    node.onended = () => {
      activeNodesRef.current.delete(node);
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    };
  };

  const stopAllAudio = useCallback(() => {
    if (channelTimeoutRef.current) {
      clearTimeout(channelTimeoutRef.current);
      channelTimeoutRef.current = null;
    }
    activeNodesRef.current.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore
      }
    });
    activeNodesRef.current.clear();

    if (oscRef.current) {
      try {
        oscRef.current.stop();
        oscRef.current.disconnect();
      } catch {
        // Ignore
      }
      oscRef.current = null;
    }
    if (trackIntervalRef.current) {
      clearInterval(trackIntervalRef.current);
      trackIntervalRef.current = null;
    }
    if (localAudioRef.current) {
      localAudioRef.current.pause();
    }
    setTonePlaying(false);
    setSweeping(false);
    setPlayingTrack(null);
    setActiveChannel(null);
  }, []);

  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        volume,
        audioCtxRef.current.currentTime,
        0.02
      );
    }
  }, [volume]);

  useEffect(() => {
    if (pannerRef.current && audioCtxRef.current) {
      pannerRef.current.pan.setTargetAtTime(
        balance,
        audioCtxRef.current.currentTime,
        0.02
      );
    }
  }, [balance]);

  useEffect(() => {
    return () => {
      stopAllAudio();
      cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopAllAudio]);

  // Spectrum Visualizer Loop
  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      const analyser = analyserRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.fillStyle = "#060b16";
          ctx.fillRect(0, 0, w, h);

          if (analyser) {
            const buf = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteFrequencyData(buf);
            const barW = w / buf.length;
            for (let i = 0; i < buf.length; i++) {
              const barH = (buf[i] / 255) * (h - 10);
              ctx.fillStyle =
                i < buf.length * 0.3
                  ? "#22d3ee"
                  : i < buf.length * 0.7
                    ? "#34d399"
                    : "#f7c34f";
              ctx.fillRect(i * barW + 1, h - barH, Math.max(2, barW - 2), barH);
            }
          }
        }
      }
      rafRef.current = requestAnimationFrame(draw);
    };
    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const playChannelTest = (side: "left" | "right" | "both") => {
    stopAllAudio();
    const { ctx, panner } = ensureAudioEngine();
    const panVal = side === "left" ? -1 : side === "right" ? 1 : 0;
    setBalance(panVal);
    panner.pan.setValueAtTime(panVal, ctx.currentTime);
    setActiveChannel(side);

    // 12-note extended melody (~4.6 seconds) so user has plenty of time to inspect L/R clarity and volume
    const notes =
      side === "left"
        ? [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23, 440.0, 523.25, 440.0, 392.0]
        : side === "right"
          ? [293.66, 369.99, 440.0, 587.33, 440.0, 369.99, 329.63, 415.3, 493.88, 587.33, 493.88, 440.0]
          : [261.63, 329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 329.63, 261.63, 329.63, 392.0, 523.25];

    const stepSec = 0.36;
    notes.forEach((freq, idx) => {
      const startAt = ctx.currentTime + idx * stepSec;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, startAt);
      env.gain.setValueAtTime(0.001, startAt);
      env.gain.exponentialRampToValueAtTime(0.45, startAt + 0.04);
      env.gain.exponentialRampToValueAtTime(0.001, startAt + stepSec + 0.08);
      osc.connect(env);
      env.connect(panner);
      registerNode(osc);
      osc.start(startAt);
      osc.stop(startAt + stepSec + 0.1);
    });

    channelTimeoutRef.current = setTimeout(() => {
      setActiveChannel((cur) => (cur === side ? null : cur));
    }, notes.length * stepSec * 1000 + 150);
  };

  const toggleTone = (hz = toneHz) => {
    if (tonePlaying && hz === toneHz) {
      stopAllAudio();
      return;
    }
    stopAllAudio();
    const { ctx, panner } = ensureAudioEngine();
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(hz, ctx.currentTime);
    osc.connect(panner);
    registerNode(osc);
    osc.start();
    oscRef.current = osc;
    setToneHz(hz);
    setTonePlaying(true);
  };

  const startFrequencySweep = () => {
    stopAllAudio();
    const { ctx, panner } = ensureAudioEngine();
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(40, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(16000, ctx.currentTime + 8);
    osc.connect(panner);
    registerNode(osc);
    osc.start();
    osc.stop(ctx.currentTime + 8.1);
    oscRef.current = osc;
    setSweeping(true);
    osc.onended = () => {
      activeNodesRef.current.delete(osc);
      setSweeping(false);
      oscRef.current = null;
    };
  };

  const playSynthTrack = (trackId: SynthTrackId) => {
    if (playingTrack === trackId) {
      stopAllAudio();
      return;
    }
    stopAllAudio();
    const { ctx, panner } = ensureAudioEngine();
    setPlayingTrack(trackId);

    let step = 0;
    const triggerNote = (
      freq: number,
      duration: number,
      type: OscillatorType = "triangle",
      gainLevel = 0.28,
      panOverride?: number
    ) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const localPan = ctx.createStereoPanner();
      localPan.pan.value = panOverride !== undefined ? panOverride : 0;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      env.gain.setValueAtTime(0.001, ctx.currentTime);
      env.gain.exponentialRampToValueAtTime(gainLevel, ctx.currentTime + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(env);
      env.connect(localPan);
      localPan.connect(panner);
      registerNode(osc);
      osc.start();
      osc.stop(ctx.currentTime + duration + 0.02);
    };

    const tick = () => {
      if (trackId === "acoustic") {
        const seq = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23, 440.0, 587.33, 440.0, 349.23];
        triggerNote(seq[step % seq.length], 0.36, "triangle", 0.3);
        if (step % 4 === 0) triggerNote(seq[step % seq.length] / 2, 0.55, "sine", 0.22);
      } else if (trackId === "sub-bass") {
        const bassSeq = [65.41, 65.41, 73.42, 82.41, 98.0, 82.41, 73.42, 55.0];
        triggerNote(bassSeq[step % bassSeq.length], 0.42, "sine", 0.52);
        if (step % 2 === 0) triggerNote(bassSeq[step % bassSeq.length] * 2, 0.2, "triangle", 0.16);
      } else if (trackId === "stereo-ping") {
        const isLeft = step % 2 === 0;
        setBalance(isLeft ? -1 : 1);
        triggerNote(isLeft ? 392 : 523.25, 0.38, "sine", 0.35, isLeft ? -1 : 1);
      } else if (trackId === "hifi-chords") {
        const chords = [
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 349.23],
          [196.0, 246.94, 293.66, 392.0],
        ];
        const ch = chords[step % chords.length];
        ch.forEach((f) => triggerNote(f, 0.9, "triangle", 0.15));
      }
      step += 1;
    };

    tick();
    trackIntervalRef.current = setInterval(
      tick,
      trackId === "hifi-chords" ? 950 : trackId === "stereo-ping" ? 550 : 280
    );
  };

  const handleLocalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
    setLocalAudioUrl(URL.createObjectURL(file));
    setLocalAudioName(file.name);
  };

  return (
    <DiagnosticShell
      toolId="loa"
      title="Kiểm Tra Loa Trái / Phải & Nhạc Test Không Quảng Cáo"
      subtitle="Kiểm tra riêng từng bên loa (L/R), quét dải tần 40Hz–16kHz để soi rè màng loa và nghe nhạc test tổng hợp sạch 100% không quảng cáo."
    >
      <div className="space-y-5">
        {/* Top: Stereo L / R / Both + Balance & Volume */}
        <section className="hud-frame hud-chamfer p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-hud text-sm font-bold text-[var(--cyan)] flex items-center gap-2">
              <Volume2 className="h-4 w-4" />
              1. Kiểm tra Kênh Loa Trái / Phải (Stereo)
            </h2>
            <button
              type="button"
              onClick={stopAllAudio}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-1.5 font-hud text-xs font-bold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
            >
              <Square className="h-3.5 w-3.5" />
              Dừng tất cả âm thanh
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => playChannelTest("left")}
              className={`rounded-2xl border p-5 text-center transition-all cursor-pointer ${
                activeChannel === "left"
                  ? "border-cyan-300 bg-cyan-400/25 shadow-[0_0_24px_rgba(34,211,238,0.4)]"
                  : "liquid-glass hover:border-[var(--cyan)]"
              }`}
            >
              <div className="font-hud text-2xl font-extrabold text-[var(--cyan)]">
                ◀ LEFT
              </div>
              <div className="mt-1 text-xs text-[var(--muted)]">
                Phát riêng loa Trái
              </div>
            </button>

            <button
              type="button"
              onClick={() => playChannelTest("both")}
              className={`rounded-2xl border p-5 text-center transition-all cursor-pointer ${
                activeChannel === "both"
                  ? "border-emerald-300 bg-emerald-400/25 shadow-[0_0_24px_rgba(16,185,129,0.4)]"
                  : "liquid-glass hover:border-emerald-400"
              }`}
            >
              <div className="font-hud text-2xl font-extrabold text-emerald-300">
                ◀ STEREO ▶
              </div>
              <div className="mt-1 text-xs text-[var(--muted)]">
                Phát đều cả 2 loa
              </div>
            </button>

            <button
              type="button"
              onClick={() => playChannelTest("right")}
              className={`rounded-2xl border p-5 text-center transition-all cursor-pointer ${
                activeChannel === "right"
                  ? "border-amber-300 bg-amber-400/25 shadow-[0_0_24px_rgba(245,158,11,0.4)]"
                  : "liquid-glass hover:border-[var(--amber)]"
              }`}
            >
              <div className="font-hud text-2xl font-extrabold text-[var(--amber)]">
                RIGHT ▶
              </div>
              <div className="mt-1 text-xs text-[var(--muted)]">
                Phát riêng loa Phải
              </div>
            </button>
          </div>

          {/* Volume + L-R Balance Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="liquid-glass rounded-xl p-3.5 space-y-2">
              <div className="flex justify-between font-hud">
                <span className="text-[var(--muted)]">Âm lượng (Volume)</span>
                <strong className="text-[var(--cyan)]">
                  {Math.round(volume * 100)}%
                </strong>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </label>

            <div className="liquid-glass rounded-xl p-3.5 space-y-2.5">
              <div className="flex justify-between font-hud">
                <span className="text-[var(--muted)]">Cân bằng Trái / Phải</span>
                <strong
                  className={
                    balance < -0.05
                      ? "text-[var(--cyan)]"
                      : balance > 0.05
                        ? "text-[var(--amber)]"
                        : "text-emerald-300"
                  }
                >
                  {balance < -0.05
                    ? `◀ Trái ${Math.round(Math.abs(balance) * 100)}%`
                    : balance > 0.05
                      ? `Phải ${Math.round(balance * 100)}% ▶`
                      : "Giữa (Cân bằng 50/50)"}
                </strong>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setBalance(-1)}
                  className={`rounded-md px-1.5 py-0.5 font-hud text-[10px] font-bold cursor-pointer ${
                    balance <= -0.95
                      ? "bg-cyan-400 text-slate-950"
                      : "bg-[var(--surface-2)] text-[var(--cyan)] hover:bg-cyan-500/20"
                  }`}
                  title="Dồn 100% sang loa Trái"
                >
                  L
                </button>

                <div className="relative flex-1 h-6 flex items-center">
                  {/* Track */}
                  <div className="relative h-2 w-full rounded-full bg-[var(--surface-2)] overflow-hidden">
                    {/* Center tick */}
                    <div className="absolute left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2 bg-white/40 z-10" />
                    {/* Left fill from center */}
                    {balance < 0 && (
                      <div
                        className="absolute top-0 bottom-0 bg-cyan-400 rounded-l-full"
                        style={{
                          right: "50%",
                          width: `${Math.abs(balance) * 50}%`,
                        }}
                      />
                    )}
                    {/* Right fill from center */}
                    {balance > 0 && (
                      <div
                        className="absolute top-0 bottom-0 bg-amber-400 rounded-r-full"
                        style={{
                          left: "50%",
                          width: `${balance * 50}%`,
                        }}
                      />
                    )}
                  </div>

                  {/* Thumb indicator */}
                  <div
                    className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-4 rounded-full border-2 border-slate-950 shadow ${
                      balance < -0.05
                        ? "bg-cyan-400"
                        : balance > 0.05
                          ? "bg-amber-400"
                          : "bg-emerald-400"
                    }`}
                    style={{ left: `${((balance + 1) / 2) * 100}%` }}
                  />

                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.1}
                    value={balance}
                    onChange={(e) => setBalance(Number(e.target.value))}
                    aria-label="Cân bằng loa Trái Phải"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setBalance(0)}
                  className={`rounded-md px-1.5 py-0.5 font-hud text-[10px] font-bold cursor-pointer ${
                    Math.abs(balance) < 0.05
                      ? "bg-emerald-400 text-slate-950"
                      : "bg-[var(--surface-2)] text-[var(--muted)] hover:text-emerald-300"
                  }`}
                  title="Đặt lại về giữa"
                >
                  C
                </button>

                <button
                  type="button"
                  onClick={() => setBalance(1)}
                  className={`rounded-md px-1.5 py-0.5 font-hud text-[10px] font-bold cursor-pointer ${
                    balance >= 0.95
                      ? "bg-amber-400 text-slate-950"
                      : "bg-[var(--surface-2)] text-[var(--amber)] hover:bg-amber-500/20"
                  }`}
                  title="Dồn 100% sang loa Phải"
                >
                  R
                </button>
              </div>
            </div>
          </div>

          {/* Live Spectrum Visualizer */}
          <div className="h-28 w-full rounded-2xl border border-[var(--border)] bg-[#060b16] overflow-hidden">
            <canvas ref={canvasRef} width={900} height={112} className="h-full w-full" />
          </div>
        </section>

        {/* Middle: Frequency Sweep & Buzz Test */}
        <section className="hud-frame hud-chamfer p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-2">
                <Activity className="h-4 w-4" />
                2. Quét Dải Tần &amp; Kiểm Tra Rè Màng Loa
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Bấm từng mức tần số hoặc chạy Quét liên tục 40Hz → 16kHz (8 giây) để phát hiện tiếng rè ở âm trầm/cao.
              </p>
            </div>
            <button
              type="button"
              onClick={sweeping ? stopAllAudio : startFrequencySweep}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold cursor-pointer"
            >
              {sweeping ? (
                <>
                  <Square className="h-3.5 w-3.5" /> Đang quét (Dừng)
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" /> Quét tần số 40Hz → 16kHz
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {FREQ_PRESETS.map((preset) => {
              const active = tonePlaying && toneHz === preset.hz;
              return (
                <button
                  key={preset.hz}
                  type="button"
                  onClick={() => toggleTone(preset.hz)}
                  className={`rounded-xl px-3.5 py-2 font-hud text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.5)]"
                      : "liquid-glass-pill text-[var(--text)] hover:text-[var(--cyan)]"
                  }`}
                >
                  {active ? "■ " : "▶ "}
                  {preset.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Bottom: Ad-Free Music Test + Local MP3/WAV Player */}
        <section className="hud-frame hud-chamfer p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-hud text-sm font-bold text-[var(--teal)] flex items-center gap-2">
                <Music className="h-4 w-4" />
                3. Nhạc Test Loa Không Quảng Cáo 100%
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Tạo âm thanh trực tiếp bằng Web Audio API — phát tức thì, không quảng cáo, không phụ thuộc YouTube.
              </p>
            </div>

            <label className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-hud text-xs font-semibold text-[var(--text)] hover:text-[var(--cyan)] cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              Mở file MP3/WAV từ máy
              <input
                type="file"
                accept="audio/*"
                onChange={handleLocalFile}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SYNTH_TRACKS.map((track) => {
              const isPlaying = playingTrack === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => playSynthTrack(track.id)}
                  className={`rounded-2xl border p-4 text-left flex items-start justify-between gap-3 transition-all cursor-pointer ${
                    isPlaying
                      ? "border-emerald-400 bg-emerald-500/15 shadow-[0_0_18px_rgba(16,185,129,0.25)]"
                      : "liquid-glass hover:border-[var(--cyan)]"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[var(--text)]">
                        {track.title}
                      </span>
                      <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 font-hud text-[10px] text-[var(--cyan)]">
                        {track.badge}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--muted)]">{track.desc}</p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--cyan)]">
                    {isPlaying ? (
                      <Square className="h-4 w-4 text-rose-400" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {localAudioUrl && (
            <div className="liquid-glass rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                <span className="text-[var(--muted)]">Đang mở file từ máy: </span>
                <strong className="text-[var(--text)]">{localAudioName}</strong>
              </div>
              <audio ref={localAudioRef} controls src={localAudioUrl} className="h-9 w-full sm:w-80" />
            </div>
          )}
        </section>
      </div>
    </DiagnosticShell>
  );
}
