"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Eraser,
  Keyboard,
  Maximize2,
  Minimize2,
  MousePointerClick,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { DiagnosticShell } from "./DiagnosticShell";

type LayoutMode = "fullsize" | "tkl" | "mac";
type MouseBtnKey = "left" | "middle" | "right" | "back" | "forward";

interface KeyDef {
  code: string;
  label: string;
  sub?: string;
  w?: number;
}

interface KeyLogEntry {
  id: number;
  code: string;
  key: string;
  intervalMs: number | null;
  chatter: boolean;
}

const BTN_INDEX_MAP: Record<number, MouseBtnKey> = {
  0: "left",
  1: "middle",
  2: "right",
  3: "back",
  4: "forward",
};

const MAIN_ROWS_WIN: KeyDef[][] = [
  [
    { code: "Escape", label: "Esc", w: 4 },
    { code: "F1", label: "F1", w: 4 },
    { code: "F2", label: "F2", w: 4 },
    { code: "F3", label: "F3", w: 4 },
    { code: "F4", label: "F4", w: 4 },
    { code: "F5", label: "F5", w: 4 },
    { code: "F6", label: "F6", w: 4 },
    { code: "F7", label: "F7", w: 4 },
    { code: "F8", label: "F8", w: 4 },
    { code: "F9", label: "F9", w: 4 },
    { code: "F10", label: "F10", w: 4 },
    { code: "F11", label: "F11", w: 4 },
    { code: "F12", label: "F12", w: 4 },
    { code: "Delete", label: "Del", w: 4 },
  ],
  [
    { code: "Backquote", label: "`", sub: "~", w: 4 },
    { code: "Digit1", label: "1", sub: "!", w: 4 },
    { code: "Digit2", label: "2", sub: "@", w: 4 },
    { code: "Digit3", label: "3", sub: "#", w: 4 },
    { code: "Digit4", label: "4", sub: "$", w: 4 },
    { code: "Digit5", label: "5", sub: "%", w: 4 },
    { code: "Digit6", label: "6", sub: "^", w: 4 },
    { code: "Digit7", label: "7", sub: "&", w: 4 },
    { code: "Digit8", label: "8", sub: "*", w: 4 },
    { code: "Digit9", label: "9", sub: "(", w: 4 },
    { code: "Digit0", label: "0", sub: ")", w: 4 },
    { code: "Minus", label: "-", sub: "_", w: 4 },
    { code: "Equal", label: "=", sub: "+", w: 4 },
    { code: "Backspace", label: "Backspace", w: 8 },
  ],
  [
    { code: "Tab", label: "Tab", w: 6 },
    { code: "KeyQ", label: "Q", w: 4 },
    { code: "KeyW", label: "W", w: 4 },
    { code: "KeyE", label: "E", w: 4 },
    { code: "KeyR", label: "R", w: 4 },
    { code: "KeyT", label: "T", w: 4 },
    { code: "KeyY", label: "Y", w: 4 },
    { code: "KeyU", label: "U", w: 4 },
    { code: "KeyI", label: "I", w: 4 },
    { code: "KeyO", label: "O", w: 4 },
    { code: "KeyP", label: "P", w: 4 },
    { code: "BracketLeft", label: "[", sub: "{", w: 4 },
    { code: "BracketRight", label: "]", sub: "}", w: 4 },
    { code: "Backslash", label: "\\", sub: "|", w: 6 },
  ],
  [
    { code: "CapsLock", label: "Caps", w: 7 },
    { code: "KeyA", label: "A", w: 4 },
    { code: "KeyS", label: "S", w: 4 },
    { code: "KeyD", label: "D", w: 4 },
    { code: "KeyF", label: "F", w: 4 },
    { code: "KeyG", label: "G", w: 4 },
    { code: "KeyH", label: "H", w: 4 },
    { code: "KeyJ", label: "J", w: 4 },
    { code: "KeyK", label: "K", w: 4 },
    { code: "KeyL", label: "L", w: 4 },
    { code: "Semicolon", label: ";", sub: ":", w: 4 },
    { code: "Quote", label: "'", sub: '"', w: 4 },
    { code: "Enter", label: "Enter", w: 9 },
  ],
  [
    { code: "ShiftLeft", label: "Shift", w: 9 },
    { code: "KeyZ", label: "Z", w: 4 },
    { code: "KeyX", label: "X", w: 4 },
    { code: "KeyC", label: "C", w: 4 },
    { code: "KeyV", label: "V", w: 4 },
    { code: "KeyB", label: "B", w: 4 },
    { code: "KeyN", label: "N", w: 4 },
    { code: "KeyM", label: "M", w: 4 },
    { code: "Comma", label: ",", sub: "<", w: 4 },
    { code: "Period", label: ".", sub: ">", w: 4 },
    { code: "Slash", label: "/", sub: "?", w: 4 },
    { code: "ShiftRight", label: "Shift", w: 11 },
  ],
  [
    { code: "ControlLeft", label: "Ctrl", w: 5 },
    { code: "MetaLeft", label: "Win", w: 5 },
    { code: "AltLeft", label: "Alt", w: 5 },
    { code: "Space", label: "Space", w: 25 },
    { code: "AltRight", label: "Alt", w: 5 },
    { code: "ContextMenu", label: "Menu", w: 5 },
    { code: "ControlRight", label: "Ctrl", w: 6 },
  ],
];

