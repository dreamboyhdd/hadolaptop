export type HeaderIconKey =
  | "laptop"
  | "scale"
  | "wand"
  | "repeat"
  | "calendar"
  | "wrench"
  | "newspaper"
  | "package"
  | "shield"
  | "credit-card"
  | "sparkles"
  | "phone";

export interface HeaderNavItem {
  id: string;
  label: string;
  href: string;
  iconKey: HeaderIconKey;
  enabled: boolean;
  mobileHighlight?: "default" | "gold";
  group?: string;
  description?: string;
}

export interface HeaderMenuConfig {
  showTopInfoBar?: boolean;
  topBarTrustText?: string;
  showCategoriesDropdown?: boolean;
  categoriesDropdownLabel?: string;
  primary: HeaderNavItem[];
  servicesDropdownLabel: string;
  showServicesDropdown: boolean;
  services: HeaderNavItem[];
  utilities?: HeaderNavItem[];
}

export interface HeaderMenuBackup {
  id: string;
  name: string;
  createdAt: string;
  source: "manual" | "auto";
  config: HeaderMenuConfig;
}

export const MAX_HEADER_MENU_BACKUPS = 20;

export function parseHeaderMenuBackupsJson(
  raw?: string | null
): HeaderMenuBackup[] {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (b): b is HeaderMenuBackup =>
          Boolean(b) &&
          typeof b === "object" &&
          typeof b.id === "string" &&
          typeof b.name === "string" &&
          Boolean(b.config) &&
          typeof b.config === "object"
      )
      .map((b) => ({
        id: b.id,
        name: b.name.trim() || "Bản sao lưu Menu",
        createdAt:
          typeof b.createdAt === "string" && b.createdAt
            ? b.createdAt
            : new Date().toISOString(),
        source: b.source === "auto" ? ("auto" as const) : ("manual" as const),
        config: {
          showTopInfoBar:
            typeof b.config.showTopInfoBar === "boolean"
              ? b.config.showTopInfoBar
              : DEFAULT_HEADER_MENU.showTopInfoBar,
          topBarTrustText:
            typeof b.config.topBarTrustText === "string"
              ? b.config.topBarTrustText
              : DEFAULT_HEADER_MENU.topBarTrustText,
          showCategoriesDropdown:
            typeof b.config.showCategoriesDropdown === "boolean"
              ? b.config.showCategoriesDropdown
              : DEFAULT_HEADER_MENU.showCategoriesDropdown,
          categoriesDropdownLabel:
            typeof b.config.categoriesDropdownLabel === "string" &&
            b.config.categoriesDropdownLabel.trim()
              ? b.config.categoriesDropdownLabel.trim()
              : DEFAULT_HEADER_MENU.categoriesDropdownLabel,
          primary: Array.isArray(b.config.primary) ? b.config.primary : [],
          servicesDropdownLabel:
            typeof b.config.servicesDropdownLabel === "string" &&
            b.config.servicesDropdownLabel.trim()
              ? b.config.servicesDropdownLabel.trim()
              : DEFAULT_HEADER_MENU.servicesDropdownLabel,
          showServicesDropdown:
            typeof b.config.showServicesDropdown === "boolean"
              ? b.config.showServicesDropdown
              : true,
          services: Array.isArray(b.config.services) ? b.config.services : [],
          utilities: Array.isArray(b.config.utilities)
            ? b.config.utilities
            : DEFAULT_HEADER_MENU.utilities,
        },
      }))
      .slice(0, MAX_HEADER_MENU_BACKUPS);
  } catch {
    return [];
  }
}

