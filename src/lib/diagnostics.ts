export type DiagnosticToolId =
  | "ban-phim"
  | "man-hinh"
  | "camera"
  | "micro"
  | "loa"
  | "pin"
  | "hieu-nang"
  | "ket-noi";

export type TestStatus = "untested" | "pass" | "fail";

export interface DiagnosticCheckItem {
  status: TestStatus;
  note: string;
  updatedAt: string;
}

export type DiagnosticChecklistMap = Partial<
  Record<DiagnosticToolId, DiagnosticCheckItem>
>;

export interface DiagnosticToolMeta {
  id: DiagnosticToolId;
  href: string;
  title: string;
  shortTitle: string;
  description: string;
  highlights: string[];
  accent: "cyan" | "amber" | "teal" | "purple";
}

export const DIAGNOSTIC_TOOLS: DiagnosticToolMeta[] = [
  {
    id: "ban-phim",
    href: "/test/ban-phim",
    title: "Bàn Phím, Chuột & Touchpad",
    shortTitle: "Phím & Chuột",
    description:
      "Test liệt phím, kẹt phím, nhảy đúp, NKRO kết hợp kiểm tra nút chuột (L/M/R/Back/Fwd), lỗi double-click, Polling Rate và vùng liệt Touchpad.",
    highlights: ["Fullsize / TKL / Mac", "Chuột & Double-Click", "Bảng vẽ Touchpad"],
    accent: "cyan",
  },
  {
    id: "man-hinh",
    href: "/test/man-hinh",
    title: "Màn Hình & Cảm Ứng",
    shortTitle: "Màn hình",
    description:
      "Soi điểm chết, hở sáng, ám màu, dải màu Gradient, độ sắc nét, bóng mờ chuyển động, đo tần số quét Hz và test cảm ứng đa điểm.",
    highlights: ["10 màu điểm chết & Hở sáng", "Đo Hz thực tế (60–240Hz)", "Cảm ứng đa điểm"],
    accent: "purple",
  },
  {
    id: "camera",
    href: "/test/camera",
    title: "Kiểm Tra Camera",
    shortTitle: "Camera",
    description:
      "Xem trực tiếp webcam với độ phân giải thực, FPS thực tế, chuyển đổi nhiều camera, lật gương, lưới căn góc và chụp ảnh test.",
    highlights: ["Độ phân giải & FPS thực", "Chọn nhiều camera", "Chụp ảnh & Toàn màn hình"],
    accent: "amber",
  },
  {
    id: "micro",
    href: "/test/micro",
    title: "Kiểm Tra Micro",
    shortTitle: "Micro",
    description:
      "Hiển thị sóng âm & cường độ dB theo thời gian thực, tùy chọn tắt lọc ồn và ghi âm nghe lại ngay để kiểm tra mic rè/nhỏ.",
    highlights: ["Sóng âm & dB real-time", "Ghi âm & Nghe lại ngay", "Bật/tắt lọc ồn gốc"],
    accent: "cyan",
  },
  {
    id: "loa",
    href: "/test/loa",
    title: "Loa & Nhạc Không Quảng Cáo",
    shortTitle: "Loa",
    description:
      "Test kênh loa Trái/Phải/Stereo, quét dải tần 20Hz–20kHz phát hiện rè màng loa và phát nhạc test sạch 100% không quảng cáo.",
    highlights: ["Loa Trái / Phải / Balance", "Quét tần số soi rè loa", "Nhạc test 0% quảng cáo"],
    accent: "teal",
  },
  {
    id: "pin",
    href: "/test/pin",
    title: "Pin & Độ Chai Pin",
    shortTitle: "Pin",
    description:
      "Theo dõi tốc độ tụt pin trực tiếp và phân tích file battery-report.html của Windows để đọc chính xác % chai pin & số lần sạc.",
    highlights: ["Theo dõi tụt pin live", "Đọc battery-report.html", "Tính % Chai pin & Cycle"],
    accent: "amber",
  },
  {
    id: "hieu-nang",
    href: "/test/hieu-nang",
    title: "CPU, GPU, RAM & SSD",
    shortTitle: "CPU/GPU/SSD",
    description:
      "Stress test CPU đa luồng (test quạt/nhiệt), GPU WebGL 3D FPS, đo băng thông RAM và tốc độ đọc/ghi ổ cứng OPFS.",
    highlights: ["CPU Stress 100% tải", "GPU 3D FPS Benchmark", "RAM & SSD Speed Test"],
    accent: "cyan",
  },
  {
    id: "ket-noi",
    href: "/test/ket-noi",
    title: "Wi-Fi & Bluetooth",
    shortTitle: "Wi-Fi / BT",
    description:
      "Đo độ ổn định card Wi-Fi (Ping, Jitter, Packet Loss 20–50 gói) và quét thiết bị Bluetooth xung quanh để kiểm tra card thu phát không dây.",
    highlights: ["Ping & Jitter Wi-Fi", "Kiểm tra card Bluetooth", "Quét thiết bị quanh máy"],
    accent: "cyan",
  },
];