const MAC_BOTTOM_ROW: KeyDef[] = [
  { code: "ControlLeft", label: "control", w: 5 },
  { code: "AltLeft", label: "option", w: 5 },
  { code: "MetaLeft", label: "command", w: 6 },
  { code: "Space", label: "Space", w: 22 },
  { code: "MetaRight", label: "command", w: 6 },
  { code: "AltRight", label: "option", w: 5 },
  { code: "ArrowLeft", label: "←", w: 3.5 },
  { code: "ArrowUp", label: "↑", w: 3.5 },
  { code: "ArrowDown", label: "↓", w: 3.5 },
  { code: "ArrowRight", label: "→", w: 3.5 },
];

const NAV_ROWS: KeyDef[][] = [
  [
    { code: "PrintScreen", label: "PrtSc" },
    { code: "ScrollLock", label: "ScrLk" },
    { code: "Pause", label: "Pause" },
  ],
  [
    { code: "Insert", label: "Ins" },
    { code: "Home", label: "Home" },
    { code: "PageUp", label: "PgUp" },
  ],
  [
    { code: "Delete", label: "Del" },
    { code: "End", label: "End" },
    { code: "PageDown", label: "PgDn" },
  ],
];

const NUMPAD_ROWS: KeyDef[][] = [
  [
    { code: "NumLock", label: "Num" },
    { code: "NumpadDivide", label: "/" },
    { code: "NumpadMultiply", label: "*" },
    { code: "NumpadSubtract", label: "-" },
  ],
  [
    { code: "Numpad7", label: "7" },
    { code: "Numpad8", label: "8" },
    { code: "Numpad9", label: "9" },
    { code: "NumpadAdd", label: "+" },
  ],
  [
    { code: "Numpad4", label: "4" },
    { code: "Numpad5", label: "5" },
    { code: "Numpad6", label: "6" },
    { code: "NumpadEnter", label: "Ent" },
  ],
  [
    { code: "Numpad1", label: "1" },
    { code: "Numpad2", label: "2" },
    { code: "Numpad3", label: "3" },
    { code: "NumpadDecimal", label: "." },
  ],
  [{ code: "Numpad0", label: "0", w: 12 }],
];

function playKeyTick(ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.035);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.04);
  } catch {
    // Ignore audio errors
  }
}