export const DEFAULT_HEADER_MENU: HeaderMenuConfig = {
  showTopInfoBar: true,
  topBarTrustText: "Kiểm định 15 bước · Bao test 7 ngày",
  showCategoriesDropdown: true,
  categoriesDropdownLabel: "Danh mục Laptop",
  primary: [
    { id: "nav-laptop", label: "Kho máy", href: "/laptop", iconKey: "laptop", enabled: true },
    { id: "nav-tradein", label: "Thu cũ đổi mới", href: "/thu-cu-doi-moi", iconKey: "repeat", enabled: true },
    { id: "nav-appt", label: "Đặt lịch", href: "/dat-lich", iconKey: "calendar", enabled: true },
    { id: "nav-blog", label: "Blog", href: "/tin-tuc", iconKey: "newspaper", enabled: true },
  ],
  servicesDropdownLabel: "Công cụ & Dịch vụ",
  showServicesDropdown: true,
  services: [
    {
      id: "srv-advisor",
      label: "Tư vấn Game / Phần mềm",
      href: "/tu-van-cau-hinh",
      iconKey: "wand",
      enabled: true,
      group: "Công cụ chọn & Test máy",
      description: "Gợi ý cấu hình chuẩn theo game & ngân sách",
    },
    {
      id: "srv-compare",
      label: "So sánh cấu hình",
      href: "/so-sanh",
      iconKey: "scale",
      enabled: true,
      group: "Công cụ chọn & Test máy",
      description: "Đặt tối đa 4 máy cạnh nhau so thông số",
    },
    {
      id: "srv-test-online",
      label: "Test Laptop Online",
      href: "/test",
      iconKey: "wrench",
      enabled: true,
      group: "Công cụ chọn & Test máy",
      description: "Kiểm tra màn hình, phím, loa, mic, pin tại chỗ",
    },
    {
      id: "srv-upgrade",
      label: "Bảng giá nâng cấp RAM/SSD",
      href: "/bang-gia-nang-cap",
      iconKey: "wrench",
      enabled: true,
      group: "Dịch vụ & Tài chính",
      description: "Giá linh kiện công khai, miễn phí công lắp",
    },
    {
      id: "srv-installment",
      label: "Ước tính trả góp 0%",
      href: "/tra-gop",
      iconKey: "credit-card",
      enabled: true,
      group: "Dịch vụ & Tài chính",
      description: "Tính nhanh tiền trả trước & khoản góp tháng",
    },
    {
      id: "srv-test15",
      label: "Quy trình test 15 bước",
      href: "/quy-trinh-test",
      iconKey: "shield",
      enabled: true,
      group: "Dịch vụ & Tài chính",
      description: "Kiểm định phần cứng chuẩn trước khi giao",
    },
    {
      id: "srv-order",
      label: "Tra cứu đơn hàng",
      href: "/tra-cuu-don-hang",
      iconKey: "package",
      enabled: true,
      group: "Tra cứu & Bảo hành",
      description: "Kiểm tra trạng thái & mã vận đơn theo SĐT",
    },
    {
      id: "srv-warranty",
      label: "Tra cứu bảo hành điện tử",
      href: "/tra-cuu-bao-hanh",
      iconKey: "shield",
      enabled: true,
      group: "Tra cứu & Bảo hành",
      description: "Xem thời hạn bảo hành theo SĐT / Serial",
    },
    {
      id: "srv-policy",
      label: "Chính sách bảo hành 7 ngày",
      href: "/chinh-sach-bao-hanh",
      iconKey: "shield",
      enabled: true,
      group: "Tra cứu & Bảo hành",
      description: "Bao test đổi trả & cam kết bảo hành rõ ràng",
    },
  ],
  utilities: [
    { id: "util-compare", label: "So sánh", href: "/so-sanh", iconKey: "scale", enabled: true },
    { id: "util-order", label: "Tra cứu đơn", href: "/tra-cuu-don-hang", iconKey: "package", enabled: true },
  ],
};

const DEFAULT_SERVICE_META_BY_HREF = new Map(
  DEFAULT_HEADER_MENU.services.map((s) => [
    s.href,
    { group: s.group || "Dịch vụ khác", description: s.description || "" },
  ])
);

function hydrateServiceItem(item: HeaderNavItem): HeaderNavItem {
  const fallback = DEFAULT_SERVICE_META_BY_HREF.get(item.href);
  return {
    ...item,
    group: item.group?.trim() || fallback?.group || "Dịch vụ & Hỗ trợ",
    description:
      item.description !== undefined
        ? item.description
        : fallback?.description || "",
  };
}

export interface HeaderServiceCluster {
  name: string;
  items: HeaderNavItem[];
}

export function groupHeaderServiceItems(
  items: HeaderNavItem[]
): HeaderServiceCluster[] {
  const map = new Map<string, HeaderNavItem[]>();
  for (const rawItem of items) {
    const item = hydrateServiceItem(rawItem);
    const key = item.group?.trim() || "Dịch vụ & Hỗ trợ";
    const list = map.get(key);
    if (list) list.push(item);
    else map.set(key, [item]);
  }
  return Array.from(map.entries()).map(([name, clusterItems]) => ({
    name,
    items: clusterItems,
  }));
}

