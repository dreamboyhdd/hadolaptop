"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Cpu,
  HardDrive,
  Info,
  Layers,
  MonitorPlay,
  Play,
  Square,
} from "lucide-react";
import { DiagnosticShell } from "./DiagnosticShell";

type PerfTab = "cpu" | "gpu" | "ram" | "ssd";

const CPU_WORKER_SOURCE = `
self.onmessage = function(e) {
  const { mode, durationMs } = e.data;
  const end = performance.now() + durationMs;
  let ops = 0;
  let n = 100003;
  while (performance.now() < end) {
    // Prime sieve + trig mix for realistic ALU/FPU load
    let isPrime = true;
    const limit = Math.floor(Math.sqrt(n));
    for (let i = 3; i <= limit; i += 2) {
      if (n % i === 0) { isPrime = false; break; }
    }
    if (isPrime) ops += 1;
    n += 2;
    if (n > 250000) n = 100003;
    Math.sin(n) * Math.cos(n);
    ops += 1;
  }
  self.postMessage({ ops });
};
`;

export function PerformanceTesterClient() {
  const [tab, setTab] = useState<PerfTab>("cpu");

  // CPU state
  const [cpuThreads, setCpuThreads] = useState<number>(4);
  const [cpuBenchRunning, setCpuBenchRunning] = useState(false);
  const [singleScore, setSingleScore] = useState<number | null>(null);
  const [multiScore, setMultiScore] = useState<number | null>(null);
  const [stressRunning, setStressRunning] = useState(false);
  const [stressThreadRatio, setStressThreadRatio] = useState<0.5 | 1>(1);
  const [stressMinutes, setStressMinutes] = useState<1 | 3 | 5>(1);
  const [stressRemainingSec, setStressRemainingSec] = useState(0);
  const stressWorkersRef = useRef<Worker[]>([]);
  const stressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // GPU state
  const [gpuInfo, setGpuInfo] = useState({
    renderer: "Đang nhận diện...",
    vendor: "—",
    webgl2: false,
    webgpu: false,
    maxTex: 0,
  });
  const [gpuLoad, setGpuLoad] = useState<"light" | "medium" | "heavy">("medium");
  const [gpuRunning, setGpuRunning] = useState(false);
  const [gpuFps, setGpuFps] = useState({ current: 0, avg: 0, min: 0 });
  const gpuCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gpuRafRef = useRef<number>(0);

  // RAM state
  const [ramEstimate, setRamEstimate] = useState<number | null>(null);
  const [ramRunning, setRamRunning] = useState(false);
  const [ramSizeMb, setRamSizeMb] = useState<256 | 512>(256);
  const [ramResult, setRamResult] = useState<{
    writeGbS: number;
    readGbS: number;
    elapsedMs: number;
  } | null>(null);
  const [ramError, setRamError] = useState<string | null>(null);

  // SSD / Storage state
  const [storageQuota, setStorageQuota] = useState<{
    usageGb: number;
    quotaGb: number;
  } | null>(null);
  const [ssdSizeMb, setSsdSizeMb] = useState<64 | 128>(64);
  const [ssdRunning, setSsdRunning] = useState(false);
  const [ssdStatus, setSsdStatus] = useState<string>("");
  const [ssdResult, setSsdResult] = useState<{
    writeMbS: number;
    readMbS: number;
  } | null>(null);
  const [ssdError, setSsdError] = useState<string | null>(null);

  // Detect hardware on mount
  useEffect(() => {
    setCpuThreads(navigator.hardwareConcurrency || 4);
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      gpu?: unknown;
    };
    if (typeof nav.deviceMemory === "number") {
      setRamEstimate(nav.deviceMemory);
    }

    // GPU info
    try {
      const c = document.createElement("canvas");
      const gl2 = c.getContext("webgl2");
      const gl = gl2 || c.getContext("webgl");
      if (gl) {
        const dbg = gl.getExtension("WEBGL_debug_renderer_info");
        setGpuInfo({
          renderer: dbg
            ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
            : String(gl.getParameter(gl.RENDERER)),
          vendor: dbg
            ? String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL))
            : String(gl.getParameter(gl.VENDOR)),
          webgl2: Boolean(gl2),
          webgpu: Boolean(nav.gpu),
          maxTex: Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0),
        });
      }
    } catch {
      // Ignore
    }

    // Storage estimate
    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          setStorageQuota({
            usageGb: Math.round(((est.usage || 0) / 1024 ** 3) * 100) / 100,
            quotaGb: Math.round(((est.quota || 0) / 1024 ** 3) * 10) / 10,
          });
        })
        .catch(() => {});
    }
  }, []);

  const stopCpuStress = useCallback(() => {
    stressWorkersRef.current.forEach((w) => w.terminate());
    stressWorkersRef.current = [];
    if (stressTimerRef.current) {
      clearInterval(stressTimerRef.current);
      stressTimerRef.current = null;
    }
    setStressRunning(false);
    setStressRemainingSec(0);
  }, []);

  useEffect(() => {
    return () => {
      stopCpuStress();
      cancelAnimationFrame(gpuRafRef.current);
    };
  }, [stopCpuStress]);

  // CPU Benchmark (Single + Multi)
  const runCpuBenchmark = async () => {
    stopCpuStress();
    setCpuBenchRunning(true);
    setSingleScore(null);
    setMultiScore(null);

    const blob = new Blob([CPU_WORKER_SOURCE], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);

    const runBatch = (workersCount: number, durationMs: number) =>
      new Promise<number>((resolve) => {
        let done = 0;
        let totalOps = 0;
        for (let i = 0; i < workersCount; i++) {
          const w = new Worker(url);
          w.onmessage = (e) => {
            totalOps += Number(e.data?.ops || 0);
            w.terminate();
            done += 1;
            if (done === workersCount) resolve(totalOps);
          };
          w.postMessage({ mode: "bench", durationMs });
        }
      });

    try {
      const singleOps = await runBatch(1, 2200);
      setSingleScore(Math.round(singleOps / 1000));
      const multiOps = await runBatch(cpuThreads, 2500);
      setMultiScore(Math.round(multiOps / 1000));
    } finally {
      URL.revokeObjectURL(url);
      setCpuBenchRunning(false);
    }
  };

  // CPU Stress Test
  const startCpuStress = () => {
    stopCpuStress();
    const count = Math.max(1, Math.round(cpuThreads * stressThreadRatio));
    const durationSec = stressMinutes * 60;
    const blob = new Blob([CPU_WORKER_SOURCE], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);

    const workers: Worker[] = [];
    for (let i = 0; i < count; i++) {
      const w = new Worker(url);
      w.postMessage({ mode: "stress", durationMs: durationSec * 1000 });
      workers.push(w);
    }
    URL.revokeObjectURL(url);
    stressWorkersRef.current = workers;
    setStressRemainingSec(durationSec);
    setStressRunning(true);

    stressTimerRef.current = setInterval(() => {
      setStressRemainingSec((prev) => {
        if (prev <= 1) {
          stopCpuStress();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // GPU WebGL Stress Loop
  useEffect(() => {
    if (!gpuRunning) {
      cancelAnimationFrame(gpuRafRef.current);
      return;
    }
    const canvas = gpuCanvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return;

    const particleCount =
      gpuLoad === "light" ? 8000 : gpuLoad === "medium" ? 28000 : 75000;

    const vsSrc = `
      attribute vec2 aPos;
      attribute vec3 aColor;
      uniform float uTime;
      varying vec3 vColor;
      void main() {
        float angle = uTime * 0.8 + length(aPos) * 4.0;
        mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
        vec2 p = rot * aPos;
        gl_Position = vec4(p, 0.0, 1.0);
        gl_PointSize = 2.5;
        vColor = aColor;
      }
    `;
    const fsSrc = `
      precision mediump float;
      varying vec3 vColor;
      void main() {
        gl_FragColor = vec4(vColor, 0.85);
      }
    `;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const data = new Float32Array(particleCount * 5);
    for (let i = 0; i < particleCount; i++) {
      const r = Math.random() * 0.92;
      const theta = Math.random() * Math.PI * 2;
      data[i * 5 + 0] = Math.cos(theta) * r;
      data[i * 5 + 1] = Math.sin(theta) * r;
      data[i * 5 + 2] = 0.2 + 0.8 * Math.random();
      data[i * 5 + 3] = 0.4 + 0.6 * Math.random();
      data[i * 5 + 4] = 0.8 + 0.2 * Math.random();
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, "aPos");
    const aColor = gl.getAttribLocation(prog, "aColor");
    const uTime = gl.getUniformLocation(prog, "uTime");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(aColor);
    gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 20, 8);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    let frames = 0;
    let lastSec = performance.now();
    const samples: number[] = [];

    const render = (now: number) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.02, 0.03, 0.07, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, now * 0.001);
      // Multiple draw passes in heavy mode to stress fragment/vertex shader
      const passes = gpuLoad === "heavy" ? 4 : gpuLoad === "medium" ? 2 : 1;
      for (let p = 0; p < passes; p++) {
        gl.drawArrays(gl.POINTS, 0, particleCount);
      }

      frames += 1;
      if (now - lastSec >= 500) {
        const fps = Math.round((frames * 1000) / (now - lastSec));
        samples.push(fps);
        const avg = Math.round(
          samples.reduce((a, b) => a + b, 0) / samples.length
        );
        const min = Math.min(...samples);
        setGpuFps({ current: fps, avg, min });
        frames = 0;
        lastSec = now;
      }
      gpuRafRef.current = requestAnimationFrame(render);
    };

    gpuRafRef.current = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(gpuRafRef.current);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [gpuRunning, gpuLoad]);

  // RAM Bandwidth Test
  const runRamBenchmark = () => {
    setRamError(null);
    setRamRunning(true);
    setRamResult(null);

    setTimeout(() => {
      try {
        const bytes = ramSizeMb * 1024 * 1024;
        const len = bytes / 8; // Float64Array = 8 bytes/element
        const arr = new Float64Array(len);

        const t0 = performance.now();
        for (let i = 0; i < len; i++) {
          arr[i] = i * 1.0001;
        }
        const t1 = performance.now();

        let sum = 0;
        for (let i = 0; i < len; i++) {
          sum += arr[i];
        }
        const t2 = performance.now();
        if (sum < 0) console.log(sum);

        const writeSec = Math.max(0.001, (t1 - t0) / 1000);
        const readSec = Math.max(0.001, (t2 - t1) / 1000);
        const gb = bytes / 1024 ** 3;

        setRamResult({
          writeGbS: Math.round((gb / writeSec) * 100) / 100,
          readGbS: Math.round((gb / readSec) * 100) / 100,
          elapsedMs: Math.round(t2 - t0),
        });
      } catch (err) {
        setRamError(
          `Không thể cấp phát ${ramSizeMb}MB RAM trong tab trình duyệt: ${
            err instanceof Error ? err.message : "Bộ nhớ bị giới hạn"
          }`
        );
      } finally {
        setRamRunning(false);
      }
    }, 50);
  };

  // SSD OPFS Read/Write Benchmark
  const runSsdBenchmark = async () => {
    setSsdError(null);
    setSsdResult(null);

    if (!navigator.storage?.getDirectory) {
      setSsdError(
        "Trình duyệt không hỗ trợ Origin Private File System (OPFS). Hãy dùng Chrome / Edge / Firefox bản mới."
      );
      return;
    }

    setSsdRunning(true);
    setSsdStatus(`Đang tạo khối dữ liệu ${ssdSizeMb} MB...`);

    const fileName = `diag_ssd_bench_${Date.now()}.bin`;
    try {
      const root = await navigator.storage.getDirectory();
      const handle = await root.getFileHandle(fileName, { create: true });

      const chunkSize = 4 * 1024 * 1024; // 4MB chunk
      const chunks = ssdSizeMb / 4;
      const buf = new Uint8Array(chunkSize);
      for (let i = 0; i < chunkSize; i += 64) buf[i] = i & 255;

      // Write benchmark
      setSsdStatus(`Đang ghi tuần tự ${ssdSizeMb} MB xuống ổ cứng...`);
      const writable = await handle.createWritable();
      const wStart = performance.now();
      for (let c = 0; c < chunks; c++) {
        await writable.write(buf);
      }
      await writable.close();
      const wEnd = performance.now();

      // Read benchmark
      setSsdStatus(`Đang đọc lại ${ssdSizeMb} MB để đo tốc độ đọc...`);
      const rStart = performance.now();
      const file = await handle.getFile();
      const ab = await file.arrayBuffer();
      const rEnd = performance.now();
      if (ab.byteLength === 0) throw new Error("Empty read");

      const writeSec = Math.max(0.001, (wEnd - wStart) / 1000);
      const readSec = Math.max(0.001, (rEnd - rStart) / 1000);

      setSsdResult({
        writeMbS: Math.round((ssdSizeMb / writeSec) * 10) / 10,
        readMbS: Math.round((ssdSizeMb / readSec) * 10) / 10,
      });

      // Cleanup temporary file immediately
      await root.removeEntry(fileName);
      setSsdStatus("Hoàn tất & đã dọn sạch file tạm.");
    } catch (err) {
      setSsdError(
        `Không thể chạy OPFS Benchmark: ${
          err instanceof Error ? err.message : "Lỗi quyền ghi"
        }`
      );
      try {
        const root = await navigator.storage.getDirectory();
        await root.removeEntry(fileName);
      } catch {
        // Ignore cleanup error
      }
    } finally {
      setSsdRunning(false);
    }
  };

  return (
    <DiagnosticShell
      toolId="hieu-nang"
      title="Kiểm Tra Hiệu Năng CPU, GPU, RAM & SSD"
      subtitle="Ép tải CPU đa luồng để kiểm tra quạt tản nhiệt, chạy GPU WebGL 3D đo FPS, đo băng thông RAM và tốc độ đọc/ghi ổ đĩa OPFS trực tiếp trên trình duyệt."
    >
      <div className="space-y-4">
        {/* Sub-Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "cpu", label: "CPU & Quạt Tản Nhiệt", icon: Cpu },
              { id: "gpu", label: "GPU 3D & FPS", icon: MonitorPlay },
              { id: "ram", label: "RAM Bandwidth", icon: Layers },
              { id: "ssd", label: "SSD / Ổ Cứng", icon: HardDrive },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-hud text-xs font-bold cursor-pointer transition-all ${
                  tab === item.id
                    ? "liquid-glass-pill-active text-[var(--cyan)]"
                    : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* CPU TAB */}
        {tab === "cpu" && (
          <div className="space-y-4">
            <section className="hud-frame hud-chamfer p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-hud text-sm font-bold text-[var(--cyan)]">
                    1. Chấm điểm CPU (Single-Core &amp; Multi-Core)
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    Hệ thống nhận diện:{" "}
                    <strong className="text-[var(--text)]">
                      {cpuThreads} luồng (Logical Cores)
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={cpuBenchRunning || stressRunning}
                  onClick={runCpuBenchmark}
                  className="hud-btn-cyan hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2 font-hud text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  {cpuBenchRunning ? "Đang chấm điểm (~5s)..." : "Chạy Benchmark CPU"}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                <div className="liquid-glass rounded-xl p-3.5">
                  <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                    Số luồng CPU
                  </div>
                  <div className="text-2xl font-extrabold font-hud text-[var(--text)]">
                    {cpuThreads}
                  </div>
                </div>
                <div className="liquid-glass rounded-xl p-3.5">
                  <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                    Điểm Đơn Nhân (Single)
                  </div>
                  <div className="text-2xl font-extrabold font-hud text-[var(--cyan)]">
                    {singleScore !== null ? singleScore.toLocaleString("vi-VN") : "—"}
                  </div>
                </div>
                <div className="liquid-glass rounded-xl p-3.5">
                  <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                    Điểm Đa Nhân (Multi)
                  </div>
                  <div className="text-2xl font-extrabold font-hud text-emerald-300">
                    {multiScore !== null ? multiScore.toLocaleString("vi-VN") : "—"}
                  </div>
                </div>
              </div>
            </section>

            {/* Stress Test */}
            <section className="hud-frame hud-chamfer p-5 space-y-4">
              <div className="space-y-1">
                <h2 className="font-hud text-sm font-bold text-[var(--amber)] flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  2. CPU Stress Test (Ép tải test quạt tản nhiệt &amp; độ ổn định)
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Chạy ép tải liên tục bằng Web Workers để nghe tiếng quạt (có bị kêu cạch cạch không), kiểm tra độ nóng chiếu nghỉ tay và kiểm tra xem máy có bị tụt xung / sập nguồn khi tải nặng.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-[var(--muted)]">Mức tải:</span>
                  <button
                    type="button"
                    disabled={stressRunning}
                    onClick={() => setStressThreadRatio(0.5)}
                    className={`rounded-lg px-3 py-1.5 font-hud font-bold cursor-pointer ${
                      stressThreadRatio === 0.5
                        ? "liquid-glass-pill-active text-[var(--cyan)]"
                        : "liquid-glass-pill text-[var(--muted)]"
                    }`}
                  >
                    50% ({Math.max(1, Math.round(cpuThreads * 0.5))} luồng)
                  </button>
                  <button
                    type="button"
                    disabled={stressRunning}
                    onClick={() => setStressThreadRatio(1)}
                    className={`rounded-lg px-3 py-1.5 font-hud font-bold cursor-pointer ${
                      stressThreadRatio === 1
                        ? "liquid-glass-pill-active text-[var(--cyan)]"
                        : "liquid-glass-pill text-[var(--muted)]"
                    }`}
                  >
                    100% ({cpuThreads} luồng)
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[var(--muted)]">Thời gian:</span>
                  {([1, 3, 5] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={stressRunning}
                      onClick={() => setStressMinutes(m)}
                      className={`rounded-lg px-2.5 py-1.5 font-hud font-bold cursor-pointer ${
                        stressMinutes === m
                          ? "liquid-glass-pill-active text-[var(--amber)]"
                          : "liquid-glass-pill text-[var(--muted)]"
                      }`}
                    >
                      {m} phút
                    </button>
                  ))}
                </div>

                {!stressRunning ? (
                  <button
                    type="button"
                    disabled={cpuBenchRunning}
                    onClick={startCpuStress}
                    className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold cursor-pointer ml-auto"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Bắt đầu Stress CPU
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCpuStress}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400 bg-rose-500/25 px-4 py-2 font-hud text-xs font-bold text-rose-200 animate-pulse cursor-pointer ml-auto"
                  >
                    <Square className="h-3.5 w-3.5" />
                    Dừng Stress ({Math.floor(stressRemainingSec / 60)}:
                    {String(stressRemainingSec % 60).padStart(2, "0")})
                  </button>
                )}
              </div>
            </section>
          </div>
        )}

        {/* GPU TAB */}
        {tab === "gpu" && (
          <section className="hud-frame hud-chamfer p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-hud text-sm font-bold text-[var(--cyan)]">
                  Card Đồ Họa &amp; WebGL 3D Stress Benchmark
                </h2>
                <p className="text-xs text-[var(--text)] font-semibold">
                  {gpuInfo.renderer}
                </p>
                <p className="text-[11px] text-[var(--muted)]">
                  WebGL2: {gpuInfo.webgl2 ? "Có" : "Không"} • WebGPU:{" "}
                  {gpuInfo.webgpu ? "Có" : "Chưa bật"} • Max Texture:{" "}
                  {gpuInfo.maxTex}px
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: "light", label: "Nhẹ (8k hạt)" },
                    { id: "medium", label: "Trung bình (28k)" },
                    { id: "heavy", label: "Nặng (75k × 4)" },
                  ] as const
                ).map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setGpuLoad(lvl.id)}
                    className={`rounded-xl px-3 py-1.5 font-hud text-xs font-bold cursor-pointer ${
                      gpuLoad === lvl.id
                        ? "liquid-glass-pill-active text-[var(--cyan)]"
                        : "liquid-glass-pill text-[var(--muted)]"
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setGpuRunning((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-hud text-xs font-bold cursor-pointer ${
                    gpuRunning
                      ? "border border-rose-400 bg-rose-500/20 text-rose-200"
                      : "hud-btn-cyan hud-chamfer-sm"
                  }`}
                >
                  {gpuRunning ? (
                    <>
                      <Square className="h-3.5 w-3.5" /> Dừng GPU Test
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" /> Chạy 3D Stress
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="liquid-glass rounded-xl p-3">
                <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                  FPS hiện tại
                </div>
                <div className="text-xl font-extrabold font-hud text-[var(--cyan)]">
                  {gpuFps.current} FPS
                </div>
              </div>
              <div className="liquid-glass rounded-xl p-3">
                <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                  FPS Trung bình
                </div>
                <div className="text-xl font-extrabold font-hud text-emerald-300">
                  {gpuFps.avg} FPS
                </div>
              </div>
              <div className="liquid-glass rounded-xl p-3">
                <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                  FPS Thấp nhất (Min)
                </div>
                <div className="text-xl font-extrabold font-hud text-[var(--amber)]">
                  {gpuFps.min} FPS
                </div>
              </div>
            </div>

            <div className="relative h-72 sm:h-80 w-full rounded-2xl border border-[var(--border)] bg-[#050811] overflow-hidden flex items-center justify-center">
              <canvas
                ref={gpuCanvasRef}
                width={960}
                height={360}
                className={`h-full w-full ${gpuRunning ? "block" : "hidden"}`}
              />
              {!gpuRunning && (
                <p className="text-xs text-[var(--muted)] text-center px-4">
                  Bấm <strong>Chạy 3D Stress</strong> để ép tải GPU và quan sát FPS (nếu thấy rác hình, sọc màu hoặc giật đứng hình là dấu hiệu lỗi VGA).
                </p>
              )}
            </div>
          </section>
        )}

        {/* RAM TAB */}
        {tab === "ram" && (
          <section className="hud-frame hud-chamfer p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-hud text-sm font-bold text-[var(--cyan)]">
                  Kiểm Tra RAM &amp; Băng Thông Bộ Nhớ
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Trình duyệt báo cáo:{" "}
                  <strong className="text-[var(--text)]">
                    {ramEstimate ? `~≥ ${ramEstimate} GB RAM` : "Ẩn bởi trình duyệt"}
                  </strong>{" "}
                  (Lưu ý: Chrome/Edge tự giới hạn hiển thị tối đa 8GB để chống tracking; dùng mục{" "}
                  <strong>Wi-Fi &amp; Cấu Hình Sâu</strong> để xem dung lượng &amp; bus từng thanh RAM).
                </p>
              </div>

              <div className="flex items-center gap-2">
                {([256, 512] as const).map((mb) => (
                  <button
                    key={mb}
                    type="button"
                    disabled={ramRunning}
                    onClick={() => setRamSizeMb(mb)}
                    className={`rounded-xl px-3 py-1.5 font-hud text-xs font-bold cursor-pointer ${
                      ramSizeMb === mb
                        ? "liquid-glass-pill-active text-[var(--cyan)]"
                        : "liquid-glass-pill text-[var(--muted)]"
                    }`}
                  >
                    Khối {mb} MB
                  </button>
                ))}
                <button
                  type="button"
                  disabled={ramRunning}
                  onClick={runRamBenchmark}
                  className="hud-btn-cyan hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  {ramRunning ? "Đang đo..." : "Đo tốc độ RAM"}
                </button>
              </div>
            </div>

            {ramError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/15 p-3 text-xs text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{ramError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
              <div className="liquid-glass rounded-xl p-3.5">
                <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                  Tốc độ Ghi bộ nhớ
                </div>
                <div className="text-2xl font-extrabold font-hud text-[var(--cyan)]">
                  {ramResult ? `${ramResult.writeGbS} GB/s` : "—"}
                </div>
              </div>
              <div className="liquid-glass rounded-xl p-3.5">
                <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                  Tốc độ Đọc bộ nhớ
                </div>
                <div className="text-2xl font-extrabold font-hud text-emerald-300">
                  {ramResult ? `${ramResult.readGbS} GB/s` : "—"}
                </div>
              </div>
              <div className="liquid-glass rounded-xl p-3.5">
                <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                  Thời gian xử lý
                </div>
                <div className="text-2xl font-extrabold font-hud text-[var(--amber)]">
                  {ramResult ? `${ramResult.elapsedMs} ms` : "—"}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SSD TAB */}
        {tab === "ssd" && (
          <section className="hud-frame hud-chamfer p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-hud text-sm font-bold text-[var(--teal)]">
                  Đo Tốc Độ Đọc / Ghi Ổ Cứng (OPFS Benchmark)
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {storageQuota
                    ? `Bộ nhớ trình duyệt khả dụng: ${storageQuota.quotaGb} GB (đang dùng ${storageQuota.usageGb} GB).`
                    : "Ghi & đọc khối dữ liệu thực xuống ổ đĩa thông qua Origin Private File System, tự động xóa file tạm sau khi đo."}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {([64, 128] as const).map((mb) => (
                  <button
                    key={mb}
                    type="button"
                    disabled={ssdRunning}
                    onClick={() => setSsdSizeMb(mb)}
                    className={`rounded-xl px-3 py-1.5 font-hud text-xs font-bold cursor-pointer ${
                      ssdSizeMb === mb
                        ? "liquid-glass-pill-active text-[var(--cyan)]"
                        : "liquid-glass-pill text-[var(--muted)]"
                    }`}
                  >
                    File {mb} MB
                  </button>
                ))}
                <button
                  type="button"
                  disabled={ssdRunning}
                  onClick={runSsdBenchmark}
                  className="hud-btn-cyan hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  {ssdRunning ? "Đang đo..." : "Đo tốc độ SSD"}
                </button>
              </div>
            </div>

            {ssdStatus && (
              <div className="flex items-center gap-2 text-xs font-hud text-[var(--cyan)]">
                <Info className="h-4 w-4 shrink-0" />
                <span>{ssdStatus}</span>
              </div>
            )}

            {ssdError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/15 p-3 text-xs text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{ssdError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-center">
              <div className="liquid-glass rounded-xl p-4">
                <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                  Tốc độ Ghi thực tế (Write)
                </div>
                <div className="text-2xl font-extrabold font-hud text-[var(--amber)]">
                  {ssdResult ? `${ssdResult.writeMbS} MB/s` : "—"}
                </div>
              </div>
              <div className="liquid-glass rounded-xl p-4">
                <div className="text-[10.5px] font-hud uppercase text-[var(--muted)]">
                  Tốc độ Đọc thực tế (Read)
                </div>
                <div className="text-2xl font-extrabold font-hud text-emerald-300">
                  {ssdResult ? `${ssdResult.readMbS} MB/s` : "—"}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[var(--muted)]">
              Ghi chú: Tốc độ đo qua sandbox trình duyệt thường bị giới hạn bởi lớp bảo mật và cache hệ điều hành (chủ yếu dùng để kiểm tra độ phản hồi mượt hay nghẽn ổ đĩa). Để xem tên model SSD &amp; tình trạng S.M.A.R.T (Healthy/Warning), hãy dùng mục <strong>Wi-Fi &amp; Cấu Hình Sâu</strong>.
            </p>
          </section>
        )}
      </div>
    </DiagnosticShell>
  );
}
