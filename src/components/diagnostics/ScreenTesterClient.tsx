"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Eraser,
  EyeOff,
  Fingerprint,
  Grid3X3,
  Maximize2,
  Monitor,
  Play,
  Square,
  X,
} from "lucide-react";
import { DiagnosticShell } from "./DiagnosticShell";

type ScreenTab = "display" | "touch";
type DisplayMode =
  | "dead-pixel"
  | "bleed"
  | "uniformity"
  | "gradient"
  | "sharpness"
  | "ghosting";

const PIXEL_COLORS = [
  { name: "Đen (Soi điểm sáng / hở sáng)", hex: "#000000", dark: true },
  { name: "Trắng (Soi điểm chết đen / ố vàng)", hex: "#FFFFFF", dark: false },
  { name: "Xám đậm (Soi hở sáng / loang tối)", hex: "#333333", dark: true },
  { name: "Xám nhạt (Soi ám màu / điểm mờ)", hex: "#CCCCCC", dark: false },
  { name: "Đỏ thuần (Red)", hex: "#FF0000", dark: true },
  { name: "Xanh lá thuần (Green)", hex: "#00FF00", dark: false },
  { name: "Xanh dương thuần (Blue)", hex: "#0000FF", dark: true },
  { name: "Vàng (Yellow)", hex: "#FFFF00", dark: false },
  { name: "Xanh ngọc (Cyan)", hex: "#00FFFF", dark: false },
  { name: "Tím (Magenta)", hex: "#FF00FF", dark: true },
];

const UNIFORMITY_GRAYS = [
  { name: "Xám 5% (Soi hở sáng / OLED banding)", hex: "#0D0D0D" },
  { name: "Xám 10%", hex: "#1A1A1A" },
  { name: "Xám 25%", hex: "#404040" },
  { name: "Xám 50% (Soi ám màu / loang sáng)", hex: "#808080" },
  { name: "Xám 75%", hex: "#BFBFBF" },
  { name: "Xám 90%", hex: "#E5E5E5" },
];

const TOUCH_PALETTE = [
  "#22d3ee",
  "#f43f5e",
  "#10b981",
  "#f59e0b",
  "#a855f7",
  "#ec4899",
  "#3b82f6",
  "#84cc16",
  "#fb923c",
  "#14b8a6",
];