export function parseHeaderMenuJson(raw?: string | null): HeaderMenuConfig {
  if (!raw || !raw.trim()) return DEFAULT_HEADER_MENU;
  try {
    const parsed = JSON.parse(raw) as Partial<HeaderMenuConfig>;
    if (parsed && typeof parsed === "object") {
      return {
        showTopInfoBar:
          typeof parsed.showTopInfoBar === "boolean"
            ? parsed.showTopInfoBar
            : true,
        topBarTrustText:
          typeof parsed.topBarTrustText === "string"
            ? parsed.topBarTrustText.trim()
            : DEFAULT_HEADER_MENU.topBarTrustText,
        showCategoriesDropdown:
          typeof parsed.showCategoriesDropdown === "boolean"
            ? parsed.showCategoriesDropdown
            : true,
        categoriesDropdownLabel:
          typeof parsed.categoriesDropdownLabel === "string" &&
          parsed.categoriesDropdownLabel.trim()
            ? parsed.categoriesDropdownLabel.trim()
            : DEFAULT_HEADER_MENU.categoriesDropdownLabel,
        primary:
          Array.isArray(parsed.primary) && parsed.primary.length > 0
            ? parsed.primary
            : DEFAULT_HEADER_MENU.primary,
        servicesDropdownLabel:
          typeof parsed.servicesDropdownLabel === "string" &&
          parsed.servicesDropdownLabel.trim()
            ? parsed.servicesDropdownLabel.trim()
            : DEFAULT_HEADER_MENU.servicesDropdownLabel,
        showServicesDropdown:
          typeof parsed.showServicesDropdown === "boolean"
            ? parsed.showServicesDropdown
            : true,
        services:
          Array.isArray(parsed.services) && parsed.services.length > 0
            ? parsed.services.map(hydrateServiceItem)
            : DEFAULT_HEADER_MENU.services,
        utilities: Array.isArray(parsed.utilities)
          ? parsed.utilities
          : DEFAULT_HEADER_MENU.utilities,
      };
    }
  } catch {
    // fallback
  }
  return DEFAULT_HEADER_MENU;
}

// ---------------------------------------------------------------------------
// 2. Installment Calculator Config (/tra-gop)
// ---------------------------------------------------------------------------
export interface InstallmentTenorOption {
  months: number;
  feePercent: number; // Phí chuyển đổi một lần (%) — vd: 0 hoặc 3.5
  monthlyRatePercent: number; // Lãi suất tháng (%) — vd: 0 cho 0% lãi suất
}

export interface InstallmentConfig {
  subtitle: string;
  minPrice: number;
  maxPrice: number;
  defaultDownPercent: number;
  downPercentOptions: number[];
  tenors: InstallmentTenorOption[];
  partnersText: string;
  notes: string[];
}

export const DEFAULT_INSTALLMENT_CONFIG: InstallmentConfig = {
  subtitle:
    "Chọn mẫu máy sẵn kho hoặc nhập mức giá mong muốn để xem ước tính số tiền trả trước và khoản góp hàng tháng.",
  minPrice: 5_000_000,
  maxPrice: 45_000_000,
  defaultDownPercent: 20,
  downPercentOptions: [0, 10, 20, 30, 40, 50],
  tenors: [
    { months: 3, feePercent: 0, monthlyRatePercent: 0 },
    { months: 6, feePercent: 0, monthlyRatePercent: 0 },
    { months: 9, feePercent: 0, monthlyRatePercent: 0 },
    { months: 12, feePercent: 0, monthlyRatePercent: 0 },
  ],
  partnersText:
    "Hỗ trợ trả góp qua thẻ tín dụng (0% lãi suất) hoặc căn cước công dân (duyệt nhanh trong 15 phút tại shop).",
  notes: [
    "Số liệu mang tính tham khảo; phí chuyển đổi thực tế (nếu có) phụ thuộc ngân hàng phát hành thẻ.",
    "Có thể kết hợp Thu cũ đổi mới để trừ thẳng vào khoản tiền trả trước.",
  ],
};