export function KeyboardTesterClient() {
  // Keyboard state
  const [layout, setLayout] = useState<LayoutMode>("fullsize");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeKeys, setActiveKeys] = useState<Record<string, number>>({});
  const [testedCounts, setTestedCounts] = useState<Record<string, number>>({});
  const [chatterKeys, setChatterKeys] = useState<Record<string, number>>({});
  const [stuckKeys, setStuckKeys] = useState<string[]>([]);
  const [maxNkro, setMaxNkro] = useState(0);
  const [imeWarning, setImeWarning] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [numLockOn, setNumLockOn] = useState(false);
  const [recentLogs, setRecentLogs] = useState<KeyLogEntry[]>([]);

  // Mouse & Touchpad state
  const [activeBtns, setActiveBtns] = useState<Record<MouseBtnKey, boolean>>({
    left: false,
    middle: false,
    right: false,
    back: false,
    forward: false,
  });
  const [mouseCounts, setMouseCounts] = useState<Record<MouseBtnKey, number>>({
    left: 0,
    middle: 0,
    right: 0,
    back: 0,
    forward: 0,
  });
  const [doubleClickFaults, setDoubleClickFaults] = useState<
    Record<MouseBtnKey, number>
  >({
    left: 0,
    middle: 0,
    right: 0,
    back: 0,
    forward: 0,
  });
  const [scrollUpCount, setScrollUpCount] = useState(0);
  const [scrollDownCount, setScrollDownCount] = useState(0);
  const [pollingHz, setPollingHz] = useState(0);
  const [maxPollingHz, setMaxPollingHz] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastReleaseRef = useRef<Record<string, number>>({});
  const cleanStreakRef = useRef<Record<string, number>>({});
  const logIdRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const lastClickTimeRef = useRef<Partial<Record<MouseBtnKey, number>>>({});
  const moveTimestampsRef = useRef<number[]>([]);
  const padCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const clearPadCanvas = useCallback(() => {
    const canvas = padCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const handleResetAll = useCallback(() => {
    setActiveKeys({});
    setTestedCounts({});
    setChatterKeys({});
    setStuckKeys([]);
    setMaxNkro(0);
    setImeWarning(false);
    setRecentLogs([]);
    lastReleaseRef.current = {};
    cleanStreakRef.current = {};

    setMouseCounts({ left: 0, middle: 0, right: 0, back: 0, forward: 0 });
    setDoubleClickFaults({ left: 0, middle: 0, right: 0, back: 0, forward: 0 });
    setScrollUpCount(0);
    setScrollDownCount(0);
    setPollingHz(0);
    setMaxPollingHz(0);
    lastClickTimeRef.current = {};
    moveTimestampsRef.current = [];
    clearPadCanvas();
  }, [clearPadCanvas]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
        const navKb = (
          navigator as Navigator & {
            keyboard?: { lock?: (keys?: string[]) => Promise<void> };
          }
        ).keyboard;
        if (navKb?.lock) {
          navKb.lock().catch(() => {});
        }
      } else if (document.fullscreenElement) {
        const navKb = (
          navigator as Navigator & { keyboard?: { unlock?: () => void } }
        ).keyboard;
        navKb?.unlock?.();
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen error
    }
  };

  // Prevent browser Back/Forward navigation when testing side mouse buttons (button 3 & 4)
  useEffect(() => {
    const blockSideNavigation = (e: MouseEvent | PointerEvent) => {
      if (e.button === 3 || e.button === 4) {
        e.preventDefault();
      }
    };
    window.addEventListener("mousedown", blockSideNavigation, true);
    window.addEventListener("mouseup", blockSideNavigation, true);
    window.addEventListener("auxclick", blockSideNavigation, true);
    window.addEventListener("pointerdown", blockSideNavigation, true);
    window.addEventListener("pointerup", blockSideNavigation, true);
    return () => {
      window.removeEventListener("mousedown", blockSideNavigation, true);
      window.removeEventListener("mouseup", blockSideNavigation, true);
      window.removeEventListener("auxclick", blockSideNavigation, true);
      window.removeEventListener("pointerdown", blockSideNavigation, true);
      window.removeEventListener("pointerup", blockSideNavigation, true);
    };
  }, []);

  // Resize touchpad canvas
  useEffect(() => {
    const resize = () => {
      const canvas = padCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(260, Math.floor(rect.width));
      canvas.height = Math.max(160, Math.floor(rect.height));
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [isFullscreen]);

  // Detect stuck keys held > 2.5s
  useEffect(() => {
    const timer = setInterval(() => {
      const now = performance.now();
      const stuck = Object.entries(activeKeys)
        .filter(([, pressedAt]) => now - pressedAt > 2500)
        .map(([code]) => code);
      setStuckKeys(stuck);
    }, 500);
    return () => clearInterval(timer);
  }, [activeKeys]);

  // Keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      e.preventDefault();

      if (e.isComposing || e.key === "Process" || e.keyCode === 229) {
        setImeWarning(true);
      }
      setCapsLockOn(e.getModifierState("CapsLock"));
      setNumLockOn(e.getModifierState("NumLock"));

      const code = e.code || e.key;
      if (e.repeat) return;

      const now = performance.now();
      const prevRelease = lastReleaseRef.current[code];
      const intervalMs = prevRelease ? Math.round(now - prevRelease) : null;
      const isChatter = intervalMs !== null && intervalMs < 25;

      if (soundEnabled) playKeyTick(audioCtxRef);

      setActiveKeys((prev) => {
        const next = { ...prev, [code]: now };
        const count = Object.keys(next).length;
        setMaxNkro((m) => Math.max(m, count));
        return next;
      });

      setTestedCounts((prev) => ({ ...prev, [code]: (prev[code] || 0) + 1 }));

      if (isChatter) {
        cleanStreakRef.current[code] = 0;
        setChatterKeys((prev) => ({ ...prev, [code]: (prev[code] || 0) + 1 }));
      } else if (intervalMs !== null) {
        const nextStreak = (cleanStreakRef.current[code] || 0) + 1;
        cleanStreakRef.current[code] = nextStreak;
        if (nextStreak >= 3) {
          setChatterKeys((prev) => {
            if (!(code in prev)) return prev;
            const next = { ...prev };
            delete next[code];
            return next;
          });
        }
      }

      logIdRef.current += 1;
      setRecentLogs((prev) => [
        {
          id: logIdRef.current,
          code,
          key: e.key === " " ? "Space" : e.key,
          intervalMs,
          chatter: isChatter,
        },
        ...prev.slice(0, 9),
      ]);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const code = e.code || e.key;
      lastReleaseRef.current[code] = performance.now();
      setActiveKeys((prev) => {
        if (!(code in prev)) return prev;
        const next = { ...prev };
        delete next[code];
        return next;
      });
    };

    const onBlur = () => {
      setActiveKeys({});
      setStuckKeys([]);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [soundEnabled]);

  const handlePointerDownMouse = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    let key = BTN_INDEX_MAP[e.button];
    if (!key) {
      if ((e.buttons & 8) !== 0) key = "back";
      else if ((e.buttons & 16) !== 0) key = "forward";
    }
    if (!key) return;

    const now = performance.now();
    const prev = lastClickTimeRef.current[key];
    const diff = prev ? Math.round(now - prev) : null;
    lastClickTimeRef.current[key] = now;

    setActiveBtns((p) => ({ ...p, [key]: true }));
    setMouseCounts((p) => ({ ...p, [key]: p[key] + 1 }));
    if (diff !== null && diff < 80) {
      setDoubleClickFaults((p) => ({ ...p, [key]: p[key] + 1 }));
    }
  };

  const handlePointerUpMouse = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const key = BTN_INDEX_MAP[e.button];
    if (key) {
      setActiveBtns((p) => ({ ...p, [key]: false }));
      return;
    }
    setActiveBtns((p) => ({ ...p, back: false, forward: false }));
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.deltaY < 0) setScrollUpCount((c) => c + 1);
    else if (e.deltaY > 0) setScrollDownCount((c) => c + 1);
  };

  const handlePointerMovePad = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const now = performance.now();
    const native = e.nativeEvent as PointerEvent;
    const coalesced =
      typeof native.getCoalescedEvents === "function"
        ? native.getCoalescedEvents()
        : [native];
    const samples = Math.max(1, coalesced.length);
    for (let i = 0; i < samples; i++) {
      moveTimestampsRef.current.push(now);
    }
    const cutoff = now - 1000;
    while (
      moveTimestampsRef.current.length > 0 &&
      moveTimestampsRef.current[0] < cutoff
    ) {
      moveTimestampsRef.current.shift();
    }
    const hz = moveTimestampsRef.current.length;
    setPollingHz(hz);
    setMaxPollingHz((m) => Math.max(m, hz));

    const canvas = padCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (drawingRef.current && lastPtRef.current) {
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    lastPtRef.current = { x, y };
  };

  const mainRows = useMemo(() => {
    if (layout === "mac") {
      return [...MAIN_ROWS_WIN.slice(0, 5), MAC_BOTTOM_ROW];
    }
    return MAIN_ROWS_WIN;
  }, [layout]);

  const totalTestedUnique = Object.keys(testedCounts).length;
  const totalPresses = Object.values(testedCounts).reduce((a, b) => a + b, 0);
  const chatterTotal = Object.keys(chatterKeys).length;
  const totalDoubleClickFaults = Object.values(doubleClickFaults).reduce(
    (a, b) => a + b,
    0
  );

  const renderKey = (k: KeyDef, flexBasis?: string) => {
    const isPressed = Boolean(activeKeys[k.code]);
    const count = testedCounts[k.code] || 0;
    const isChatter = Boolean(chatterKeys[k.code]);
    const isStuck = stuckKeys.includes(k.code);

    let styleClass =
      "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--cyan)]/60";
    if (isStuck) {
      styleClass =
        "border-rose-400 bg-rose-500/35 text-rose-100 shadow-[0_0_16px_rgba(244,63,94,0.6)] animate-pulse";
    } else if (isPressed) {
      styleClass =
        "border-cyan-300 bg-cyan-400 text-slate-950 font-extrabold shadow-[0_0_18px_rgba(34,211,238,0.65)] scale-[0.96]";
    } else if (isChatter) {
      styleClass =
        "border-amber-400 bg-amber-500/25 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.35)]";
    } else if (count > 0) {
      styleClass =
        "border-emerald-400/75 bg-emerald-500/20 text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.2)]";
    }

    return (
      <div
        key={k.code}
        style={flexBasis ? { flex: flexBasis } : { flex: `${k.w ?? 4} 1 0%` }}
        className={`relative flex ${
          isFullscreen ? "h-11 sm:h-12" : "h-10 sm:h-11"
        } flex-col items-center justify-center rounded-lg border px-1 select-none transition-all duration-75 ${styleClass}`}
        title={`${k.code} — Đã bấm ${count} lần`}
      >
        {k.sub && (
          <span className="text-[9px] leading-none opacity-65">{k.sub}</span>
        )}
        <span className="font-hud text-[10px] sm:text-xs font-semibold leading-tight truncate max-w-full">
          {k.label}
        </span>
        {count > 1 && (
          <span className="absolute right-1 top-0.5 text-[8.5px] font-hud opacity-75">
            {count}
          </span>
        )}
      </div>
    );
  };

  return (
    <DiagnosticShell
      toolId="ban-phim"
      title="Kiểm Tra Bàn Phím, Chuột & Touchpad"
      subtitle="Test đồng thời toàn bộ phím bấm (liệt, kẹt, nhảy đúp, NKRO) cùng với các nút chuột (Trái/Phải/Giữa/Back/Forward, double-click) và bảng vẽ vùng liệt Touchpad — hỗ trợ toàn màn hình căn giữa."
    >
      <div
        ref={containerRef}
        className={
          isFullscreen
            ? "min-h-screen w-full overflow-y-auto bg-[var(--bg)] p-4 sm:p-6 flex items-center justify-center"
            : ""
        }
      >
        <div className={isFullscreen ? "w-full max-w-[1440px] space-y-4" : "space-y-4"}>
          {/* Top Controls & Metrics */}
          <section className="hud-frame hud-chamfer p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Layout Switcher */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "fullsize", label: "Fullsize (104 + Numpad)" },
                    { id: "tkl", label: "Laptop TKL (Không Numpad)" },
                    { id: "mac", label: "MacBook Layout" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLayout(item.id)}
                    className={`rounded-xl px-3 py-1.5 font-hud text-xs font-bold transition-all cursor-pointer ${
                      layout === item.id
                        ? "liquid-glass-pill-active text-[var(--cyan)]"
                        : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-hud text-xs font-semibold text-[var(--text)] cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-[var(--cyan)]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-[var(--muted)]" />
                  )}
                  Âm bấm
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-hud text-xs font-semibold text-[var(--text)] cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                  {isFullscreen ? "Thu nhỏ" : "Toàn màn hình"}
                </button>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="hud-btn-cyan hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-1.5 font-hud text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset tất cả
                </button>
              </div>
            </div>

            {imeWarning && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2 text-xs text-[var(--amber)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  Phát hiện bạn đang bật <strong>bộ gõ Tiếng Việt (Unikey / EVKey)</strong>. Hãy chuyển sang chế độ <strong>E (Tiếng Anh)</strong> để test phím chính xác nhất!
                </span>
              </div>
            )}

            {stuckKeys.length > 0 && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  Cảnh báo phím đang giữ quá 2.5 giây (nghi kẹt phím):{" "}
                  <strong className="font-hud">{stuckKeys.join(", ")}</strong>
                </span>
              </div>
            )}

            {/* Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
              <div className="liquid-glass rounded-xl p-2">
                <div className="text-[10px] font-hud uppercase text-[var(--muted)]">
                  Phím đã test
                </div>
                <div className="text-base sm:text-lg font-extrabold font-hud text-emerald-300">
                  {totalTestedUnique}
                </div>
              </div>
              <div className="liquid-glass rounded-xl p-2">
                <div className="text-[10px] font-hud uppercase text-[var(--muted)]">
                  Tổng lượt bấm
                </div>
                <div className="text-base sm:text-lg font-extrabold font-hud text-[var(--cyan)]">
                  {totalPresses}
                </div>
              </div>
              <div className="liquid-glass rounded-xl p-2">
                <div className="text-[10px] font-hud uppercase text-[var(--muted)]">
                  Đa phím (NKRO)
                </div>
                <div className="text-base sm:text-lg font-extrabold font-hud text-purple-300">
                  {maxNkro} phím
                </div>
              </div>
              <div className="liquid-glass rounded-xl p-2">
                <div className="text-[10px] font-hud uppercase text-[var(--muted)]">
                  Nghi nhảy đúp
                </div>
                <div
                  className={`text-base sm:text-lg font-extrabold font-hud ${
                    chatterTotal > 0 ? "text-amber-300" : "text-[var(--text)]"
                  }`}
                >
                  {chatterTotal}
                </div>
              </div>
              <div className="liquid-glass rounded-xl p-2 col-span-2 sm:col-span-1">
                <div className="text-[10px] font-hud uppercase text-[var(--muted)]">
                  Lock
                </div>
                <div className="mt-1 flex items-center justify-center gap-1.5 font-hud text-[10.5px]">
                  <span
                    className={`rounded px-1.5 py-0.5 ${
                      capsLockOn
                        ? "bg-cyan-400 text-slate-950 font-bold"
                        : "bg-[var(--surface-2)] text-[var(--muted)]"
                    }`}
                  >
                    CAPS
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 ${
                      numLockOn
                        ? "bg-cyan-400 text-slate-950 font-bold"
                        : "bg-[var(--surface-2)] text-[var(--muted)]"
                    }`}
                  >
                    NUM
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Visual Keyboard Board */}
          <section className="hud-frame hud-chamfer p-3 sm:p-4 overflow-x-auto">
            <div className="min-w-[680px] flex gap-3">
              <div className="flex-1 space-y-1.5">
                {mainRows.map((row, rIdx) => (
                  <div key={rIdx} className="flex gap-1.5">
                    {row.map((k) => renderKey(k))}
                  </div>
                ))}
              </div>

              {layout !== "mac" && (
                <div className="w-[152px] shrink-0 flex flex-col justify-between gap-1.5">
                  <div className="space-y-1.5">
                    {NAV_ROWS.map((row, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        {row.map((k) => renderKey(k, "1 1 0%"))}
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-center">
                      <div className="w-1/3 px-0.5">
                        {renderKey({ code: "ArrowUp", label: "↑" }, "1 1 0%")}
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      {renderKey({ code: "ArrowLeft", label: "←" }, "1 1 0%")}
                      {renderKey({ code: "ArrowDown", label: "↓" }, "1 1 0%")}
                      {renderKey({ code: "ArrowRight", label: "→" }, "1 1 0%")}
                    </div>
                  </div>
                </div>
              )}

              {layout === "fullsize" && (
                <div className="w-[192px] shrink-0 space-y-1.5">
                  {NUMPAD_ROWS.map((row, idx) => (
                    <div key={idx} className="flex gap-1.5">
                      {row.map((k) => renderKey(k))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-3 pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded bg-cyan-400" /> Đang nhấn
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded border border-emerald-400 bg-emerald-500/25" /> Đã test OK
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded border border-amber-400 bg-amber-500/25" /> Nhảy đúp (&lt;25ms)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded border border-rose-400 bg-rose-500/35" /> Kẹt phím
                </span>
              </div>
              <span className="font-hud">
                Lưu ý: Bấm phím <code>Win</code> trên Windows có thể mở Start Menu nhưng web vẫn ghi nhận OK.
              </span>
            </div>
          </section>

          {/* Integrated Mouse & Touchpad Section */}
          <section
            id="chuot-touchpad"
            className="grid grid-cols-1 lg:grid-cols-12 gap-4"
          >
            {/* Mouse Buttons */}
            <div className="hud-frame hud-chamfer p-4 lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-hud text-xs sm:text-sm font-bold text-[var(--cyan)] flex items-center gap-2">
                  <MousePointerClick className="h-4 w-4" />
                  Kiểm Tra Nút Chuột &amp; Double-Click
                </h2>
                {totalDoubleClickFaults > 0 && (
                  <span className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-hud text-[11px] font-bold text-amber-300">
                    {totalDoubleClickFaults} lỗi double-click
                  </span>
                )}
              </div>

              <div
                tabIndex={0}
                onPointerDown={handlePointerDownMouse}
                onPointerUp={handlePointerUpMouse}
                onMouseDown={(e) => {
                  if (e.button === 3 || e.button === 4) e.preventDefault();
                }}
                onMouseUp={(e) => {
                  if (e.button === 3 || e.button === 4) e.preventDefault();
                }}
                onAuxClick={(e) => e.preventDefault()}
                onContextMenu={(e) => e.preventDefault()}
                onWheel={handleWheel}
                className="liquid-glass rounded-2xl border-2 border-dashed border-[var(--cyan)]/45 p-4 text-center select-none cursor-crosshair space-y-3 hover:border-[var(--cyan)] focus:outline-none transition-colors"
              >
                <div className="mx-auto w-44 space-y-1.5">
                  <div className="grid grid-cols-3 gap-1.5 h-16">
                    <div
                      className={`rounded-tl-2xl rounded-bl-lg border flex items-center justify-center font-hud text-xs font-bold transition-all ${
                        activeBtns.left
                          ? "bg-cyan-400 text-slate-950 border-cyan-300"
                          : mouseCounts.left > 0
                            ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
                            : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--muted)]"
                      }`}
                    >
                      L ({mouseCounts.left})
                    </div>
                    <div
                      className={`rounded-lg border flex flex-col items-center justify-center font-hud text-[10px] font-bold transition-all ${
                        activeBtns.middle
                          ? "bg-cyan-400 text-slate-950 border-cyan-300"
                          : mouseCounts.middle > 0 || scrollUpCount + scrollDownCount > 0
                            ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
                            : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--muted)]"
                      }`}
                    >
                      <span>↑{scrollUpCount}</span>
                      <span>M ({mouseCounts.middle})</span>
                      <span>↓{scrollDownCount}</span>
                    </div>
                    <div
                      className={`rounded-tr-2xl rounded-br-lg border flex items-center justify-center font-hud text-xs font-bold transition-all ${
                        activeBtns.right
                          ? "bg-cyan-400 text-slate-950 border-cyan-300"
                          : mouseCounts.right > 0
                            ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
                            : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--muted)]"
                      }`}
                    >
                      R ({mouseCounts.right})
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div
                      className={`rounded-lg border py-1 font-hud text-[10px] font-bold ${
                        activeBtns.back
                          ? "bg-cyan-400 text-slate-950 border-cyan-300"
                          : mouseCounts.back > 0
                            ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
                            : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--muted)]"
                      }`}
                    >
                      Back ({mouseCounts.back})
                    </div>
                    <div
                      className={`rounded-lg border py-1 font-hud text-[10px] font-bold ${
                        activeBtns.forward
                          ? "bg-cyan-400 text-slate-950 border-cyan-300"
                          : mouseCounts.forward > 0
                            ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
                            : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--muted)]"
                      }`}
                    >
                      Fwd ({mouseCounts.forward})
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-[var(--muted)]">
                  Click Trái / Phải / Giữa, cuộn con lăn &amp; nút hông ngay trong khung này
                </p>
              </div>
            </div>

            {/* Touchpad Pad & Polling Rate */}
            <div className="hud-frame hud-chamfer p-4 lg:col-span-6 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-xs font-hud">
                  <span className="font-bold text-[var(--teal)]">Touchpad</span>
                  <span className="text-[var(--muted)]">
                    Hiện tại: <strong className="text-[var(--cyan)]">{pollingHz} Hz</strong>
                  </span>
                  <span className="text-[var(--muted)]">
                    Tối đa: <strong className="text-emerald-300">{maxPollingHz} Hz</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={clearPadCanvas}
                  className="liquid-glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1 font-hud text-[11px] font-semibold text-[var(--text)] cursor-pointer"
                >
                  <Eraser className="h-3 w-3" />
                  Xóa nét
                </button>
              </div>

              <div className="relative flex-1 min-h-[170px] rounded-2xl border border-[var(--border)] bg-slate-950/75 overflow-hidden">
                <canvas
                  ref={padCanvasRef}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drawingRef.current = true;
                    const rect = e.currentTarget.getBoundingClientRect();
                    lastPtRef.current = {
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                    };
                  }}
                  onPointerUp={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                    drawingRef.current = false;
                    lastPtRef.current = null;
                  }}
                  onPointerCancel={() => {
                    drawingRef.current = false;
                    lastPtRef.current = null;
                  }}
                  onPointerMove={handlePointerMovePad}
                  className="h-full w-full touch-none cursor-crosshair block"
                />
                <div className="pointer-events-none absolute bottom-2 left-3 font-hud text-[10px] text-slate-400">
                  Nhấn giữ &amp; kéo vẽ khắp khung để kiểm tra vùng liệt Touchpad
                </div>
              </div>
            </div>
          </section>

          {/* Recent Key Event Stream (hidden in fullscreen to keep center clean) */}
          {!isFullscreen && (
            <section className="hud-frame hud-chamfer-sm p-4 space-y-2">
              <div className="flex items-center gap-2 font-hud text-xs font-bold text-[var(--cyan)]">
                <Keyboard className="h-4 w-4" />
                Lịch sử phím vừa bấm (10 sự kiện gần nhất)
              </div>
              {recentLogs.length === 0 ? (
                <p className="text-xs text-[var(--muted)]">
                  Nhấn bất kỳ phím nào hoặc click chuột ở trên để bắt đầu kiểm tra...
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {recentLogs.map((entry) => (
                    <span
                      key={entry.id}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-hud text-[11px] ${
                        entry.chatter
                          ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                          : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
                      }`}
                    >
                      <strong>{entry.code}</strong>
                      <span className="text-[var(--muted)]">({entry.key})</span>
                      {entry.intervalMs !== null && (
                        <span className="text-[10px] opacity-75">
                          {entry.intervalMs}ms
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </DiagnosticShell>
  );
}