export const DIAGNOSTIC_STORAGE_KEY = "laptop_tb_diagnostics_checklist_v1";

export function loadChecklist(): DiagnosticChecklistMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(DIAGNOSTIC_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveChecklist(map: DiagnosticChecklistMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DIAGNOSTIC_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent("diagnostics:checklist-updated"));
  } catch {
    // Ignore storage quota errors
  }
}

export function updateChecklistItem(
  toolId: DiagnosticToolId,
  status: TestStatus,
  note?: string
): DiagnosticChecklistMap {
  const current = loadChecklist();
  const prev = current[toolId];
  const next: DiagnosticChecklistMap = {
    ...current,
    [toolId]: {
      status,
      note: note !== undefined ? note : prev?.note || "",
      updatedAt: new Date().toISOString(),
    },
  };
  saveChecklist(next);
  return next;
}

export function clearChecklist(): DiagnosticChecklistMap {
  saveChecklist({});
  return {};
}

export interface QuickHardwareSnapshot {
  os: string;
  browser: string;
  cpuThreads: number | null;
  memoryGbEstimate: number | null;
  gpuRenderer: string;
  screenResolution: string;
  dpr: number;
  colorDepth: number;
  wideGamutP3: boolean;
  hdrSupport: boolean;
  touchPoints: number;
  batterySupported: boolean;
  batteryLevel: number | null;
  batteryCharging: boolean | null;
}

export function detectQuickHardwareSync(): QuickHardwareSnapshot {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      os: "Đang nhận diện...",
      browser: "Đang nhận diện...",
      cpuThreads: null,
      memoryGbEstimate: null,
      gpuRenderer: "Đang nhận diện...",
      screenResolution: "—",
      dpr: 1,
      colorDepth: 24,
      wideGamutP3: false,
      hdrSupport: false,
      touchPoints: 0,
      batterySupported: false,
      batteryLevel: null,
      batteryCharging: null,
    };
  }

  const ua = navigator.userAgent;
  let os = "Khác";
  if (/Windows NT 10\.0/i.test(ua)) os = "Windows 10 / 11";
  else if (/Windows NT/i.test(ua)) os = "Windows";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS / iPadOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "Trình duyệt Web";
  if (/Edg\//i.test(ua)) browser = "Microsoft Edge";
  else if (/OPR\//i.test(ua)) browser = "Opera";
  else if (/Chrome\//i.test(ua)) browser = "Google Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Mozilla Firefox";
  else if (/Safari\//i.test(ua)) browser = "Safari";

  let gpuRenderer = "Không đọc được (WebGL tắt)";
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
    if (gl) {
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      if (dbg) {
        const renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
        if (renderer) gpuRenderer = String(renderer);
      } else {
        gpuRenderer = String(gl.getParameter(gl.RENDERER) || "WebGL GPU");
      }
    }
  } catch {
    // Ignore WebGL failure
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    getBattery?: () => Promise<{ level: number; charging: boolean }>;
  };

  const dpr = Math.round((window.devicePixelRatio || 1) * 100) / 100;
  const physicalW = Math.round(window.screen.width * dpr);
  const physicalH = Math.round(window.screen.height * dpr);

  return {
    os,
    browser,
    cpuThreads: typeof navigator.hardwareConcurrency === "number" ? navigator.hardwareConcurrency : null,
    memoryGbEstimate: typeof nav.deviceMemory === "number" ? nav.deviceMemory : null,
    gpuRenderer,
    screenResolution: `${physicalW} × ${physicalH} (${window.screen.width}×${window.screen.height} @${dpr}x)`,
    dpr,
    colorDepth: window.screen.colorDepth || 24,
    wideGamutP3: window.matchMedia?.("(color-gamut: p3)")?.matches || false,
    hdrSupport: window.matchMedia?.("(dynamic-range: high)")?.matches || false,
    touchPoints: navigator.maxTouchPoints || 0,
    batterySupported: typeof nav.getBattery === "function",
    batteryLevel: null,
    batteryCharging: null,
  };
}