export function parseInstallmentConfigJson(raw?: string | null): InstallmentConfig {
  if (!raw || !raw.trim()) return DEFAULT_INSTALLMENT_CONFIG;
  try {
    const parsed = JSON.parse(raw) as Partial<InstallmentConfig>;
    if (parsed && typeof parsed === "object") {
      const tenors =
        Array.isArray(parsed.tenors) && parsed.tenors.length > 0
          ? parsed.tenors.map((t) => ({
              months: Math.max(1, Math.min(60, Number(t.months) || 6)),
              feePercent: Math.max(0, Math.min(50, Number(t.feePercent) || 0)),
              monthlyRatePercent: Math.max(
                0,
                Math.min(20, Number(t.monthlyRatePercent) || 0)
              ),
            }))
          : DEFAULT_INSTALLMENT_CONFIG.tenors;

      const downOpts =
        Array.isArray(parsed.downPercentOptions) &&
        parsed.downPercentOptions.length > 0
          ? parsed.downPercentOptions
              .map((n) => Math.max(0, Math.min(90, Number(n) || 0)))
              .filter((v, i, arr) => arr.indexOf(v) === i)
              .sort((a, b) => a - b)
          : DEFAULT_INSTALLMENT_CONFIG.downPercentOptions;

      return {
        subtitle: parsed.subtitle?.trim() || DEFAULT_INSTALLMENT_CONFIG.subtitle,
        minPrice: Math.max(1_000_000, Number(parsed.minPrice) || DEFAULT_INSTALLMENT_CONFIG.minPrice),
        maxPrice: Math.max(10_000_000, Number(parsed.maxPrice) || DEFAULT_INSTALLMENT_CONFIG.maxPrice),
        defaultDownPercent: Math.max(
          0,
          Math.min(80, Number(parsed.defaultDownPercent ?? DEFAULT_INSTALLMENT_CONFIG.defaultDownPercent))
        ),
        downPercentOptions: downOpts,
        tenors,
        partnersText:
          parsed.partnersText?.trim() || DEFAULT_INSTALLMENT_CONFIG.partnersText,
        notes:
          Array.isArray(parsed.notes) && parsed.notes.length > 0
            ? parsed.notes.map((n) => String(n).trim()).filter(Boolean)
            : DEFAULT_INSTALLMENT_CONFIG.notes,
      };
    }
  } catch {
    // fallback
  }
  return DEFAULT_INSTALLMENT_CONFIG;
}

// ---------------------------------------------------------------------------
// 3. Config Advisor Config (/tu-van-cau-hinh)
// ---------------------------------------------------------------------------
export interface AdvisorWorkloadOption {
  id: string;
  label: string;
  group: "game" | "software";
  minRam: number;
  needsDedicatedGpu: boolean;
  needsHighGpu: boolean;
}

export interface AdvisorBudgetOption {
  id: string;
  label: string;
  min: number;
  max: number | null; // null = không giới hạn trên
}

export interface ConfigAdvisorConfig {
  workloads: AdvisorWorkloadOption[];
  budgets: AdvisorBudgetOption[];
}

export const DEFAULT_CONFIG_ADVISOR: ConfigAdvisorConfig = {
  workloads: [
    { id: "esports", label: "Valorant / CS2 / Liên Minh / FC Online", group: "game", minRam: 8, needsDedicatedGpu: true, needsHighGpu: false },
    { id: "gtav", label: "GTA V / PUBG / Genshin Impact", group: "game", minRam: 16, needsDedicatedGpu: true, needsHighGpu: false },
    { id: "aaa", label: "Cyberpunk 2077 / Elden Ring / AAA", group: "game", minRam: 16, needsDedicatedGpu: true, needsHighGpu: true },
    { id: "office", label: "Word / Excel / Kế toán / Họp Zoom", group: "software", minRam: 8, needsDedicatedGpu: false, needsHighGpu: false },
    { id: "dev", label: "VS Code / Docker / Android Studio (IT)", group: "software", minRam: 16, needsDedicatedGpu: false, needsHighGpu: false },
    { id: "design2d", label: "Photoshop / Illustrator / Figma / CapCut", group: "software", minRam: 16, needsDedicatedGpu: false, needsHighGpu: false },
    { id: "video", label: "Premiere Pro / After Effects / DaVinci", group: "software", minRam: 16, needsDedicatedGpu: true, needsHighGpu: true },
    { id: "cad3d", label: "AutoCAD / Revit / SketchUp / Blender 3D", group: "software", minRam: 16, needsDedicatedGpu: true, needsHighGpu: true },
  ],
  budgets: [
    { id: "any", label: "Tất cả tầm giá", min: 0, max: null },
    { id: "under10", label: "Dưới 10 triệu", min: 0, max: 10_000_000 },
    { id: "10to15", label: "10 – 15 triệu", min: 10_000_000, max: 15_000_000 },
    { id: "15to22", label: "15 – 22 triệu", min: 15_000_000, max: 22_000_000 },
    { id: "over22", label: "Trên 22 triệu", min: 22_000_000, max: null },
  ],
};