export function ScreenTesterClient() {
  const [activeTab, setActiveTab] = useState<ScreenTab>("display");
  const [measuredHz, setMeasuredHz] = useState<number | null>(null);
  const [screenInfo, setScreenInfo] = useState({
    res: "—",
    dpr: 1,
    depth: 24,
    p3: false,
    hdr: false,
    maxTouch: 0,
  });

  // Fullscreen display test state
  const [fsOpen, setFsOpen] = useState(false);
  const [mode, setMode] = useState<DisplayMode>("dead-pixel");
  const [stepIdx, setStepIdx] = useState(0);
  const [customColor, setCustomColor] = useState("#00b4d8");
  const [autoCycle, setAutoCycle] = useState(false);
  const [autoMs, setAutoMs] = useState(2000);
  const [hideHud, setHideHud] = useState(false);
  const fsRef = useRef<HTMLDivElement | null>(null);
  const ghostingCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Multi-touch state
  const touchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const touchContainerRef = useRef<HTMLDivElement | null>(null);
  const [showTouchGrid, setShowTouchGrid] = useState(true);
  const [activeTouches, setActiveTouches] = useState(0);
  const [maxTouches, setMaxTouches] = useState(0);
  const activePointersRef = useRef<
    Map<number, { x: number; y: number; color: string }>
  >(new Map());

  // Measure screen specs + Refresh Rate Hz
  useEffect(() => {
    const dpr = Math.round((window.devicePixelRatio || 1) * 100) / 100;
    setScreenInfo({
      res: `${Math.round(window.screen.width * dpr)} × ${Math.round(window.screen.height * dpr)} (CSS ${window.screen.width}×${window.screen.height})`,
      dpr,
      depth: window.screen.colorDepth || 24,
      p3: window.matchMedia?.("(color-gamut: p3)")?.matches || false,
      hdr: window.matchMedia?.("(dynamic-range: high)")?.matches || false,
      maxTouch: navigator.maxTouchPoints || 0,
    });

    let raf = 0;
    let frames = 0;
    let start = 0;
    const tick = (ts: number) => {
      if (!start) start = ts;
      frames += 1;
      const dt = ts - start;
      if (dt >= 1000) {
        const raw = Math.round((frames * 1000) / dt);
        const common = [60, 75, 90, 100, 120, 144, 165, 240, 300, 360];
        setMeasuredHz(common.find((r) => Math.abs(r - raw) <= 4) ?? raw);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const startFullscreenTest = async (
    selectedMode: DisplayMode,
    initialIndex = 0
  ) => {
    setMode(selectedMode);
    setStepIdx(initialIndex);
    setHideHud(true);
    setFsOpen(true);
    setTimeout(async () => {
      try {
        if (fsRef.current && !document.fullscreenElement) {
          await fsRef.current.requestFullscreen();
        }
      } catch {
        // Fallback: fixed full-viewport overlay still works
      }
    }, 30);
  };

  const closeFullscreenTest = useCallback(async () => {
    setAutoCycle(false);
    setFsOpen(false);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore
    }
  }, []);

  const stepNext = useCallback(() => {
    if (mode === "dead-pixel") {
      setStepIdx((i) => (i + 1) % PIXEL_COLORS.length);
    } else if (mode === "uniformity") {
      setStepIdx((i) => (i + 1) % UNIFORMITY_GRAYS.length);
    }
  }, [mode]);

  const stepPrev = useCallback(() => {
    if (mode === "dead-pixel") {
      setStepIdx((i) => (i - 1 + PIXEL_COLORS.length) % PIXEL_COLORS.length);
    } else if (mode === "uniformity") {
      setStepIdx(
        (i) => (i - 1 + UNIFORMITY_GRAYS.length) % UNIFORMITY_GRAYS.length
      );
    }
  }, [mode]);

  // Keyboard navigation in fullscreen
  useEffect(() => {
    if (!fsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeFullscreenTest();
      } else if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        stepNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepPrev();
      } else if (e.key.toLowerCase() === "h") {
        setHideHud((v) => !v);
      }
    };
    const onFsExit = () => {
      if (!document.fullscreenElement) {
        setAutoCycle(false);
        setFsOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFsExit);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFsExit);
    };
  }, [fsOpen, stepNext, stepPrev, closeFullscreenTest]);

  // Auto-cycle timer
  useEffect(() => {
    if (!fsOpen || !autoCycle) return;
    const timer = setInterval(stepNext, Math.max(500, autoMs));
    return () => clearInterval(timer);
  }, [fsOpen, autoCycle, autoMs, stepNext]);

  // Ghosting / Motion animation loop
  useEffect(() => {
    if (!fsOpen || mode !== "ghosting") return;
    const canvas = ghostingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let x = 0;
    let lastTs = performance.now();

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const w = canvas.width;
      const h = canvas.height;
      x = (x + 760 * dt) % (w + 120);

      const tracks = [
        { bg: "#0f172a", fg: "#22d3ee", label: "Nền tối (Dark Track)" },
        { bg: "#475569", fg: "#ffffff", label: "Nền xám (Mid-Gray Track)" },
        { bg: "#cbd5e1", fg: "#0f172a", label: "Nền sáng (Light Track)" },
      ];
      const trackH = h / tracks.length;

      tracks.forEach((tr, i) => {
        const y0 = i * trackH;
        ctx.fillStyle = tr.bg;
        ctx.fillRect(0, y0, w, trackH);

        // Draw moving block + crisp vertical bars to inspect ghosting trails
        const bx = x - 80;
        const by = y0 + trackH * 0.25;
        const bh = trackH * 0.5;
        ctx.fillStyle = tr.fg;
        ctx.fillRect(bx, by, 72, bh);
        ctx.fillStyle = "#f43f5e";
        ctx.fillRect(bx + 28, by, 16, bh);

        ctx.fillStyle = i === 2 ? "#0f172a" : "#e2e8f0";
        ctx.font = "600 13px monospace";
        ctx.fillText(
          `${tr.label} • 760 px/s • ${measuredHz ?? "—"} Hz`,
          24,
          y0 + 32
        );
      });

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [fsOpen, mode, measuredHz]);

  // Multi-touch canvas sizing
  const clearTouchCanvas = useCallback(() => {
    const canvas = touchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#050811";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (showTouchGrid) {
      ctx.strokeStyle = "rgba(148,163,184,0.16)";
      ctx.lineWidth = 1;
      const step = 48;
      for (let gx = step; gx < canvas.width; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, canvas.height);
        ctx.stroke();
      }
      for (let gy = step; gy < canvas.height; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(canvas.width, gy);
        ctx.stroke();
      }
    }
  }, [showTouchGrid]);

  useEffect(() => {
    if (activeTab !== "touch") return;
    const resize = () => {
      const canvas = touchCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(300, Math.floor(rect.width));
      canvas.height = Math.max(360, Math.floor(rect.height));
      clearTouchCanvas();
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [activeTab, clearTouchCanvas]);

  const handleTouchPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const color =
      TOUCH_PALETTE[Math.abs(e.pointerId) % TOUCH_PALETTE.length];
    activePointersRef.current.set(e.pointerId, { x, y, color });
    const count = activePointersRef.current.size;
    setActiveTouches(count);
    setMaxTouches((m) => Math.max(m, count));

    const ctx = touchCanvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handleTouchPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const prev = activePointersRef.current.get(e.pointerId);
    if (!prev) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const ctx = touchCanvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.strokeStyle = prev.color;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    activePointersRef.current.set(e.pointerId, { x, y, color: prev.color });
  };

  const handleTouchPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    setActiveTouches(activePointersRef.current.size);
  };

  const toggleTouchFullscreen = async () => {
    try {
      if (!document.fullscreenElement && touchContainerRef.current) {
        await touchContainerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore
    }
  };

  return (
    <DiagnosticShell
      toolId="man-hinh"
      title="Kiểm Tra Màn Hình & Cảm Ứng Đa Điểm"
      subtitle="Soi điểm chết, hở sáng, ám màu, dải màu Gradient, độ sắc nét, bóng mờ chuyển động (Ghosting), đo tần số quét thực tế (Hz) và kiểm tra cảm ứng đa điểm."
    >
      <div className="space-y-5">
        {/* Live Display Info Strip */}
        <section className="hud-frame hud-chamfer p-4 grid grid-cols-2 md:grid-cols-5 gap-3 text-center">
          <div className="liquid-glass rounded-xl p-3">
            <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
              Tần số quét đo được
            </div>
            <div className="text-xl font-extrabold font-hud text-[var(--cyan)]">
              {measuredHz ? `${measuredHz} Hz` : "Đang đo..."}
            </div>
          </div>
          <div className="liquid-glass rounded-xl p-3 col-span-2 md:col-span-2">
            <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
              Độ phân giải &amp; Scale
            </div>
            <div className="text-sm font-bold font-hud text-[var(--text)] mt-1 truncate">
              {screenInfo.res} (@{screenInfo.dpr}x)
            </div>
          </div>
          <div className="liquid-glass rounded-xl p-3">
            <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
              Màu sắc / HDR
            </div>
            <div className="text-sm font-bold font-hud text-emerald-300 mt-1">
              {screenInfo.depth}-bit {screenInfo.p3 ? "• P3" : ""}{" "}
              {screenInfo.hdr ? "• HDR" : ""}
            </div>
          </div>
          <div className="liquid-glass rounded-xl p-3">
            <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
              Cảm ứng
            </div>
            <div className="text-sm font-bold font-hud text-purple-300 mt-1">
              {screenInfo.maxTouch > 0
                ? `${screenInfo.maxTouch} điểm chạm`
                : "Không hỗ trợ"}
            </div>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("display")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-hud text-xs font-bold cursor-pointer transition-all ${
              activeTab === "display"
                ? "liquid-glass-pill-active text-[var(--cyan)]"
                : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Monitor className="h-4 w-4" />
            Kiểm Tra Màn Hình (6 bài test)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("touch")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-hud text-xs font-bold cursor-pointer transition-all ${
              activeTab === "touch"
                ? "liquid-glass-pill-active text-[var(--cyan)]"
                : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Fingerprint className="h-4 w-4" />
            Test Cảm Ứng Đa Điểm
          </button>
        </div>

        {activeTab === "display" ? (
          <div className="space-y-4">
            {/* 6 Test Suite Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="hud-frame hud-chamfer p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h3 className="font-bold text-base text-[var(--text)]">
                    1. Soi Điểm Chết (Dead / Stuck Pixel)
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    Phủ toàn màn hình lần lượt 10 màu thuần (Đen, Trắng, Xám đậm, Xám nhạt, R, G, B, Vàng, Cyan, Tím) để phát hiện điểm chết hoặc ám màu.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {PIXEL_COLORS.map((c, idx) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => startFullscreenTest("dead-pixel", idx)}
                        style={{ backgroundColor: c.hex }}
                        className="h-6 w-6 rounded-md border border-white/30 cursor-pointer hover:scale-110 transition-transform"
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startFullscreenTest("dead-pixel", 0)}
                    className="hud-btn-cyan hud-chamfer-sm flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 font-hud text-xs font-bold cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Bắt đầu toàn màn hình
                  </button>
                </div>
              </div>

              <div className="hud-frame hud-chamfer p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h3 className="font-bold text-base text-[var(--text)]">
                    2. Soi Hở Sáng (Backlight Bleed)
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    Nền đen tuyệt đối #000000. Tăng độ sáng màn hình lên 100% ở phòng tối để kiểm tra 4 góc viền có bị lọt sáng mạnh không.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startFullscreenTest("bleed", 0)}
                  className="hud-btn-cyan hud-chamfer-sm inline-flex items-center justify-center gap-1.5 px-3 py-2 font-hud text-xs font-bold cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Mở nền đen soi hở sáng
                </button>
              </div>

              <div className="hud-frame hud-chamfer p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h3 className="font-bold text-base text-[var(--text)]">
                    3. Ám Màu &amp; Đồng Đều (Uniformity)
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    Chuyển qua 6 mức xám (5% → 90%) để kiểm tra màn hình có bị ám vàng, ám hồng, loang sáng hoặc bóng mờ burn-in không.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startFullscreenTest("uniformity", 3)}
                  className="hud-btn-cyan hud-chamfer-sm inline-flex items-center justify-center gap-1.5 px-3 py-2 font-hud text-xs font-bold cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Test đồng đều màu xám
                </button>
              </div>

              <div className="hud-frame hud-chamfer p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h3 className="font-bold text-base text-[var(--text)]">
                    4. Dải Màu (Color Gradients)
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    Kiểm tra độ mượt chuyển sắc của tấm nền 6-bit/8-bit/10-bit trên các dải Trắng, Đỏ, Xanh lá, Xanh dương.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startFullscreenTest("gradient", 0)}
                  className="hud-btn-cyan hud-chamfer-sm inline-flex items-center justify-center gap-1.5 px-3 py-2 font-hud text-xs font-bold cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Mở bài test Gradient
                </button>
              </div>

              <div className="hud-frame hud-chamfer p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h3 className="font-bold text-base text-[var(--text)]">
                    5. Độ Sắc Nét &amp; Căn Lưới (Sharpness)
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    Kiểm tra độ rõ nét chữ cỡ nhỏ, sai lệch sub-pixel và đường kẻ 1px ngang/dọc toàn màn hình.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startFullscreenTest("sharpness", 0)}
                  className="hud-btn-cyan hud-chamfer-sm inline-flex items-center justify-center gap-1.5 px-3 py-2 font-hud text-xs font-bold cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Mở bài test độ sắc nét
                </button>
              </div>

              <div className="hud-frame hud-chamfer p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h3 className="font-bold text-base text-[var(--text)]">
                    6. Bóng Mờ Chuyển Động (Ghosting)
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    Khối chuyển động tốc độ cao ở đúng tần số quét màn hình ({measuredHz ?? "60"}Hz) giúp phát hiện bóng mờ và tốc độ phản hồi tấm nền.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startFullscreenTest("ghosting", 0)}
                  className="hud-btn-cyan hud-chamfer-sm inline-flex items-center justify-center gap-1.5 px-3 py-2 font-hud text-xs font-bold cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Chạy bài test Ghosting
                </button>
              </div>
            </div>

            {/* Custom Color + Auto-Cycle Config */}
            <section className="hud-frame hud-chamfer-sm p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 font-semibold text-[var(--text)]">
                  Màu tùy chọn:
                  <input
                    type="color"
                    value={customColor}
                    onChange={(e) => setCustomColor(e.target.value)}
                    className="h-7 w-10 cursor-pointer rounded border border-[var(--border)] bg-transparent"
                  />
                </label>
                <label className="inline-flex items-center gap-2 text-[var(--muted)]">
                  Chu kỳ tự đổi màu (ms):
                  <input
                    type="number"
                    min={500}
                    max={10000}
                    step={500}
                    value={autoMs}
                    onChange={(e) => setAutoMs(Number(e.target.value) || 2000)}
                    className="w-20 rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1 font-hud text-xs text-[var(--text)]"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAutoCycle(true);
                  startFullscreenTest("dead-pixel", 0);
                }}
                className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                Tự động chạy 10 màu ({autoMs / 1000}s)
              </button>
            </section>

            {/* Shortcut guide outside fullscreen */}
            <section className="hud-frame hud-chamfer-sm p-3.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
              <span className="font-hud font-bold text-[var(--cyan)]">
                Phím tắt khi mở Toàn màn hình (tự động ẩn menu để soi sạch 100%):
              </span>
              <div className="flex flex-wrap items-center gap-3 font-hud">
                <span><strong className="text-[var(--text)]">Click / → / Space</strong>: Màu tiếp</span>
                <span><strong className="text-[var(--text)]">←</strong>: Màu trước</span>
                <span><strong className="text-[var(--text)]">H</strong>: Hiện/Ẩn thanh điều khiển</span>
                <span><strong className="text-[var(--text)]">ESC</strong>: Thoát</span>
              </div>
            </section>
          </div>
        ) : (
          /* Multi-Touch Tab */
          <section
            ref={touchContainerRef}
            className="hud-frame hud-chamfer p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="liquid-glass rounded-xl px-3 py-1.5 font-hud">
                  Đang chạm:{" "}
                  <strong className="text-[var(--cyan)]">{activeTouches}</strong>
                </span>
                <span className="liquid-glass rounded-xl px-3 py-1.5 font-hud">
                  Đa điểm tối đa đo được:{" "}
                  <strong className="text-emerald-300">{maxTouches} ngón</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTouchGrid((v) => !v)}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-hud text-xs font-semibold text-[var(--text)] cursor-pointer"
                >
                  <Grid3X3 className="h-3.5 w-3.5 text-[var(--cyan)]" />
                  {showTouchGrid ? "Ẩn lưới" : "Hiện lưới"}
                </button>
                <button
                  type="button"
                  onClick={clearTouchCanvas}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-hud text-xs font-semibold text-[var(--text)] cursor-pointer"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  Xóa bảng vẽ
                </button>
                <button
                  type="button"
                  onClick={toggleTouchFullscreen}
                  className="hud-btn-cyan hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-1.5 font-hud text-xs font-bold cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Toàn màn hình
                </button>
              </div>
            </div>

            <div className="relative h-[420px] sm:h-[500px] w-full rounded-2xl border border-[var(--border)] overflow-hidden bg-[#050811]">
              <canvas
                ref={touchCanvasRef}
                onPointerDown={handleTouchPointerDown}
                onPointerMove={handleTouchPointerMove}
                onPointerUp={handleTouchPointerUp}
                onPointerCancel={handleTouchPointerUp}
                className="h-full w-full touch-none block cursor-crosshair"
              />
              <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-black/60 px-3 py-1 font-hud text-[11px] text-slate-300">
                Đặt cùng lúc 5–10 ngón tay hoặc vẽ chéo toàn màn hình để kiểm tra vùng liệt cảm ứng
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Fullscreen Overlay */}
      {fsOpen && (
        <div
          ref={fsRef}
          onClick={() => {
            if (mode === "dead-pixel" || mode === "uniformity") stepNext();
          }}
          style={{
            backgroundColor:
              mode === "dead-pixel"
                ? PIXEL_COLORS[stepIdx]?.hex || customColor
                : mode === "bleed"
                  ? "#000000"
                  : mode === "uniformity"
                    ? UNIFORMITY_GRAYS[stepIdx]?.hex || "#808080"
                    : "#000000",
          }}
          className="fixed inset-0 z-[200] select-none overflow-hidden"
        >
          {/* Gradient Mode */}
          {mode === "gradient" && (
            <div className="grid h-full w-full grid-rows-4">
              <div
                style={{
                  background: "linear-gradient(90deg, #000000 0%, #FFFFFF 100%)",
                }}
              />
              <div
                style={{
                  background: "linear-gradient(90deg, #000000 0%, #FF0000 100%)",
                }}
              />
              <div
                style={{
                  background: "linear-gradient(90deg, #000000 0%, #00FF00 100%)",
                }}
              />
              <div
                style={{
                  background: "linear-gradient(90deg, #000000 0%, #0000FF 100%)",
                }}
              />
            </div>
          )}

          {/* Sharpness Mode */}
          {mode === "sharpness" && (
            <div className="h-full w-full bg-white text-black p-8 flex flex-col justify-between">
              <div className="space-y-2 max-w-4xl">
                <p className="text-3xl font-bold">
                  Kiểm tra độ sắc nét chữ &amp; Sub-pixel (Sharpness Test)
                </p>
                <p className="text-base">
                  16px — The quick brown fox jumps over the lazy dog. Tiếng Việt có dấu sắc nét: Ă Â Đ Ê Ô Ơ Ư.
                </p>
                <p className="text-sm">
                  14px — 0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz
                </p>
                <p className="text-xs">
                  12px — Kiểm tra xem nét chữ có bị nhòe màu viền đỏ/xanh hoặc mất nét ở các góc màn hình hay không.
                </p>
                <p className="text-[10px]">
                  10px — Micro text sharpness check: 1920x1080 / 2560x1440 / 3840x2160 crisp rendering verification.
                </p>
              </div>
              <div
                className="flex-1 my-4 border border-black"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, rgba(0,0,0,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.2) 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }}
              />
            </div>
          )}

          {/* Ghosting Canvas Mode */}
          {mode === "ghosting" && (
            <canvas ref={ghostingCanvasRef} className="block h-full w-full" />
          )}

          {/* Floating Control HUD */}
          {!hideHud && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="fixed bottom-5 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/20 bg-slate-950/85 px-4 py-2.5 text-xs text-white backdrop-blur-md shadow-2xl"
            >
              <span className="font-hud font-bold text-cyan-300">
                {mode === "dead-pixel"
                  ? `${stepIdx + 1}/${PIXEL_COLORS.length}: ${PIXEL_COLORS[stepIdx]?.name}`
                  : mode === "bleed"
                    ? "Soi hở sáng (Nền đen tuyệt đối)"
                    : mode === "uniformity"
                      ? `${stepIdx + 1}/${UNIFORMITY_GRAYS.length}: ${UNIFORMITY_GRAYS[stepIdx]?.name}`
                      : mode === "gradient"
                        ? "Dải màu Gradient RGB & Xám"
                        : mode === "sharpness"
                          ? "Kiểm tra độ sắc nét"
                          : `Ghosting Test (${measuredHz ?? "—"} Hz)`}
              </span>

              {(mode === "dead-pixel" || mode === "uniformity") && (
                <>
                  <button
                    type="button"
                    onClick={stepPrev}
                    className="rounded-lg border border-white/20 px-2.5 py-1 hover:bg-white/10 cursor-pointer"
                  >
                    ← Trước
                  </button>
                  <button
                    type="button"
                    onClick={stepNext}
                    className="rounded-lg border border-white/20 px-2.5 py-1 hover:bg-white/10 cursor-pointer"
                  >
                    Tiếp →
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoCycle((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1 hover:bg-white/10 cursor-pointer"
                  >
                    {autoCycle ? (
                      <>
                        <Square className="h-3 w-3 text-rose-400" /> Dừng tự đổi
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 text-emerald-400" /> Tự đổi màu
                      </>
                    )}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setHideHud(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1 hover:bg-white/10 cursor-pointer"
                title="Bấm phím H để hiện lại thanh điều khiển"
              >
                <EyeOff className="h-3 w-3" /> Ẩn thanh (H)
              </button>

              <button
                type="button"
                onClick={closeFullscreenTest}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-500/80 px-2.5 py-1 font-bold hover:bg-rose-500 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" /> Thoát (ESC)
              </button>
            </div>
          )}
        </div>
      )}
    </DiagnosticShell>
  );
}