export function parseConfigAdvisorJson(raw?: string | null): ConfigAdvisorConfig {
  if (!raw || !raw.trim()) return DEFAULT_CONFIG_ADVISOR;
  try {
    const parsed = JSON.parse(raw) as Partial<ConfigAdvisorConfig>;
    if (parsed && typeof parsed === "object") {
      return {
        workloads:
          Array.isArray(parsed.workloads) && parsed.workloads.length > 0
            ? parsed.workloads
            : DEFAULT_CONFIG_ADVISOR.workloads,
        budgets:
          Array.isArray(parsed.budgets) && parsed.budgets.length > 0
            ? parsed.budgets
            : DEFAULT_CONFIG_ADVISOR.budgets,
      };
    }
  } catch {
    // fallback
  }
  return DEFAULT_CONFIG_ADVISOR;
}

// ---------------------------------------------------------------------------
// 4. Trade-in Pricing Multipliers & Base Values (/thu-cu-doi-moi)
// ---------------------------------------------------------------------------
export interface TradeInPricingConfig {
  globalMultiplier: number; // Hệ số thị trường tổng (vd: 1.0 = chuẩn, 1.05 = tăng 5%)
  conditionMultipliers: {
    EXCELLENT: number;
    GOOD: number;
    FAIR: number;
    POOR: number;
  };
  cpuBase: {
    macM4: number;
    macM3: number;
    macM2: number;
    macM1: number;
    i9: number;
    i7: number;
    i5: number;
    i3: number;
    defaultBase: number;
  };
  gpuBonus: {
    rtx5080_4080: number;
    rtx5070_4070: number;
    rtx5060_4060: number;
    rtx5050_4050: number;
    rtx3050_2060: number;
    gtx1650_2050: number;
    gamingLineBonus: number;
  };
  adjustments: {
    fullboxBonus: number;
    replacementChargerDeduction: number;
    noChargerDeduction: number;
    brokenScreenDeduction: number;
    badBatteryDeduction: number;
  };
}

export const DEFAULT_TRADE_IN_PRICING: TradeInPricingConfig = {
  globalMultiplier: 1.0,
  conditionMultipliers: {
    EXCELLENT: 1.08,
    GOOD: 0.95,
    FAIR: 0.78,
    POOR: 0.58,
  },
  cpuBase: {
    macM4: 20_000_000,
    macM3: 16_500_000,
    macM2: 12_800_000,
    macM1: 9_500_000,
    i9: 14_000_000,
    i7: 8_500_000,
    i5: 6_000_000,
    i3: 3_800_000,
    defaultBase: 4_500_000,
  },
  gpuBonus: {
    rtx5080_4080: 9_500_000,
    rtx5070_4070: 5_500_000,
    rtx5060_4060: 3_800_000,
    rtx5050_4050: 2_600_000,
    rtx3050_2060: 1_600_000,
    gtx1650_2050: 900_000,
    gamingLineBonus: 1_200_000,
  },
  adjustments: {
    fullboxBonus: 400_000,
    replacementChargerDeduction: 350_000,
    noChargerDeduction: 600_000,
    brokenScreenDeduction: 900_000,
    badBatteryDeduction: 500_000,
  },
};

export function parseTradeInPricingJson(raw?: string | null): TradeInPricingConfig {
  if (!raw || !raw.trim()) return DEFAULT_TRADE_IN_PRICING;
  try {
    const parsed = JSON.parse(raw) as Partial<TradeInPricingConfig>;
    if (parsed && typeof parsed === "object") {
      return {
        globalMultiplier:
          Number.isFinite(Number(parsed.globalMultiplier)) &&
          Number(parsed.globalMultiplier) > 0.3 &&
          Number(parsed.globalMultiplier) < 3
            ? Number(parsed.globalMultiplier)
            : DEFAULT_TRADE_IN_PRICING.globalMultiplier,
        conditionMultipliers: {
          ...DEFAULT_TRADE_IN_PRICING.conditionMultipliers,
          ...(parsed.conditionMultipliers || {}),
        },
        cpuBase: {
          ...DEFAULT_TRADE_IN_PRICING.cpuBase,
          ...(parsed.cpuBase || {}),
        },
        gpuBonus: {
          ...DEFAULT_TRADE_IN_PRICING.gpuBonus,
          ...(parsed.gpuBonus || {}),
        },
        adjustments: {
          ...DEFAULT_TRADE_IN_PRICING.adjustments,
          ...(parsed.adjustments || {}),
        },
      };
    }
  } catch {
    // fallback
  }
  return DEFAULT_TRADE_IN_PRICING;
}
