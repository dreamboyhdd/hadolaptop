"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sidebar, Menu, MenuItem, SubMenu } from "react-pro-sidebar";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Checkbox, Input, Pagination, Select, Table, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import { toast } from "sonner";
import {
  RhfInput,
  RhfNumber,
  RhfSelect,
  RhfTextArea,
} from "./FormFields";
import {
  LayoutDashboard,
  Laptop,
  FolderTree,
  Image as ImageIcon,
  ShoppingBag,
  Settings,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Upload,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  Copy,
  Send,
  X,
  Phone,
  Menu as MenuIcon,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Sparkles,
  MessageCircle,
  Repeat,
  Flame,
  Newspaper,
  Star,
  QrCode,
  Sun,
  Moon,
  Images,
  Search,
  LayoutGrid,
  Table2,
  FolderCog,
  BookOpen,
  ShieldCheck,
  Globe,
  ZoomIn,
  Activity,
  Users,
  BellRing,
  CalendarClock,
  Wrench,
} from "lucide-react";
import { useStore } from "./StoreProvider";
import { SmartMedia } from "./SmartMedia";
import { AdminBrandingAndSeoPanel } from "./admin/AdminBrandingAndSeoPanel";
import { AdminAnalyticsPanel } from "./admin/AdminAnalyticsPanel";
import { AdminCustomersPanel } from "./admin/AdminCustomersPanel";
import { AdminOrdersPanel } from "./admin/AdminOrdersPanel";
import { AdminCategoriesPanel } from "./admin/AdminCategoriesPanel";
import { AdminNotificationsBell } from "./admin/AdminNotificationsBell";
import { AdminOverviewPanel } from "./admin/AdminOverviewPanel";
import { AdminLiveChatPanel } from "./admin/AdminLiveChatPanel";
import { AdminTradeInAndApptsPanel } from "./admin/AdminTradeInAndApptsPanel";
import { AdminMarketingAndReviewsPanel } from "./admin/AdminMarketingAndReviewsPanel";
import { AdminOperationsDocsPanel } from "./admin/AdminOperationsDocsPanel";
import { AdminStorefrontConfigPanel } from "./admin/AdminStorefrontConfigPanel";
import { AdminTestProcessPanel } from "./admin/AdminTestProcessPanel";
import { AdminUpgradePricingPanel } from "./admin/AdminUpgradePricingPanel";
import { AdminHeaderMenuPanel } from "./admin/AdminHeaderMenuPanel";
import { AdminStaffPanel } from "./admin/AdminStaffPanel";
import { AdminInfraCard } from "./admin/AdminInfraCard";
import {
  ADMIN_ROLE_META,
  canAccessAdminTab,
  getDefaultTabForRole,
  normalizeAdminRole,
  type AdminRole,
} from "@/lib/admin-rbac";
import { BlogRichEditor } from "./admin/BlogRichEditor";
import { BulkSelectionBar } from "./admin/BulkSelectionBar";
import { DeleteConfirmModal } from "./admin/DeleteConfirmModal";
import { FaqPresetModal } from "./admin/FaqPresetModal";
import { DEFAULT_BRAND, buildDefaultLaptopFaqs } from "@/lib/brand-defaults";
import { formatDateTimeVi, formatVnd, parseJsonSafe } from "@/lib/format";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import { getDeliveryMethodLabel, getPaymentStatusMeta } from "@/lib/payment";
import { playNotificationChime } from "@/lib/sound";
import {
  ADMIN_TAB_GROUPS,
  resolveAdminTab,
  type AdminTabKey,
} from "@/lib/admin-tabs";

type TabKey = AdminTabKey;

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  badgeLabel: string;
  description?: string;
  sortOrder?: number;
  _count?: { laptops: number };
}

interface LaptopRow {
  id: string;
  title: string;
  slug: string;
  brand: string;
  modelCode: string;
  categoryId: string;
  category: CategoryRow;
  price: number;
  originalPrice: number | null;
  flashSalePrice?: number | null;
  flashSaleEndsAt?: Date | string | null;
  flashSaleBackupPrice?: number | null;
  flashSaleAutoSlot?: string | null;
  status: string;
  featured: boolean;
  condition: string;
  warranty: string;
  badgeText: string;
  cpu: string;
  ram: string;
  ssd: string;
  gpu: string;
  screen: string;
  battery: string;
  weight: string;
  ports: string;
  os: string;
  shortSummary: string;
  content: string;
  richDescription?: string;
  faqs: string;
  gifts: string;
  upgradeOptions?: string;
  coverImageUrl: string | null;
  galleryImages: string;
  placeholderColor: string;
  metaTitle: string | null;
  metaDescription: string | null;
  views: number;
  ordersCount: number;
  createdAt?: Date | string;
}

interface OrderRow {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  deliveryMethod: string;
  shippingAddress: string;
  paymentMethod: string;
  paymentStatus?: string;
  depositAmount?: number;
  note: string;
  couponCode?: string | null;
  discountAmount?: number;
  totalAmount: number;
  status: string;
  sheetsStatus: string;
  sheetsError: string | null;
  notifyStatus: string;
  notifyError: string | null;
  createdAt: Date | string;
  items: Array<{
    id: string;
    titleSnapshot: string;
    priceSnapshot: number;
    quantity: number;
    upgradeSummary?: string;
    unitExtraPrice?: number;
  }>;
}

interface ImageSlotRow {
  id: string;
  slotKey: string;
  label: string;
  description: string;
  recommendedSize: string;
  placeholderColor: string;
  imageUrl: string | null;
}

interface MediaAssetRow {
  id: string;
  filename: string;
  url: string;
  key: string;
  provider: string;
  mimeType: string;
  sizeBytes: number;
  altText: string;
  createdAt: Date | string;
}

interface SettingRow {
  storeName: string;
  shortArea?: string;
  regionName?: string;
  tagline: string;
  phone: string;
  zaloUrl: string;
  facebookUrl?: string;
  supportEmail?: string;
  address: string;
  googleMapUrl: string;
  workingHours: string;
  announcementText: string;
  footerDescription?: string;
  siteUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  googleSheetsWebhookUrl: string;
  googleSheetsSecret: string;
  telegramBotToken: string;
  telegramChatId: string;
  ntfyServerUrl: string;
  ntfyTopic: string;
  cdnProvider: string;
  homeQuickPicksJson?: string;
  homePopularCategoriesJson?: string;
  catalogFiltersJson?: string;
  testProcessJson?: string;
  upgradePricingJson?: string;
  warrantyPolicyJson?: string;
  headerMenuJson?: string;
  headerMenuBackupsJson?: string;
  installmentConfigJson?: string;
  configAdvisorJson?: string;
  tradeInPricingJson?: string;
  operationsDocsJson?: string;
  autoFlashSaleEnabled?: boolean;
  bankId?: string;
  bankAccountNo?: string;
  bankAccountName?: string;
  codDepositAmount?: number;
}

interface AdminDashboardClientProps {
  adminUser: { username: string; displayName: string; role?: AdminRole };
  initialTab?: TabKey;
  initialLaptops: LaptopRow[];
  initialCategories: CategoryRow[];
  initialOrders: OrderRow[];
  initialSlots: ImageSlotRow[];
  initialAssets: MediaAssetRow[];
  initialSetting: SettingRow | null;
}

const EMPTY_LAPTOPS: LaptopRow[] = [];
const EMPTY_CATEGORIES: CategoryRow[] = [];
const EMPTY_ORDERS: OrderRow[] = [];
const EMPTY_SLOTS: ImageSlotRow[] = [];
const EMPTY_ASSETS: MediaAssetRow[] = [];

const COLOR_PRESETS = ["#102a43", "#1e1b4b", "#0f292e", "#2d1b3d", "#172554", "#1f2937"];

const laptopFormSchema = z.object({
  title: z.string().trim().min(3, "Tiêu đề tối thiểu 3 ký tự").max(200),
  slug: z.string().trim().max(120).optional().default(""),
  brand: z.string().trim().min(1, "Vui lòng nhập hãng").max(60),
  modelCode: z.string().trim().max(80).optional().default(""),
  categoryId: z.string().min(1, "Vui lòng chọn danh mục"),
  price: z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? undefined : value),
    z.coerce.number().int().min(0, "Giá bán phải >= 0")
  ),
  originalPrice: z.union([z.coerce.number().int().min(0), z.literal(""), z.null()]).optional(),
  status: z.enum(["AVAILABLE", "SOLD", "PREORDER", "HIDDEN"]).default("AVAILABLE"),
  featured: z.boolean().default(false),
  condition: z.string().trim().max(100).default(""),
  warranty: z.string().trim().max(100).default(""),
  badgeText: z.string().trim().max(30).default(""),
  cpu: z.string().trim().min(1, "Vui lòng nhập CPU"),
  ram: z.string().trim().min(1, "Vui lòng nhập RAM"),
  ssd: z.string().trim().min(1, "Vui lòng nhập SSD"),
  gpu: z.string().trim().default(""),
  screen: z.string().trim().min(1, "Vui lòng nhập màn hình"),
  battery: z.string().trim().default(""),
  weight: z.string().trim().default(""),
  ports: z.string().trim().default(""),
  os: z.string().trim().default(""),
  shortSummary: z.string().trim().min(5, "Tóm tắt tối thiểu 5 ký tự"),
  content: z.string().trim().min(10, "Nội dung tối thiểu 10 ký tự"),
  richDescription: z.string().max(1_000_000).optional().default(""),
  gifts: z.string().trim().default(""),
  upgradeOptions: z
    .array(
      z.object({
        id: z.string().default(""),
        label: z.string(),
        price: z
          .union([z.coerce.number().int().min(0), z.literal(""), z.null()])
          .optional()
          .default(""),
      })
    )
    .default([]),
  coverImageUrl: z.string().optional().default(""),
  galleryImages: z.array(z.string()).default([]),
  placeholderColor: z.string().default("#102a43"),
  metaTitle: z.string().trim().optional().default(""),
  metaDescription: z.string().trim().optional().default(""),
  faqs: z
    .array(z.object({ question: z.string(), answer: z.string() }))
    .default([]),
});

type LaptopFormValues = z.infer<typeof laptopFormSchema>;

const categoryFormSchema = z.object({
  name: z.string().trim().min(2, "Tên danh mục tối thiểu 2 ký tự").max(100),
  slug: z.string().trim().max(100).optional().default(""),
  badgeLabel: z.string().trim().min(1, "Vui lòng nhập nhãn badge").max(24),
  description: z.string().trim().max(300).optional().default(""),
  sortOrder: z.coerce.number().int().default(0),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

const APPS_SCRIPT_SAMPLE = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Thời gian", "Mã đơn", "Khách hàng", "SĐT", "Hình thức", "Địa chỉ", "Thanh toán", "Sản phẩm", "Tổng tiền", "Ghi chú"]);
  }
  sheet.appendRow([
    data.createdAt, data.orderCode, data.customerName, "'" + data.customerPhone,
    data.deliveryMethod, data.shippingAddress, data.paymentMethod,
    data.items, data.totalAmountFormatted, data.note
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}`;

interface SidebarMenuItemConfig {
  key: TabKey;
  visible: boolean;
  customLabel: string;
}

interface SidebarPrefs {
  collapsed: boolean;
  position: "left" | "right";
  width: "220px" | "256px" | "296px";
  showBadges: boolean;
  menuConfig: SidebarMenuItemConfig[];
}

const DEFAULT_MENU_CONFIG: SidebarMenuItemConfig[] = [
  // 1. Điều hành & Số liệu
  { key: "overview", visible: true, customLabel: "" },
  { key: "analytics", visible: true, customLabel: "" },
  // 2. Bán hàng & Chăm sóc khách
  { key: "orders", visible: true, customLabel: "" },
  { key: "customers", visible: true, customLabel: "" },
  { key: "chat", visible: true, customLabel: "" },
  { key: "tradein", visible: true, customLabel: "" },
  { key: "appointments", visible: true, customLabel: "" },
  { key: "stockalerts", visible: true, customLabel: "" },
  // 3. Kho hàng, Khuyến mãi & Nội dung
  { key: "laptops", visible: true, customLabel: "" },
  { key: "categories", visible: true, customLabel: "" },
  { key: "marketing", visible: true, customLabel: "" },
  { key: "blog", visible: true, customLabel: "" },
  { key: "reviews", visible: true, customLabel: "" },
  // 4. Giao diện & Kho ảnh
  { key: "media", visible: true, customLabel: "" },
  { key: "cdn", visible: true, customLabel: "" },
  { key: "headermenu", visible: true, customLabel: "" },
  { key: "pricing", visible: true, customLabel: "" },
  // 5. Cấu hình hệ thống & Vận hành
  { key: "branding", visible: true, customLabel: "" },
  { key: "testprocess", visible: true, customLabel: "" },
  { key: "settings", visible: true, customLabel: "" },
  { key: "staff", visible: true, customLabel: "" },
  { key: "docs", visible: true, customLabel: "" },
];

const DEFAULT_SIDEBAR_PREFS: SidebarPrefs = {
  collapsed: false,
  position: "left",
  width: "256px",
  showBadges: true,
  menuConfig: DEFAULT_MENU_CONFIG,
};

const SIDEBAR_PREFS_STORAGE_KEY = "tb_admin_sidebar_prefs_v3";

export function AdminDashboardClient({
  adminUser,
  initialTab = "overview",
  initialLaptops = EMPTY_LAPTOPS,
  initialCategories = EMPTY_CATEGORIES,
  initialOrders = EMPTY_ORDERS,
  initialSlots = EMPTY_SLOTS,
  initialAssets = EMPTY_ASSETS,
  initialSetting = null,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const { theme, toggleTheme } = useStore();
  const [tab, setTabState] = useState<TabKey>(initialTab);

  const setTab = useCallback((nextTab: TabKey) => {
    setTabState(nextTab);
    if (typeof window !== "undefined") {
      const targetUrl = nextTab === "overview" ? "/admin" : `/admin?tab=${nextTab}`;
      if (window.location.pathname + window.location.search !== targetUrl) {
        window.history.pushState({ adminTab: nextTab }, "", targetUrl);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const sp = new URLSearchParams(window.location.search);
      setTabState(resolveAdminTab(sp.get("tab")));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  const [notifRefreshSignal, setNotifRefreshSignal] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "laptop" | "laptops_bulk" | "asset" | "assets_bulk" | "category";
    id: string;
    ids?: string[];
    title: string;
    description: string;
  } | null>(null);
  const [selectedLaptopIds, setSelectedLaptopIds] = useState<string[]>([]);
  const [selectedCdnIds, setSelectedCdnIds] = useState<string[]>([]);
  const [cdnViewMode, setCdnViewMode] = useState<"table" | "grid">("table");
  const [faqPresetModalOpen, setFaqPresetModalOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [deletingItem, setDeletingItem] = useState(false);
  const [compressingMedia, setCompressingMedia] = useState(false);
  const [scanningOrphans, setScanningOrphans] = useState(false);
  const [cleaningOrphans, setCleaningOrphans] = useState(false);
  const [orphanScanResult, setOrphanScanResult] = useState<{
    orphanCount: number;
    orphanBytes: number;
    orphanIds: string[];
  } | null>(null);
  const [sidebarPrefs, setSidebarPrefs] = useState<SidebarPrefs>(DEFAULT_SIDEBAR_PREFS);
  const [sidebarSettingsOpen, setSidebarSettingsOpen] = useState(false);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SIDEBAR_PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Merge any new tabs added in future updates
        const savedMenu: SidebarMenuItemConfig[] = Array.isArray(parsed.menuConfig)
          ? parsed.menuConfig
          : DEFAULT_MENU_CONFIG;
        const existingKeys = new Set(savedMenu.map((m) => m.key));
        const mergedMenu = [
          ...savedMenu.filter((m) =>
            DEFAULT_MENU_CONFIG.some((d) => d.key === m.key)
          ),
          ...DEFAULT_MENU_CONFIG.filter((d) => !existingKeys.has(d.key)),
        ];
        if (!existingKeys.has("analytics")) {
          const anaIdx = mergedMenu.findIndex((m) => m.key === "analytics");
          const ovIdx = mergedMenu.findIndex((m) => m.key === "overview");
          if (anaIdx !== -1 && ovIdx !== -1 && anaIdx > ovIdx + 1) {
            const [anaItem] = mergedMenu.splice(anaIdx, 1);
            mergedMenu.splice(ovIdx + 1, 0, anaItem);
          }
        }
        if (!existingKeys.has("branding")) {
          const brandIdx = mergedMenu.findIndex((m) => m.key === "branding");
          const ovIdx = mergedMenu.findIndex((m) => m.key === "overview");
          if (brandIdx !== -1 && ovIdx !== -1 && brandIdx > ovIdx + 1) {
            const [brandItem] = mergedMenu.splice(brandIdx, 1);
            mergedMenu.splice(ovIdx + 1, 0, brandItem);
          }
        }
        if (!existingKeys.has("cdn")) {
          const cdnIdx = mergedMenu.findIndex((m) => m.key === "cdn");
          const mediaIdx = mergedMenu.findIndex((m) => m.key === "media");
          if (cdnIdx !== -1 && mediaIdx !== -1 && cdnIdx > mediaIdx + 1) {
            const [cdnItem] = mergedMenu.splice(cdnIdx, 1);
            mergedMenu.splice(mediaIdx + 1, 0, cdnItem);
          }
        }
        if (!existingKeys.has("customers")) {
          const custIdx = mergedMenu.findIndex((m) => m.key === "customers");
          const ordIdx = mergedMenu.findIndex((m) => m.key === "orders");
          if (custIdx !== -1 && ordIdx !== -1 && custIdx > ordIdx + 1) {
            const [custItem] = mergedMenu.splice(custIdx, 1);
            mergedMenu.splice(ordIdx + 1, 0, custItem);
          }
        }
        setSidebarPrefs({
          ...DEFAULT_SIDEBAR_PREFS,
          ...parsed,
          menuConfig: mergedMenu,
        });
      }
    } catch {
      // ignore storage errors
    } finally {
      setPrefsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      localStorage.setItem(SIDEBAR_PREFS_STORAGE_KEY, JSON.stringify(sidebarPrefs));
    } catch {
      // ignore storage errors
    }
  }, [sidebarPrefs, prefsLoaded]);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await fetch("/api/admin/chat", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data.totalUnread === "number") {
          setChatUnreadCount(data.totalUnread);
        }
      } catch {
        // ignore
      }
    };
    fetchUnread();

    let es: EventSource | null = null;
    try {
      es = new EventSource("/api/chat/stream?mode=admin");
      es.addEventListener("admin_update", (evt) => {
        fetchUnread();
        setNotifRefreshSignal((n) => n + 1);
        try {
          const payload = JSON.parse((evt as MessageEvent).data) as {
            type?: string;
            customerName?: string;
            lastMessageText?: string;
          };
          if (payload.type === "new_message" || payload.type === "handoff") {
            playNotificationChime();
            toast.info(
              payload.type === "handoff"
                ? `${payload.customerName || "Khách hàng"} muốn chat trực tiếp với Shop!`
                : `Tin nhắn mới từ ${payload.customerName || "Khách hàng"}`,
              {
                description: payload.lastMessageText,
              }
            );
          }
        } catch {
          // ignore
        }
      });
    } catch {
      // ignore
    }

    return () => {
      if (es) es.close();
    };
  }, []);

  const [laptops, setLaptops] = useState<LaptopRow[]>(initialLaptops);
  const [reloadingLaptops, setReloadingLaptops] = useState(false);
  const [categories, setCategories] = useState<CategoryRow[]>(initialCategories);
  const [orders, setOrders] = useState<OrderRow[]>(initialOrders);
  const [reloadingOrders, setReloadingOrders] = useState(false);

  // Laptops Tab Filter & Pagination State
  const [laptopSearch, setLaptopSearch] = useState("");
  const [laptopCatFilter, setLaptopCatFilter] = useState<string>("ALL");
  const [laptopBrandFilter, setLaptopBrandFilter] = useState<string>("ALL");
  const [laptopStatusFilter, setLaptopStatusFilter] = useState<string>("ALL");
  const [laptopSort, setLaptopSort] = useState<string>("newest");
  const [laptopPage, setLaptopPage] = useState(1);
  const [laptopPageSize, setLaptopPageSize] = useState(10);
  const [markingLaptopSoldId, setMarkingLaptopSoldId] = useState<string | null>(null);

  useEffect(() => {
    setLaptops(initialLaptops);
  }, [initialLaptops]);

  const laptopBrandOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const l of laptops) {
      const clean = l.brand?.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!map.has(key)) map.set(key, clean);
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, "vi"));
  }, [laptops]);

  const filteredLaptops = useMemo(() => {
    const tokens = laptopSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = laptops.filter((l) => {
      if (laptopCatFilter !== "ALL" && l.categoryId !== laptopCatFilter) return false;
      if (
        laptopBrandFilter !== "ALL" &&
        l.brand.trim().toLowerCase() !== laptopBrandFilter.toLowerCase()
      ) {
        return false;
      }
      if (laptopStatusFilter === "FEATURED") {
        if (!l.featured) return false;
      } else if (laptopStatusFilter !== "ALL" && l.status !== laptopStatusFilter) {
        return false;
      }
      if (tokens.length > 0) {
        const haystack = `${l.title} ${l.brand} ${l.modelCode} ${l.cpu} ${l.ram} ${l.ssd} ${l.slug}`.toLowerCase();
        for (const t of tokens) {
          if (!haystack.includes(t)) return false;
        }
      }
      return true;
    });

    const getStatusRank = (status: string) => {
      if (status === "AVAILABLE") return 0;
      if (status === "PREORDER") return 1;
      if (status === "SOLD") return 2;
      if (status === "HIDDEN") return 3;
      return 4;
    };

    if (laptopSort === "featured") {
      return [...list].sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        const diff = getStatusRank(a.status) - getStatusRank(b.status);
        if (diff !== 0) return diff;
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });
    }
    if (laptopSort === "price_asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (laptopSort === "price_desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (laptopSort === "views") {
      return [...list].sort((a, b) => b.views - a.views);
    }
    if (laptopSort === "orders") {
      return [...list].sort((a, b) => b.ordersCount - a.ordersCount);
    }
    if (laptopSort === "created_desc") {
      return [...list].sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });
    }
    // Mặc định đưa máy Còn hàng (AVAILABLE) lên đầu, giữ thứ tự mới nhất trong từng nhóm
    return [...list].sort((a, b) => {
      const diff = getStatusRank(a.status) - getStatusRank(b.status);
      if (diff !== 0) return diff;
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  }, [
    laptops,
    laptopSearch,
    laptopCatFilter,
    laptopBrandFilter,
    laptopStatusFilter,
    laptopSort,
  ]);

  const laptopTotalPages = Math.max(1, Math.ceil(filteredLaptops.length / laptopPageSize));
  const safeLaptopPage = Math.min(laptopPage, laptopTotalPages);
  const paginatedLaptops = useMemo(() => {
    const start = (safeLaptopPage - 1) * laptopPageSize;
    return filteredLaptops.slice(start, start + laptopPageSize);
  }, [filteredLaptops, safeLaptopPage, laptopPageSize]);

  const hasLaptopFilter =
    Boolean(laptopSearch.trim()) ||
    laptopCatFilter !== "ALL" ||
    laptopBrandFilter !== "ALL" ||
    laptopStatusFilter !== "ALL" ||
    laptopSort !== "newest";

  const resetLaptopFilters = () => {
    setLaptopSearch("");
    setLaptopCatFilter("ALL");
    setLaptopBrandFilter("ALL");
    setLaptopStatusFilter("ALL");
    setLaptopSort("newest");
    setLaptopPage(1);
  };

  // Category Modal Form State (React Hook Form + Zod + Ant Design)
  const [catEditorOpen, setCatEditorOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const categoryHookForm = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema) as never,
    defaultValues: {
      name: "",
      slug: "",
      badgeLabel: "LAPTOP",
      description: "",
      sortOrder: 0,
    },
  });
  const [slots, setSlots] = useState<ImageSlotRow[]>(initialSlots);
  const [assets, setAssets] = useState<MediaAssetRow[]>(initialAssets);
  const [cdnSearch, setCdnSearch] = useState("");
  const [cdnCompressionFilter, setCdnCompressionFilter] = useState<
    "all" | "uncompressed" | "compressed"
  >("all");
  const [cdnPage, setCdnPage] = useState(1);
  const [cdnPageSize, setCdnPageSize] = useState(15);

  const getAssetCompressionStatus = useCallback(
    (a: MediaAssetRow): "compressed" | "uncompressed" | "other" => {
      const mime = (a.mimeType || "").toLowerCase();
      const name = (a.filename || "").toLowerCase();
      if (mime === "image/webp" || name.endsWith(".webp")) return "compressed";
      if (mime === "image/gif" || mime === "image/avif" || mime === "image/svg+xml") {
        return "other";
      }
      return "uncompressed";
    },
    []
  );

  const cdnCompressionStats = useMemo(() => {
    let compressedCount = 0;
    const uncompressedIds: string[] = [];
    for (const a of assets) {
      const st = getAssetCompressionStatus(a);
      if (st === "compressed") compressedCount += 1;
      else if (st === "uncompressed") uncompressedIds.push(a.id);
    }
    return {
      compressedCount,
      uncompressedCount: uncompressedIds.length,
      uncompressedIds,
    };
  }, [assets, getAssetCompressionStatus]);

  const filteredAssets = useMemo(() => {
    const q = cdnSearch.trim().toLowerCase();
    return assets.filter((a) => {
      if (cdnCompressionFilter !== "all") {
        const st = getAssetCompressionStatus(a);
        if (cdnCompressionFilter === "compressed" && st !== "compressed") return false;
        if (cdnCompressionFilter === "uncompressed" && st !== "uncompressed") return false;
      }
      if (!q) return true;
      return (
        a.filename.toLowerCase().includes(q) ||
        a.altText.toLowerCase().includes(q) ||
        a.provider.toLowerCase().includes(q)
      );
    });
  }, [assets, cdnSearch, cdnCompressionFilter, getAssetCompressionStatus]);

  const selectedUncompressedIds = useMemo(() => {
    const selectedSet = new Set(selectedCdnIds);
    return assets
      .filter((a) => selectedSet.has(a.id) && getAssetCompressionStatus(a) === "uncompressed")
      .map((a) => a.id);
  }, [assets, selectedCdnIds, getAssetCompressionStatus]);

  const totalCdnPages = Math.max(1, Math.ceil(filteredAssets.length / cdnPageSize));
  const safeCdnPage = Math.min(cdnPage, totalCdnPages);
  const paginatedAssets = useMemo(() => {
    const start = (safeCdnPage - 1) * cdnPageSize;
    return filteredAssets.slice(start, start + cdnPageSize);
  }, [filteredAssets, safeCdnPage, cdnPageSize]);
  const [setting, setSetting] = useState<SettingRow>({
    storeName: initialSetting?.storeName || DEFAULT_BRAND.storeName,
    shortArea: initialSetting?.shortArea ?? DEFAULT_BRAND.shortArea,
    regionName: initialSetting?.regionName ?? DEFAULT_BRAND.regionName,
    tagline: initialSetting?.tagline || DEFAULT_BRAND.tagline,
    phone: initialSetting?.phone || DEFAULT_BRAND.phone,
    zaloUrl: initialSetting?.zaloUrl || DEFAULT_BRAND.zaloUrl,
    facebookUrl: initialSetting?.facebookUrl ?? DEFAULT_BRAND.facebookUrl,
    supportEmail: initialSetting?.supportEmail ?? DEFAULT_BRAND.supportEmail,
    address: initialSetting?.address || DEFAULT_BRAND.address,
    googleMapUrl: initialSetting?.googleMapUrl || DEFAULT_BRAND.googleMapUrl,
    workingHours: initialSetting?.workingHours || DEFAULT_BRAND.workingHours,
    announcementText: initialSetting?.announcementText ?? DEFAULT_BRAND.announcementText,
    footerDescription: initialSetting?.footerDescription ?? DEFAULT_BRAND.footerDescription,
    siteUrl: initialSetting?.siteUrl ?? DEFAULT_BRAND.siteUrl,
    seoTitle: initialSetting?.seoTitle ?? DEFAULT_BRAND.seoTitle,
    seoDescription: initialSetting?.seoDescription ?? DEFAULT_BRAND.seoDescription,
    seoKeywords: initialSetting?.seoKeywords ?? DEFAULT_BRAND.seoKeywords,
    googleSheetsWebhookUrl: initialSetting?.googleSheetsWebhookUrl || "",
    googleSheetsSecret: initialSetting?.googleSheetsSecret || "",
    telegramBotToken: initialSetting?.telegramBotToken || "",
    telegramChatId: initialSetting?.telegramChatId || "",
    ntfyServerUrl: initialSetting?.ntfyServerUrl || "https://ntfy.sh",
    ntfyTopic: initialSetting?.ntfyTopic || "",
    cdnProvider: initialSetting?.cdnProvider || "local",
    homeQuickPicksJson: initialSetting?.homeQuickPicksJson,
    homePopularCategoriesJson: initialSetting?.homePopularCategoriesJson,
    catalogFiltersJson: initialSetting?.catalogFiltersJson,
    testProcessJson: initialSetting?.testProcessJson,
    upgradePricingJson: initialSetting?.upgradePricingJson,
    warrantyPolicyJson: initialSetting?.warrantyPolicyJson,
    headerMenuJson: initialSetting?.headerMenuJson,
    headerMenuBackupsJson: initialSetting?.headerMenuBackupsJson,
    installmentConfigJson: initialSetting?.installmentConfigJson,
    configAdvisorJson: initialSetting?.configAdvisorJson,
    tradeInPricingJson: initialSetting?.tradeInPricingJson,
    operationsDocsJson: initialSetting?.operationsDocsJson,
    autoFlashSaleEnabled: initialSetting?.autoFlashSaleEnabled ?? true,
    bankId: initialSetting?.bankId || "",
    bankAccountNo: initialSetting?.bankAccountNo || "",
    bankAccountName: initialSetting?.bankAccountName || "",
    codDepositAmount: initialSetting?.codDepositAmount ?? 300000,
  });

  useEffect(() => {
    if (!previewImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewImage(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewImage]);

  const defaultLaptopFaqs = useMemo(
    () =>
      buildDefaultLaptopFaqs({
        storeName: setting.storeName,
        address: setting.address,
        regionName: setting.regionName,
      }),
    [setting.storeName, setting.address, setting.regionName]
  );

  // Laptop Modal Form State (React Hook Form + Zod + Ant Design)
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [autoFillingContent, setAutoFillingContent] = useState(false);

  const emptyLaptopDefaults: LaptopFormValues = {
    title: "",
    slug: "",
    brand: "",
    modelCode: "",
    categoryId: "",
    price: "" as unknown as number,
    originalPrice: "",
    status: "AVAILABLE",
    featured: false,
    condition: "",
    warranty: "",
    badgeText: "",
    cpu: "",
    ram: "",
    ssd: "",
    gpu: "",
    screen: "",
    battery: "",
    weight: "",
    ports: "",
    os: "",
    shortSummary: "",
    content: "",
    richDescription: "",
    gifts: "",
    upgradeOptions: [],
    coverImageUrl: "",
    galleryImages: [],
    placeholderColor: "#102a43",
    metaTitle: "",
    metaDescription: "",
    faqs: defaultLaptopFaqs,
  };

  const laptopHookForm = useForm<LaptopFormValues>({
    resolver: zodResolver(laptopFormSchema) as never,
    defaultValues: emptyLaptopDefaults,
  });

  const faqFieldArray = useFieldArray({
    control: laptopHookForm.control,
    name: "faqs",
  });

  const upgradeFieldArray = useFieldArray({
    control: laptopHookForm.control,
    name: "upgradeOptions",
  });

  const watchedCover = laptopHookForm.watch("coverImageUrl");
  const watchedGallery = laptopHookForm.watch("galleryImages") || [];
  const watchedColor = laptopHookForm.watch("placeholderColor") || "#102a43";
  const watchedMetaTitle = laptopHookForm.watch("metaTitle") || "";
  const watchedMetaDescription = laptopHookForm.watch("metaDescription") || "";
  const watchedTitle = laptopHookForm.watch("title") || "";
  const watchedSlug = laptopHookForm.watch("slug") || "";

  const handleAutoFillFromContent = async () => {
    const content = laptopHookForm.getValues("content")?.trim() || "";
    if (content.length < 15) {
      toast.error(
        "Vui lòng nhập Nội dung bài viết chi tiết (ít nhất 15 ký tự) trước khi dùng AI."
      );
      return;
    }

    setAutoFillingContent(true);
    try {
      const res = await fetch("/api/admin/parse-laptop-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          categories: categories.map((c) => ({ id: c.id, name: c.name })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Không thể phân tích nội dung bài viết.");
        return;
      }

      const textFields = [
        "title",
        "brand",
        "modelCode",
        "badgeText",
        "cpu",
        "ram",
        "ssd",
        "gpu",
        "screen",
        "battery",
        "weight",
        "os",
        "ports",
        "condition",
        "warranty",
        "gifts",
        "shortSummary",
        "metaTitle",
        "metaDescription",
      ] as const;

      let filledCount = 0;
      for (const field of textFields) {
        const val = data[field];
        if (typeof val === "string" && val.trim()) {
          laptopHookForm.setValue(field, val.trim(), {
            shouldDirty: true,
            shouldValidate: true,
          });
          filledCount += 1;
        }
      }

      if (typeof data.categoryId === "string" && data.categoryId) {
        laptopHookForm.setValue("categoryId", data.categoryId, {
          shouldDirty: true,
          shouldValidate: true,
        });
        filledCount += 1;
      }

      if (typeof data.price === "number" && data.price > 0) {
        laptopHookForm.setValue("price", data.price, {
          shouldDirty: true,
          shouldValidate: true,
        });
        filledCount += 1;
      }

      if (typeof data.originalPrice === "number" && data.originalPrice > 0) {
        laptopHookForm.setValue("originalPrice", data.originalPrice, {
          shouldDirty: true,
          shouldValidate: true,
        });
        filledCount += 1;
      }

      const sourceLabel =
        data.source === "gemini-ai"
          ? "Gemini AI"
          : "Bộ phân tích thông minh";
      toast.success(
        `Đã tự động điền ${filledCount} trường từ nội dung bằng ${sourceLabel}!`
      );
    } catch {
      toast.error("Lỗi kết nối khi phân tích nội dung bài viết.");
    } finally {
      setAutoFillingContent(false);
    }
  };

  const notify = useCallback((type: "ok" | "err", msg: string) => {
    if (type === "ok") {
      toast.success(msg);
    } else {
      toast.error(msg);
    }
  }, []);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const openNewLaptop = () => {
    setEditingId(null);
    laptopHookForm.reset({
      ...emptyLaptopDefaults,
      faqs: defaultLaptopFaqs,
    });
    setEditorOpen(true);
  };

  const openEditLaptop = (l: LaptopRow) => {
    setEditingId(l.id);
    const parsedFaqs = parseJsonSafe<Array<{ question: string; answer: string }>>(l.faqs, []);
    const parsedGallery = parseJsonSafe<string[]>(l.galleryImages, []);
    const parsedUpgrades = parseJsonSafe<Array<{ id: string; label: string; price: number }>>(
      l.upgradeOptions,
      []
    );
    laptopHookForm.reset({
      title: l.title,
      slug: l.slug,
      brand: l.brand,
      modelCode: l.modelCode,
      categoryId: l.categoryId,
      price: l.price,
      originalPrice: l.originalPrice ?? "",
      status: (l.status as LaptopFormValues["status"]) || "AVAILABLE",
      featured: l.featured,
      condition: l.condition,
      warranty: l.warranty,
      badgeText: l.badgeText,
      cpu: l.cpu,
      ram: l.ram,
      ssd: l.ssd,
      gpu: l.gpu,
      screen: l.screen,
      battery: l.battery,
      weight: l.weight,
      ports: l.ports,
      os: l.os,
      shortSummary: l.shortSummary,
      content: l.content,
      richDescription: l.richDescription || "",
      gifts: l.gifts,
      upgradeOptions: parsedUpgrades,
      coverImageUrl: l.coverImageUrl || "",
      galleryImages: parsedGallery,
      placeholderColor: l.placeholderColor,
      metaTitle: l.metaTitle || "",
      metaDescription: l.metaDescription || "",
      faqs: parsedFaqs.length > 0 ? parsedFaqs : [{ question: "", answer: "" }],
    });
    setEditorOpen(true);
  };

  const uploadFile = async (file: File, slotKey?: string): Promise<MediaAssetRow | null> => {
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (slotKey) fd.append("slotKey", slotKey);
      const res = await fetch("/api/media", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Upload thất bại");
        return null;
      }
      setAssets((prev) => [data.asset, ...prev]);
      if (slotKey) {
        setSlots((prev) =>
          prev.map((s) => (s.slotKey === slotKey ? { ...s, imageUrl: data.asset.url } : s))
        );
      }
      notify("ok", "Upload ảnh lên CDN thành công!");
      return data.asset as MediaAssetRow;
    } catch {
      notify("err", "Lỗi kết nối khi upload ảnh");
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveLaptop = laptopHookForm.handleSubmit(async (values) => {
    try {
      const payload = {
        ...values,
        slug: (values.slug || "").trim(),
        price: Number(values.price),
        originalPrice:
          values.originalPrice !== "" && values.originalPrice != null
            ? Number(values.originalPrice)
            : null,
        coverImageUrl: values.coverImageUrl || null,
        metaTitle: values.metaTitle?.trim() || null,
        metaDescription: values.metaDescription?.trim() || null,
        richDescription: values.richDescription || "",
        faqs: values.faqs.filter((f) => f.question.trim() && f.answer.trim()),
        upgradeOptions: values.upgradeOptions
          .filter((u) => u.label.trim())
          .map((u, idx) => ({
            id: u.id?.trim() || `upg-${Date.now()}-${idx}`,
            label: u.label.trim(),
            price: Number(u.price) || 0,
          })),
      };

      const res = await fetch(editingId ? `/api/laptops/${editingId}` : "/api/laptops", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Lưu bài viết thất bại");
        return;
      }

      if (editingId) {
        setLaptops((prev) => prev.map((l) => (l.id === editingId ? data.laptop : l)));
        notify("ok", "Đã cập nhật bài viết laptop!");
      } else {
        setLaptops((prev) => [data.laptop, ...prev]);
        notify("ok", "Đã đăng bài laptop mới!");
      }
      setEditorOpen(false);
    } catch {
      notify("err", "Lỗi khi lưu bài viết");
    }
  });

  const handleDeleteLaptop = (id: string) => {
    const item = laptops.find((l) => l.id === id);
    setDeleteTarget({
      type: "laptop",
      id,
      title: "Xác nhận xóa bài viết laptop",
      description: `Bạn có chắc muốn xóa bài viết "${item?.title || "laptop này"}"? Hành động này không thể hoàn tác.`,
    });
  };

  const handleMarkLaptopSold = async (laptop: LaptopRow) => {
    if (laptop.status === "SOLD" || markingLaptopSoldId) return;

    setMarkingLaptopSoldId(laptop.id);
    try {
      const res = await fetch(`/api/laptops/${laptop.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "SOLD" }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Không thể cập nhật trạng thái đã bán");
        return;
      }

      setLaptops((prev) =>
        prev.map((item) =>
          item.id === laptop.id ? { ...item, status: "SOLD" } : item
        )
      );
      router.refresh();
      notify("ok", `Đã đánh dấu "${laptop.title}" là đã bán`);
    } catch {
      notify("err", "Lỗi kết nối khi cập nhật trạng thái đã bán");
    } finally {
      setMarkingLaptopSoldId(null);
    }
  };

  const handleUpdateSlot = async (
    slotKey: string,
    patch: { imageUrl?: string | null; placeholderColor?: string }
  ) => {
    const res = await fetch("/api/slots", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotKey, ...patch }),
    });
    const data = await res.json();
    if (res.ok) {
      setSlots((prev) => prev.map((s) => (s.slotKey === slotKey ? data.slot : s)));
      notify("ok", "Đã cập nhật vị trí ảnh!");
    }
  };

  const handleDeleteAsset = (id: string) => {
    const item = assets.find((a) => a.id === id);
    setDeleteTarget({
      type: "asset",
      id,
      title: "Xác nhận xóa ảnh khỏi thư viện",
      description: `Bạn có chắc muốn xóa ảnh "${item?.filename || "này"}"? Nếu ảnh đang gắn vào bài viết hoặc vị trí giao diện, ảnh đó sẽ ngừng hiển thị.`,
    });
  };

  const handleScanOrphanMedia = async () => {
    setScanningOrphans(true);
    try {
      const res = await fetch("/api/admin/media/orphans", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        notify("err", data?.error || "Không thể quét ảnh rác CDN.");
        return;
      }
      if (data.orphanCount === 0) {
        notify("ok", "Tuyệt vời! Không có ảnh rác nào dư thừa trên CDN.");
        return;
      }
      setOrphanScanResult({
        orphanCount: data.orphanCount,
        orphanBytes: data.orphanBytes || 0,
        orphanIds: Array.isArray(data.orphans)
          ? data.orphans.map((o: { id: string }) => o.id)
          : [],
      });
    } catch {
      notify("err", "Lỗi kết nối khi quét ảnh rác CDN.");
    } finally {
      setScanningOrphans(false);
    }
  };

  const handleCompressAssets = async (targetIds: string[]) => {
    if (targetIds.length === 0) {
      notify("err", "Không có ảnh chưa nén nào được chọn.");
      return;
    }
    setCompressingMedia(true);
    try {
      const res = await fetch("/api/admin/media/compress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetIds: targetIds }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        notify("err", data?.error || "Nén ảnh WebP thất bại.");
        return;
      }
      const updatedList = Array.isArray(data.updatedAssets)
        ? (data.updatedAssets as MediaAssetRow[])
        : [];
      if (updatedList.length > 0) {
        const updatedMap = new Map(updatedList.map((u) => [u.id, u]));
        setAssets((prev) => prev.map((a) => updatedMap.get(a.id) || a));
        setSelectedCdnIds((prev) => prev.filter((id) => !updatedMap.has(id)));
      }
      if ((data.compressedCount || 0) > 0) {
        const savedText = formatBytes(data.savedBytes || 0);
        notify(
          "ok",
          `Đã nén ${data.compressedCount} ảnh sang WebP, tiết kiệm ${savedText}!`
        );
      } else if ((data.failedCount || 0) > 0) {
        notify("err", data.errors?.[0] || "Không thể nén ảnh đã chọn.");
      } else {
        notify("ok", "Các ảnh đã chọn đều đã ở định dạng tối ưu.");
      }
    } catch {
      notify("err", "Lỗi kết nối khi nén ảnh WebP.");
    } finally {
      setCompressingMedia(false);
    }
  };

  const handleCleanOrphanMedia = async () => {
    setCleaningOrphans(true);
    try {
      const res = await fetch("/api/admin/media/orphans", { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        notify("err", data?.error || "Dọn ảnh rác thất bại.");
        return;
      }
      const deletedSet = new Set(orphanScanResult?.orphanIds || []);
      if (deletedSet.size > 0) {
        setAssets((prev) => prev.filter((a) => !deletedSet.has(a.id)));
        setSelectedCdnIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      }
      const mb = ((data.freedBytes || 0) / (1024 * 1024)).toFixed(2);
      notify(
        "ok",
        `Đã xóa ${data.deletedCount ?? 0} ảnh rác, giải phóng ${mb} MB dung lượng!`
      );
      setOrphanScanResult(null);
    } catch {
      notify("err", "Lỗi kết nối khi dọn ảnh rác.");
    } finally {
      setCleaningOrphans(false);
    }
  };

  const handleReloadLaptops = async () => {
    setReloadingLaptops(true);
    try {
      const res = await fetch("/api/laptops?includeHidden=1&all=1", {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.laptops)) {
        setLaptops(data.laptops);
        notify("ok", `Đã tải lại ${data.laptops.length} bài viết laptop mới nhất!`);
      } else {
        notify("err", data.error || "Không thể tải lại danh sách laptop");
      }
    } catch {
      notify("err", "Lỗi kết nối khi tải lại danh sách laptop");
    } finally {
      setReloadingLaptops(false);
    }
  };

  const handleReloadOrders = async () => {
    setReloadingOrders(true);
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && Array.isArray(data.orders)) {
        setOrders(data.orders);
        notify("ok", `Đã tải lại ${data.orders.length} đơn hàng mới nhất!`);
      } else {
        notify("err", data.error || "Không thể tải lại danh sách đơn hàng");
      }
    } catch {
      notify("err", "Lỗi kết nối khi tải lại đơn hàng");
    } finally {
      setReloadingOrders(false);
    }
  };

  const handleOrderAction = async (
    orderId: string,
    payload: {
      status?: string;
      paymentStatus?: string;
      action?: "retry_sheets" | "retry_notify";
      itemWarranty?: {
        itemId: string;
        serialNumber?: string;
        warrantyMonths?: number;
        warrantyNotes?: string;
      };
    }
  ) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      notify("ok", "Đã cập nhật đơn hàng!");
    } else {
      notify("err", data.error || "Thao tác thất bại");
    }
  };

  const saveCurrentSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(setting),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data.setting) {
          setSetting((prev) => ({ ...prev, ...data.setting }));
        }
        router.refresh();
        notify("ok", "Đã lưu cấu hình đồng bộ toàn hệ thống!");
      } else {
        notify("err", data.error || "Lưu cấu hình thất bại");
      }
    } catch {
      notify("err", "Lỗi kết nối khi lưu cấu hình");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCurrentSettings();
  };

  const handleTestIntegration = async (target: "sheets" | "notify") => {
    const res = await fetch("/api/settings/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target }),
    });
    const data = await res.json();
    if (data.result?.status === "SENT") {
      notify("ok", `Gửi test ${target === "sheets" ? "Google Sheets" : "Thông báo"} thành công!`);
    } else {
      notify("err", data.result?.error || "Chưa cấu hình hoặc gửi test thất bại");
    }
  };

  const openNewCategory = () => {
    setEditingCatId(null);
    categoryHookForm.reset({
      name: "",
      slug: "",
      badgeLabel: "LAPTOP",
      description: "",
      sortOrder: categories.length + 1,
    });
    setCatEditorOpen(true);
  };

  const openEditCategory = (c: CategoryRow) => {
    setEditingCatId(c.id);
    categoryHookForm.reset({
      name: c.name,
      slug: c.slug,
      badgeLabel: c.badgeLabel,
      description: c.description || "",
      sortOrder: c.sortOrder ?? 0,
    });
    setCatEditorOpen(true);
  };

  const handleSaveCategory = categoryHookForm.handleSubmit(async (values) => {
    try {
      const payload = {
        name: values.name,
        slug: (values.slug || "").trim(),
        badgeLabel: values.badgeLabel.toUpperCase(),
        description: values.description || "",
        sortOrder: Number(values.sortOrder) || 0,
      };
      const res = await fetch(
        editingCatId ? `/api/categories/${editingCatId}` : "/api/categories",
        {
          method: editingCatId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Lưu danh mục thất bại");
        return;
      }

      if (editingCatId) {
        setCategories((prev) =>
          prev
            .map((c) => (c.id === editingCatId ? data.category : c))
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        );
        setLaptops((prev) =>
          prev.map((l) =>
            l.categoryId === editingCatId ? { ...l, category: data.category } : l
          )
        );
        notify("ok", "Đã cập nhật danh mục!");
      } else {
        setCategories((prev) =>
          [...prev, data.category].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        );
        notify("ok", "Đã thêm danh mục mới!");
      }
      setCatEditorOpen(false);
    } catch {
      notify("err", "Lỗi kết nối khi lưu danh mục");
    }
  });

  const handleDeleteCategory = (id: string) => {
    const item = categories.find((c) => c.id === id);
    setDeleteTarget({
      type: "category",
      id,
      title: "Xác nhận xóa danh mục",
      description: `Bạn có chắc muốn xóa danh mục "${item?.name || "này"}"? Danh mục đang có bài viết sẽ không thể xóa.`,
    });
  };

  const handleBulkDeleteLaptops = () => {
    if (selectedLaptopIds.length === 0) return;
    setDeleteTarget({
      type: "laptops_bulk",
      id: "bulk-laptops",
      ids: selectedLaptopIds,
      title: `Xóa ${selectedLaptopIds.length} bài viết laptop`,
      description: `Bạn có chắc muốn xóa ${selectedLaptopIds.length} bài viết laptop đã chọn? Hành động này không thể hoàn tác.`,
    });
  };

  const handleBulkDeleteAssets = () => {
    if (selectedCdnIds.length === 0) return;
    setDeleteTarget({
      type: "assets_bulk",
      id: "bulk-assets",
      ids: selectedCdnIds,
      title: `Xóa ${selectedCdnIds.length} ảnh khỏi CDN`,
      description: `Bạn có chắc muốn xóa ${selectedCdnIds.length} ảnh đã chọn khỏi thư viện CDN? Nếu ảnh đang gắn trên web, vị trí đó sẽ trở về ảnh mặc định.`,
    });
  };

  const executeDeleteTarget = async () => {
    if (!deleteTarget) return;
    setDeletingItem(true);
    try {
      if (deleteTarget.type === "laptop") {
        const res = await fetch(`/api/laptops/${deleteTarget.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          setLaptops((prev) => prev.filter((l) => l.id !== deleteTarget.id));
          setSelectedLaptopIds((prev) => prev.filter((id) => id !== deleteTarget.id));
          notify("ok", "Đã xóa bài viết.");
        } else {
          notify("err", "Không thể xóa bài viết.");
        }
      } else if (deleteTarget.type === "laptops_bulk" && deleteTarget.ids?.length) {
        const idsToDelete = deleteTarget.ids;
        const res = await fetch("/api/laptops/bulk-delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: idsToDelete }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          const idSet = new Set(idsToDelete);
          setLaptops((prev) => prev.filter((l) => !idSet.has(l.id)));
          setSelectedLaptopIds([]);
          notify("ok", `Đã xóa ${data.deletedCount ?? idsToDelete.length} bài viết laptop.`);
        } else {
          notify("err", data.error || "Không thể xóa hàng loạt bài viết.");
        }
      } else if (deleteTarget.type === "asset") {
        const res = await fetch(`/api/media/${deleteTarget.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          const removed = assets.find((a) => a.id === deleteTarget.id);
          setAssets((prev) => prev.filter((a) => a.id !== deleteTarget.id));
          setSelectedCdnIds((prev) => prev.filter((id) => id !== deleteTarget.id));
          if (removed?.url) {
            setSlots((prev) =>
              prev.map((s) => (s.imageUrl === removed.url ? { ...s, imageUrl: null } : s))
            );
          }
          notify("ok", "Đã xóa ảnh khỏi thư viện.");
        } else {
          notify("err", "Không thể xóa ảnh.");
        }
      } else if (deleteTarget.type === "assets_bulk" && deleteTarget.ids?.length) {
        const idsToDelete = deleteTarget.ids;
        const res = await fetch("/api/media/bulk-delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: idsToDelete }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          const idSet = new Set(idsToDelete);
          const clearedSet = new Set<string>(
            Array.isArray(data.clearedUrls) ? data.clearedUrls : []
          );
          setAssets((prev) => prev.filter((a) => !idSet.has(a.id)));
          setSelectedCdnIds([]);
          if (clearedSet.size > 0) {
            setSlots((prev) =>
              prev.map((s) =>
                s.imageUrl && clearedSet.has(s.imageUrl) ? { ...s, imageUrl: null } : s
              )
            );
          }
          notify("ok", `Đã xóa ${data.deletedCount ?? idsToDelete.length} ảnh khỏi CDN.`);
        } else {
          notify("err", data.error || "Không thể xóa hàng loạt ảnh CDN.");
        }
      } else if (deleteTarget.type === "category") {
        const res = await fetch(`/api/categories/${deleteTarget.id}`, {
          method: "DELETE",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          notify("err", data.error || "Không thể xóa danh mục");
          return;
        }
        setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        notify("ok", "Đã xóa danh mục.");
      }
      setDeleteTarget(null);
    } catch {
      notify("err", "Lỗi kết nối khi xóa dữ liệu.");
    } finally {
      setDeletingItem(false);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const laptopColumns: ColumnsType<LaptopRow> = [
    {
      title: "STT",
      key: "stt",
      width: 24,
      align: "center",
      className: "admin-stt-col",
      render: (_, __, idx) => (
        <span className="font-hud text-xs font-semibold text-[var(--muted)]">
          {(safeLaptopPage - 1) * laptopPageSize + idx + 1}
        </span>
      ),
    },
    {
      title: "Sản phẩm",
      dataIndex: "title",
      key: "title",
      width: 420,
      render: (_, l) => (
        <div className="flex items-center gap-3 min-w-[340px]">
          <button
            type="button"
            disabled={!l.coverImageUrl}
            onClick={() =>
              l.coverImageUrl &&
              setPreviewImage({ url: l.coverImageUrl, title: l.title })
            }
            title={l.coverImageUrl ? "Bấm để xem ảnh lớn" : "Chưa có ảnh"}
            className={`group relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-[var(--border)] text-left ${
              l.coverImageUrl
                ? "cursor-zoom-in hover:border-cyan-400 transition-colors"
                : "cursor-default"
            }`}
          >
            <SmartMedia
              src={l.coverImageUrl}
              alt={l.title}
              placeholderColor={l.placeholderColor}
              compact
              className="h-full w-full"
            />
            {l.coverImageUrl && (
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
                <ZoomIn className="h-4 w-4 text-cyan-300" />
              </span>
            )}
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Tag color="cyan" className="!m-0 !text-[10px]">
                {l.category.badgeLabel}
              </Tag>
              {l.featured && (
                <Tag color="gold" className="!m-0 !text-[10px]">
                  NỔI BẬT
                </Tag>
              )}
              <span className="text-[11px] text-[var(--muted)]">{l.brand}</span>
            </div>
            <Tooltip title={l.title}>
              <div className="mt-1 font-hud text-xs sm:text-sm font-bold text-[var(--text)] truncate">
                {l.title}
              </div>
            </Tooltip>
            <div className="text-[11px] text-[var(--muted)] truncate">
              {[l.cpu?.split("(")[0].trim(), l.ram?.split("(")[0].trim(), l.ssd?.split("(")[0].trim()]
                .filter(Boolean)
                .join(" • ")}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Giá bán",
      dataIndex: "price",
      key: "price",
      width: 130,
      sorter: (a, b) => a.price - b.price,
      render: (_, l) => {
        const isFlashActive = Boolean(
          l.status === "AVAILABLE" &&
            l.flashSalePrice &&
            l.flashSalePrice > 0 &&
            l.flashSaleEndsAt &&
            new Date(l.flashSaleEndsAt).getTime() > Date.now()
        );
        const activePrice = isFlashActive ? (l.flashSalePrice as number) : l.price;
        const strikePrice = isFlashActive
          ? Math.max(l.price, l.originalPrice || 0)
          : l.originalPrice && l.originalPrice > l.price
          ? l.originalPrice
          : null;

        return (
          <div>
            {isFlashActive && (
              <Tag color="volcano" className="!m-0 !mb-0.5 !px-1.5 !text-[9px] font-bold">
                ⚡ FLASH SALE
              </Tag>
            )}
            <div className="font-hud text-xs sm:text-sm font-bold text-[var(--amber)]">
              {formatVnd(activePrice)}
            </div>
            {strikePrice && strikePrice > activePrice && (
              <div className="text-[11px] text-[var(--muted)] line-through">
                {formatVnd(strikePrice)}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (status: string) => {
        const color =
          status === "AVAILABLE"
            ? "green"
            : status === "SOLD"
            ? "red"
            : status === "PREORDER"
            ? "gold"
            : "default";
        const label =
          status === "AVAILABLE"
            ? "Còn hàng"
            : status === "SOLD"
            ? "Đã bán"
            : status === "PREORDER"
            ? "Đặt trước"
            : "Đã ẩn";
        return <Tag color={color}>{label}</Tag>;
      },
    },
    {
      title: "Lượt xem",
      dataIndex: "views",
      key: "views",
      width: 105,
      sorter: (a, b) => a.views - b.views,
      render: (views: number) => (
        <span className="font-hud text-xs text-[var(--muted)]">{views}</span>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 265,
      fixed: "right",
      align: "center",
      render: (_, l) => (
        <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
          <Link
            href={`/laptop/${l.slug}`}
            target="_blank"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-2 font-hud text-[11px] font-semibold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
          >
            <ExternalLink className="h-3 w-3 shrink-0" />
            Xem
          </Link>
          <button
            type="button"
            onClick={() => openEditLaptop(l)}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-500/10 px-2 font-hud text-[11px] font-semibold text-[var(--amber)] hover:bg-amber-500/20 transition-colors"
          >
            <Edit3 className="h-3 w-3 shrink-0" />
            Sửa
          </button>
          <button
            type="button"
            onClick={() => handleMarkLaptopSold(l)}
            disabled={l.status === "SOLD" || markingLaptopSoldId === l.id}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-purple-400/45 bg-purple-500/10 px-2 font-hud text-[11px] font-semibold text-purple-300 hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
          >
            <CheckCircle2 className="h-3 w-3 shrink-0" />
            Đã bán
          </button>
          <button
            type="button"
            onClick={() => handleDeleteLaptop(l.id)}
            aria-label={`Xóa ${l.title}`}
            title="Xóa bài viết"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      ),
    },
  ];

  const cdnColumns: ColumnsType<MediaAssetRow> = [
    {
      title: "STT",
      key: "stt",
      width: 24,
      align: "center",
      className: "admin-stt-col",
      render: (_, __, idx) => (
        <span className="font-hud text-xs font-semibold text-[var(--muted)]">
          {(safeCdnPage - 1) * cdnPageSize + idx + 1}
        </span>
      ),
    },
    {
      title: "Ảnh",
      dataIndex: "url",
      key: "preview",
      width: 96,
      render: (_, a) => (
        <button
          type="button"
          onClick={() => setPreviewImage({ url: a.url, title: a.filename })}
          title="Bấm để xem ảnh lớn"
          className="group relative h-12 w-20 overflow-hidden rounded border border-[var(--border)] bg-black/40 cursor-zoom-in hover:border-cyan-400 transition-colors"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={a.url}
            alt={a.altText}
            loading="lazy"
            className="h-full w-full object-cover"
          />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
            <ZoomIn className="h-4 w-4 text-cyan-300" />
          </span>
        </button>
      ),
    },
    {
      title: "Tên file & Alt",
      dataIndex: "filename",
      key: "filename",
      render: (_, a) => (
        <div className="min-w-[180px] max-w-[320px]">
          <Tooltip title={a.filename}>
            <div className="truncate font-hud text-xs font-bold text-[var(--text)]">
              {a.filename}
            </div>
          </Tooltip>
          <div className="truncate text-[11px] text-[var(--muted)]">
            {a.altText || a.url}
          </div>
        </div>
      ),
    },
    {
      title: "Nguồn",
      dataIndex: "provider",
      key: "provider",
      width: 115,
      render: (provider: string, a) => (
        <div>
          <Tag color="cyan" className="!m-0 uppercase">
            {provider}
          </Tag>
          <div className="mt-0.5 text-[10px] text-[var(--muted)]">{a.mimeType}</div>
        </div>
      ),
    },
    {
      title: "Dung lượng",
      dataIndex: "sizeBytes",
      key: "sizeBytes",
      width: 110,
      sorter: (a, b) => a.sizeBytes - b.sizeBytes,
      render: (sizeBytes: number) => (
        <span className="font-mono text-xs text-[var(--muted)]">
          {formatBytes(sizeBytes)}
        </span>
      ),
    },
    {
      title: "Trạng thái WebP",
      key: "compressionStatus",
      width: 130,
      render: (_, a) => {
        const status = getAssetCompressionStatus(a);
        if (status === "compressed") {
          return (
            <Tag color="green" className="!m-0">
              Đã nén WebP
            </Tag>
          );
        }
        if (status === "other") {
          return (
            <Tag color="default" className="!m-0">
              Định dạng gốc
            </Tag>
          );
        }
        return (
          <Tag color="gold" className="!m-0">
            Chưa nén
          </Tag>
        );
      },
    },
    {
      title: "Ngày tải lên",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 155,
      sorter: (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      render: (createdAt: Date | string) => (
        <span className="text-xs text-[var(--muted)]">
          {formatDateTimeVi(createdAt)}
        </span>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 210,
      fixed: "right",
      render: (_, a) => {
        const isUncompressed = getAssetCompressionStatus(a) === "uncompressed";
        return (
          <div className="flex items-center gap-1.5">
            {isUncompressed && (
              <button
                type="button"
                disabled={compressingMedia}
                onClick={() => handleCompressAssets([a.id])}
                title="Chuyển ảnh này sang WebP & tự động cập nhật mọi link đang dùng"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--teal)]/50 bg-[var(--teal)]/12 px-2 py-1 text-[11px] font-semibold text-[var(--teal)] hover:bg-[var(--teal)]/20 disabled:opacity-50"
              >
                <Sparkles className="h-3 w-3" /> Nén
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(a.url);
                notify("ok", "Đã copy link ảnh!");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] text-[var(--cyan)] hover:border-cyan-400"
            >
              <Copy className="h-3 w-3" /> Copy
            </button>
            <button
              type="button"
              onClick={() => handleDeleteAsset(a.id)}
              aria-label={`Xóa ${a.filename}`}
              className="inline-flex items-center justify-center rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      },
    },
  ];

  const availableCount = laptops.filter((l) => l.status === "AVAILABLE").length;
  const newOrderCount = orders.filter((o) => o.status === "NEW").length;

  const brandSlotKeys = ["store_logo", "store_favicon", "seo_og_default"];
  const brandSlots = slots.filter((s) => brandSlotKeys.includes(s.slotKey));
  const bannerSlots = slots.filter((s) => !brandSlotKeys.includes(s.slotKey));

  const navCatalog: Record<
    TabKey,
    {
      defaultLabel: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
    }
  > = {
    overview: { defaultLabel: "Tổng quan", icon: LayoutDashboard },
    analytics: { defaultLabel: "Thống kê truy cập", icon: Activity },
    branding: { defaultLabel: "Thương hiệu & SEO", icon: Globe },
    laptops: { defaultLabel: "Bài viết Laptop", icon: Laptop, badge: laptops.length },
    categories: { defaultLabel: "Quản lý Danh mục", icon: FolderTree, badge: categories.length },
    media: { defaultLabel: "Giao diện & Banner", icon: ImageIcon, badge: bannerSlots.length },
    cdn: { defaultLabel: "Thư viện CDN", icon: Images, badge: assets.length },
    orders: { defaultLabel: "Đơn hàng", icon: ShoppingBag, badge: orders.length },
    customers: { defaultLabel: "Khách hàng", icon: Users },
    tradein: { defaultLabel: "Thu cũ đổi mới", icon: Repeat },
    appointments: { defaultLabel: "Lịch hẹn test máy", icon: CalendarClock },
    stockalerts: { defaultLabel: "Báo giảm giá & Email", icon: BellRing },
    marketing: { defaultLabel: "Flash Sale & Voucher", icon: Flame },
    blog: { defaultLabel: "Blog & SEO", icon: Newspaper },
    reviews: { defaultLabel: "Đánh giá khách", icon: Star },
    chat: { defaultLabel: "Live Chat", icon: MessageCircle, badge: chatUnreadCount },
    headermenu: { defaultLabel: "Menu Header", icon: MenuIcon },
    pricing: { defaultLabel: "Bảng giá & Công cụ", icon: Wrench },
    testprocess: { defaultLabel: "Test 15 bước", icon: ShieldCheck },
    settings: { defaultLabel: "Tích hợp & Thanh toán", icon: Settings },
    staff: { defaultLabel: "Nhân viên & Phân quyền", icon: Users },
    docs: { defaultLabel: "Tài liệu vận hành", icon: BookOpen },
  };

  const adminRole = normalizeAdminRole(adminUser.role);
  const roleMeta = ADMIN_ROLE_META[adminRole];

  const orderedMenuItems = sidebarPrefs.menuConfig.map((cfg) => ({
    ...cfg,
    ...navCatalog[cfg.key],
    label: cfg.customLabel?.trim() || navCatalog[cfg.key].defaultLabel,
  }));

  const visibleNavItems = orderedMenuItems.filter(
    (item) => item.visible && canAccessAdminTab(adminRole, item.key)
  );

  const activeNavTitle =
    orderedMenuItems.find((item) => item.key === tab)?.label || "Tổng quan";

  const moveMenuItem = (index: number, dir: -1 | 1) => {
    setSidebarPrefs((prev) => {
      const next = [...prev.menuConfig];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, menuConfig: next };
    });
  };

  return (
    <div
      className={`min-h-screen md:h-screen md:overflow-hidden flex bg-[var(--bg)] text-[var(--text)] ${
        sidebarPrefs.position === "right" ? "md:flex-row-reverse" : "md:flex-row"
      }`}
    >
      {/* Pro Sidebar Navigation (react-pro-sidebar) — always full viewport height on desktop */}
      <Sidebar
        collapsed={sidebarPrefs.collapsed}
        toggled={mobileSidebarOpen}
        onBackdropClick={() => setMobileSidebarOpen(false)}
        breakPoint="md"
        backgroundColor="var(--surface)"
        width={sidebarPrefs.width}
        collapsedWidth="76px"
        className="md:!sticky md:!top-0 md:!h-screen shrink-0"
        rootStyles={{
          borderRight:
            sidebarPrefs.position === "left" ? "1px solid var(--border)" : "none",
          borderLeft:
            sidebarPrefs.position === "right" ? "1px solid var(--border)" : "none",
          color: "var(--text)",
          zIndex: 40,
          ".ps-sidebar-container": {
            height: "100%",
            overflow: "hidden",
          },
        }}
      >
        <div className="flex h-full flex-col overflow-hidden">
          {/* Sidebar Brand & Collapse Button (fixed top, exact h-16 matching topbar header) */}
          <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3.5">
            {!sidebarPrefs.collapsed && (
              <div className="min-w-0">
                <div className="inline-block rounded bg-[var(--amber)] px-2 py-0.5 font-hud text-[10px] font-extrabold text-black">
                  ADMIN HUD
                </div>
                <div className="mt-0.5 font-hud text-xs font-bold text-[var(--text)] truncate leading-tight">
                  {setting.storeName}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                setSidebarPrefs((p) => ({ ...p, collapsed: !p.collapsed }))
              }
              aria-label={sidebarPrefs.collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
              className={`hidden md:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)] ${
                sidebarPrefs.collapsed ? "mx-auto" : ""
              }`}
            >
              {sidebarPrefs.collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Scrollable Menu Area */}
          <div className="flex-1 min-h-0 overflow-y-auto py-2">
            <Menu
              menuItemStyles={{
                subMenuContent: {
                  backgroundColor: "transparent",
                },
                button: ({ active, level }) => ({
                  backgroundColor: active ? "rgba(242, 177, 52, 0.14)" : "transparent",
                  color: active ? "var(--amber)" : "var(--text)",
                  borderLeft:
                    sidebarPrefs.position === "left"
                      ? active
                        ? "3px solid var(--amber)"
                        : "3px solid transparent"
                      : "none",
                  borderRight:
                    sidebarPrefs.position === "right"
                      ? active
                        ? "3px solid var(--amber)"
                        : "3px solid transparent"
                      : "none",
                  fontSize: level === 0 ? "12.5px" : "13px",
                  fontWeight: active ? 700 : level === 0 ? 700 : 500,
                  padding: level === 0 ? "10px 12px" : "9px 14px 9px 26px",
                  "&:hover": {
                    backgroundColor: "var(--surface-2)",
                    color: "var(--amber)",
                  },
                }),
              }}
            >
              {ADMIN_TAB_GROUPS.map((group) => {
                const groupItems = visibleNavItems.filter((item) =>
                  group.keys.includes(item.key)
                );
                if (groupItems.length === 0) return null;
                const GroupIcon =
                  group.id === "overview"
                    ? LayoutDashboard
                    : group.id === "sales"
                    ? ShoppingBag
                    : group.id === "inventory"
                    ? Laptop
                    : group.id === "care"
                    ? MessageCircle
                    : group.id === "growth"
                    ? Flame
                    : Settings;
                const isGroupActive = groupItems.some((item) => item.key === tab);

                return (
                  <SubMenu
                    key={group.id}
                    label={group.label}
                    icon={<GroupIcon className="h-4 w-4 text-[var(--cyan)]" />}
                    defaultOpen={isGroupActive || group.id === "overview" || group.id === "sales"}
                  >
                    {groupItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <MenuItem
                          key={item.key}
                          active={tab === item.key}
                          icon={<Icon className="h-4 w-4" />}
                          suffix={
                            sidebarPrefs.showBadges &&
                            !sidebarPrefs.collapsed &&
                            item.badge !== undefined ? (
                              <span className="rounded-full bg-[var(--surface-2)] px-2 py-0.5 font-hud text-[10px] text-[var(--muted)] border border-[var(--border)]">
                                {item.badge}
                              </span>
                            ) : undefined
                          }
                          component={
                            <Link
                              href={
                                item.key === "overview"
                                  ? "/admin"
                                  : `/admin?tab=${item.key}`
                              }
                              onClick={(e) => {
                                if (
                                  !e.metaKey &&
                                  !e.ctrlKey &&
                                  !e.shiftKey &&
                                  !e.altKey
                                ) {
                                  e.preventDefault();
                                  setTab(item.key);
                                  setMobileSidebarOpen(false);
                                }
                              }}
                            />
                          }
                        >
                          {item.label}
                        </MenuItem>
                      );
                    })}
                  </SubMenu>
                );
              })}
            </Menu>
          </div>

          <div className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] pt-2 pb-3">
            <Menu
              menuItemStyles={{
                button: {
                  color: "var(--muted)",
                  borderLeft:
                    sidebarPrefs.position === "left"
                      ? "3px solid transparent"
                      : "none",
                  borderRight:
                    sidebarPrefs.position === "right"
                      ? "3px solid transparent"
                      : "none",
                  fontSize: "13px",
                  fontWeight: 500,
                  padding: "10px 14px",
                  "&:hover": {
                    backgroundColor: "var(--surface-2)",
                    color: "var(--text)",
                  },
                },
              }}
            >
              <MenuItem
                icon={<SlidersHorizontal className="h-4 w-4 text-[var(--amber)]" />}
                onClick={() => {
                  setMobileSidebarOpen(false);
                  setSidebarSettingsOpen(true);
                }}
              >
                Cài đặt Sidebar
              </MenuItem>
              <MenuItem
                icon={<LogOut className="h-4 w-4 text-[var(--red)]" />}
                onClick={handleLogout}
              >
                Đăng xuất
              </MenuItem>
            </Menu>
          </div>
        </div>
      </Sidebar>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col md:h-screen md:overflow-y-auto">
        {/* Top Bar (exact h-16 matching sidebar header) */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 sm:px-6 backdrop-blur-xl">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Mở menu quản trị"
              className="md:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
            >
              <MenuIcon className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-hud text-sm sm:text-base font-bold text-[var(--text)] truncate leading-tight">
                {activeNavTitle}
              </h1>
              <p className="mt-0.5 text-[11px] text-[var(--muted)] truncate leading-tight">
                Xin chào, {adminUser.displayName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Chuyển giao diện Sáng" : "Chuyển giao diện Tối"
              }
              title={
                theme === "dark" ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 sm:px-3 font-hud text-xs font-semibold text-[var(--text)] hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-colors"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[var(--amber)]" />
                  <span className="hidden sm:inline">Sáng</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[var(--cyan)]" />
                  <span className="hidden sm:inline">Tối</span>
                </>
              )}
            </button>

            <Link
              href="/"
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 font-hud text-xs font-semibold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Xem Web Shop</span>
            </Link>

            <AdminNotificationsBell
              onNavigateTab={(nextTab) => setTab(nextTab)}
              refreshSignal={notifRefreshSignal}
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1680px] flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && (
          <AdminOverviewPanel
            adminName={adminUser.displayName}
            laptops={laptops}
            orders={orders}
            slots={slots}
            setting={setting}
            chatUnreadCount={chatUnreadCount}
            refreshSignal={notifRefreshSignal}
            onNavigateTab={(nextTab) => setTab(nextTab)}
            onNewLaptop={() => {
              setTab("laptops");
              openNewLaptop();
            }}
          />
        )}

        {/* TAB 1A: VISITOR ANALYTICS & IP HISTORY */}
        {tab === "analytics" && <AdminAnalyticsPanel notify={notify} />}

        {/* TAB 1B: BRANDING & GLOBAL SEO (WHITE-LABEL READY) */}
        {tab === "branding" && (
          <AdminBrandingAndSeoPanel
            setting={{
              storeName: setting.storeName,
              shortArea: setting.shortArea || "",
              regionName: setting.regionName || "",
              tagline: setting.tagline,
              phone: setting.phone,
              zaloUrl: setting.zaloUrl,
              facebookUrl: setting.facebookUrl || "",
              supportEmail: setting.supportEmail || "",
              address: setting.address,
              googleMapUrl: setting.googleMapUrl,
              workingHours: setting.workingHours,
              announcementText: setting.announcementText,
              footerDescription: setting.footerDescription || "",
              siteUrl: setting.siteUrl || "",
              seoTitle: setting.seoTitle || "",
              seoDescription: setting.seoDescription || "",
              seoKeywords: setting.seoKeywords || "",
            }}
            onChangeSetting={(patch) =>
              setSetting((prev) => ({ ...prev, ...patch }))
            }
            onSaveSetting={saveCurrentSettings}
            saving={savingSettings}
            brandSlots={brandSlots}
            uploadingImage={uploadingImage}
            onUploadSlotFile={uploadFile}
            onUpdateSlot={handleUpdateSlot}
            onOpenCdn={() => setTab("cdn")}
            onPreviewImage={(url, title) => setPreviewImage({ url, title })}
          />
        )}

        {/* TAB 2: LAPTOPS CRUD */}
        {tab === "laptops" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-hud text-lg font-bold text-[var(--text)]">
                  Danh sách bài viết Laptop đang bán ({filteredLaptops.length}
                  {filteredLaptops.length !== laptops.length ? `/${laptops.length}` : ""})
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Tìm kiếm nhanh, lọc theo danh mục, hãng, trạng thái và phân trang.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReloadLaptops}
                  disabled={reloadingLaptops}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${reloadingLaptops ? "animate-spin" : ""}`}
                  />
                  {reloadingLaptops ? "Đang tải..." : "Tải lại"}
                </button>
                <button
                  type="button"
                  onClick={openNewLaptop}
                  className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2 font-hud text-xs uppercase"
                >
                  <Plus className="h-4 w-4" /> Đăng Laptop Mới
                </button>
              </div>
            </div>

            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="hud-frame hud-chamfer p-3.5">
                <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
                  <Laptop className="h-3.5 w-3.5 text-[var(--cyan)]" /> Tổng bài viết
                </div>
                <div className="mt-1 font-hud text-2xl font-bold text-[var(--cyan)]">
                  {laptops.length}
                </div>
              </div>
              <div className="hud-frame hud-chamfer p-3.5">
                <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--teal)]" /> Đang sẵn kho
                </div>
                <div className="mt-1 font-hud text-2xl font-bold text-[var(--teal)]">
                  {availableCount}
                </div>
              </div>
              <div className="hud-frame hud-chamfer p-3.5">
                <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--amber)]" /> Nổi bật Carousel
                </div>
                <div className="mt-1 font-hud text-2xl font-bold text-[var(--amber)]">
                  {laptops.filter((l) => l.featured).length}
                </div>
              </div>
              <div className="hud-frame hud-chamfer p-3.5">
                <div className="font-hud text-xs text-[var(--muted)] flex items-center gap-1.5">
                  <EyeOff className="h-3.5 w-3.5 text-[var(--muted)]" /> Đã bán / Đã ẩn
                </div>
                <div className="mt-1 font-hud text-2xl font-bold text-[var(--text)]">
                  {laptops.filter((l) => l.status === "SOLD" || l.status === "HIDDEN").length}
                </div>
              </div>
            </div>

            {/* Filter Toolbar (Ant Design Inputs & Selects) */}
            <div className="hud-frame rounded-xl p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
                <div className="lg:col-span-4">
                  <Input
                    allowClear
                    value={laptopSearch}
                    onChange={(e) => {
                      setLaptopSearch(e.target.value);
                      setLaptopPage(1);
                    }}
                    prefix={<Search className="h-3.5 w-3.5 text-[var(--muted)]" />}
                    placeholder="Tìm tên máy, CPU, RAM, slug..."
                  />
                </div>

                <div className="lg:col-span-2">
                  <Select
                    value={laptopCatFilter}
                    onChange={(val) => {
                      setLaptopCatFilter(val);
                      setLaptopPage(1);
                    }}
                    className="!w-full"
                    options={[
                      { value: "ALL", label: "Tất cả danh mục" },
                      ...categories.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                  />
                </div>

                <div className="lg:col-span-2">
                  <Select
                    value={laptopBrandFilter}
                    onChange={(val) => {
                      setLaptopBrandFilter(val);
                      setLaptopPage(1);
                    }}
                    className="!w-full"
                    options={[
                      { value: "ALL", label: "Tất cả hãng" },
                      ...laptopBrandOptions.map((b) => ({ value: b, label: b })),
                    ]}
                  />
                </div>

                <div className="lg:col-span-2">
                  <Select
                    value={laptopStatusFilter}
                    onChange={(val) => {
                      setLaptopStatusFilter(val);
                      setLaptopPage(1);
                    }}
                    className="!w-full"
                    options={[
                      { value: "ALL", label: "Mọi trạng thái" },
                      { value: "AVAILABLE", label: "Còn hàng" },
                      { value: "FEATURED", label: "Nổi bật Carousel" },
                      { value: "SOLD", label: "Đã bán" },
                      { value: "PREORDER", label: "Đặt trước" },
                      { value: "HIDDEN", label: "Đã ẩn" },
                    ]}
                  />
                </div>

                <div className="lg:col-span-2">
                  <Select
                    value={laptopSort}
                    onChange={(val) => {
                      setLaptopSort(val);
                      setLaptopPage(1);
                    }}
                    className="!w-full"
                    options={[
                      { value: "newest", label: "Còn hàng lên đầu" },
                      { value: "featured", label: "Nổi bật Carousel" },
                      { value: "created_desc", label: "Mới đăng nhất" },
                      { value: "price_asc", label: "Giá tăng dần" },
                      { value: "price_desc", label: "Giá giảm dần" },
                      { value: "views", label: "Xem nhiều" },
                      { value: "orders", label: "Đặt nhiều" },
                    ]}
                  />
                </div>
              </div>

              {hasLaptopFilter && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t hairline-border pt-2 text-xs">
                  <span className="text-[var(--muted)]">
                    Tìm thấy{" "}
                    <strong className="text-[var(--amber)]">
                      {filteredLaptops.length}
                    </strong>{" "}
                    bài viết phù hợp
                  </span>
                  <button
                    type="button"
                    onClick={resetLaptopFilters}
                    className="rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 font-hud text-[11px] text-red-400 hover:bg-red-500/20"
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              )}
            </div>

            <BulkSelectionBar
              selectedCount={selectedLaptopIds.length}
              itemLabel="bài viết laptop"
              onClear={() => setSelectedLaptopIds([])}
              onBulkDelete={handleBulkDeleteLaptops}
              deleting={deletingItem}
            />

            {filteredLaptops.length === 0 ? (
              <div className="hud-frame rounded-xl p-8 text-center space-y-3">
                <p className="text-sm text-[var(--muted)]">
                  Không có bài viết laptop nào khớp bộ lọc hiện tại.
                </p>
                {hasLaptopFilter && (
                  <button
                    type="button"
                    onClick={resetLaptopFilters}
                    className="hud-btn-gold hud-chamfer-sm px-4 py-2 font-hud text-xs uppercase"
                  >
                    Xem lại tất cả
                  </button>
                )}
              </div>
            ) : (
              <div className="hud-frame rounded-xl overflow-hidden p-2 sm:p-3">
                <Table<LaptopRow>
                  rowKey="id"
                  size="middle"
                  columns={laptopColumns}
                  dataSource={filteredLaptops}
                  scroll={{ x: 1080 }}
                  rowSelection={{
                    selectedRowKeys: selectedLaptopIds,
                    preserveSelectedRowKeys: true,
                    onChange: (keys) => setSelectedLaptopIds(keys.map(String)),
                  }}
                  pagination={{
                    current: safeLaptopPage,
                    pageSize: laptopPageSize,
                    total: filteredLaptops.length,
                    showSizeChanger: true,
                    pageSizeOptions: ["10", "20", "50"],
                    showTotal: (total, range) =>
                      `Hiển thị ${range[0]}–${range[1]} trong ${total} bài viết`,
                    onChange: (page, size) => {
                      setLaptopPage(page);
                      if (size && size !== laptopPageSize) {
                        setLaptopPageSize(size);
                        setLaptopPage(1);
                      }
                    },
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* TAB: CATEGORIES CRUD */}
        {tab === "categories" && (
          <AdminCategoriesPanel
            categories={categories}
            onNewCategory={openNewCategory}
            onEditCategory={openEditCategory}
            onDeleteCategory={handleDeleteCategory}
            onCategoriesDeleted={(deletedIds) =>
              setCategories((prev) =>
                prev.filter((c) => !deletedIds.includes(c.id))
              )
            }
            notify={notify}
          />
        )}

        {/* TAB 3: STOREFRONT BANNERS & HOMEPAGE LAYOUT */}
        {tab === "media" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-hud text-lg font-bold text-[var(--amber)]">
                  Giao diện Trang Chủ &amp; Banner Quảng Cáo ({bannerSlots.length} banner)
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Quản lý Banner hiển thị trên trang chủ và cấu hình các nút chọn nhanh / danh mục nổi bật. (Logo, Favicon &amp; Ảnh OG SEO nằm tại tab{" "}
                  <button
                    type="button"
                    onClick={() => setTab("branding")}
                    className="font-semibold text-[var(--cyan)] underline hover:text-[var(--amber)]"
                  >
                    Thương hiệu &amp; SEO
                  </button>
                  ).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab("branding")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/10 px-3.5 py-2 font-hud text-xs font-semibold text-[var(--amber)] hover:bg-amber-500/20 transition-colors"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Đổi Logo / Favicon / OG SEO →
                </button>
                <button
                  type="button"
                  onClick={() => setTab("cdn")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3.5 py-2 font-hud text-xs font-semibold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
                >
                  <Images className="h-3.5 w-3.5" />
                  Mở Thư viện CDN ({assets.length}) →
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bannerSlots.map((slot) => {
                const defaultUrl = DEFAULT_SLOT_IMAGE_MAP[slot.slotKey] || null;
                const effectiveUrl = slot.imageUrl || defaultUrl;
                const isCustom = Boolean(slot.imageUrl);
                return (
                  <div key={slot.id} className="hud-frame hud-chamfer p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-hud text-sm font-bold text-[var(--text)]">
                            {slot.label}
                          </h3>
                          <span
                            className={`rounded-full border px-2 py-0.5 font-hud text-[10px] font-bold ${
                              isCustom
                                ? "border-cyan-400/45 bg-cyan-500/15 text-[var(--cyan)]"
                                : "border-emerald-400/40 bg-emerald-500/10 text-[var(--teal)]"
                            }`}
                          >
                            {isCustom ? "Ảnh tùy chỉnh Admin" : "Ảnh mặc định (Source)"}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--muted)]">{slot.description}</p>
                        <p className="mt-0.5 font-hud text-[11px] text-[var(--cyan)]">
                          Kích thước khuyên dùng: {slot.recommendedSize}
                        </p>
                      </div>
                    </div>

                    <div
                      onClick={() =>
                        effectiveUrl &&
                        setPreviewImage({ url: effectiveUrl, title: slot.label })
                      }
                      title={effectiveUrl ? "Bấm để xem ảnh lớn" : undefined}
                      className={`group relative aspect-video w-full overflow-hidden rounded-lg border border-[var(--border)] ${
                        effectiveUrl
                          ? "cursor-zoom-in hover:border-cyan-400 transition-colors"
                          : ""
                      }`}
                    >
                      <SmartMedia
                        src={effectiveUrl}
                        alt={slot.label}
                        placeholderColor={slot.placeholderColor}
                        placeholderLabel={slot.label}
                        className="h-full w-full"
                      />
                      {effectiveUrl && (
                        <span className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-black/65 px-2 py-1 font-hud text-[10px] text-cyan-300 opacity-0 group-hover:opacity-100 transition-opacity">
                          <ZoomIn className="h-3.5 w-3.5" /> Xem lớn
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="hud-btn-gold hud-chamfer-sm cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 font-hud text-xs">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingImage ? "Đang tải..." : "Upload Ảnh Mới"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) uploadFile(f, slot.slotKey);
                          }}
                        />
                      </label>

                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={slot.placeholderColor}
                          onChange={(e) =>
                            handleUpdateSlot(slot.slotKey, {
                              placeholderColor: e.target.value,
                            })
                          }
                          title="Đổi màu nền khi chưa có ảnh"
                          className="h-8 w-8 cursor-pointer rounded border border-[var(--border)] bg-transparent"
                        />
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSlot(slot.slotKey, { imageUrl: null })
                            }
                            className="rounded border border-[var(--red)]/40 px-2.5 py-1.5 font-hud text-xs text-[var(--red)]"
                          >
                            Về ảnh mặc định
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <AdminStorefrontConfigPanel
              categories={categories}
              initialHomeQuickPicksJson={setting.homeQuickPicksJson}
              initialHomePopularCategoriesJson={setting.homePopularCategoriesJson}
              initialCatalogFiltersJson={setting.catalogFiltersJson}
              onSaved={(updated) =>
                setSetting((prev) => ({
                  ...prev,
                  ...updated,
                }))
              }
            />
          </div>
        )}

        {/* TAB 3B: CDN MEDIA LIBRARY WITH TABLE/GRID VIEW, MULTI-SELECT & PAGINATION */}
        {tab === "cdn" && (
          <div className="space-y-4">
            <AdminInfraCard
              notify={notify}
              onMigrated={() => router.refresh()}
            />
            <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3.5">
                <div>
                  <h2 className="font-hud text-lg font-bold text-[var(--text)]">
                    Thư viện ảnh CDN ({assets.length} ảnh)
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    Provider hiện tại: <strong className="uppercase text-[var(--cyan)]">{setting.cdnProvider}</strong>
                    {" • "}Đã nén WebP: <strong className="text-[var(--teal)]">{cdnCompressionStats.compressedCount}</strong>
                    {" • "}Chưa nén: <strong className="text-[var(--amber)]">{cdnCompressionStats.uncompressedCount}</strong>
                    {(cdnSearch.trim() || cdnCompressionFilter !== "all") && ` • Khớp bộ lọc: ${filteredAssets.length} ảnh`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-48 sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--muted)]" />
                    <input
                      type="text"
                      value={cdnSearch}
                      onChange={(e) => {
                        setCdnSearch(e.target.value);
                        setCdnPage(1);
                      }}
                      placeholder="Tìm tên ảnh, alt, provider..."
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] pl-8 pr-3 py-2 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
                    />
                  </div>

                  <Select<"all" | "uncompressed" | "compressed">
                    value={cdnCompressionFilter}
                    onChange={(val) => {
                      setCdnCompressionFilter(val);
                      setCdnPage(1);
                    }}
                    className="min-w-[165px]"
                    options={[
                      { value: "all", label: `Tất cả (${assets.length})` },
                      {
                        value: "uncompressed",
                        label: `Chưa nén (${cdnCompressionStats.uncompressedCount})`,
                      },
                      {
                        value: "compressed",
                        label: `Đã nén WebP (${cdnCompressionStats.compressedCount})`,
                      },
                    ]}
                  />

                  {cdnCompressionStats.uncompressedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCdnCompressionFilter("uncompressed");
                        setCdnPage(1);
                        setSelectedCdnIds(cdnCompressionStats.uncompressedIds);
                        notify(
                          "ok",
                          `Đã chọn ${cdnCompressionStats.uncompressedCount} ảnh chưa nén. Bấm "Nén WebP" để xử lý.`
                        );
                      }}
                      title="Lọc và chọn toàn bộ ảnh JPG/PNG chưa nén WebP"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--teal)]/50 bg-[var(--teal)]/12 px-3 py-2 font-hud text-xs font-bold text-[var(--teal)] hover:bg-[var(--teal)]/20 transition-colors cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Chọn chưa nén ({cdnCompressionStats.uncompressedCount})
                    </button>
                  )}

                  {/* View Mode Switcher: Table (AntD) vs Grid */}
                  <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
                    <button
                      type="button"
                      onClick={() => setCdnViewMode("table")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-hud text-[11px] font-semibold transition-colors ${
                        cdnViewMode === "table"
                          ? "bg-cyan-500/20 text-[var(--cyan)]"
                          : "text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      <Table2 className="h-3.5 w-3.5" />
                      Bảng
                    </button>
                    <button
                      type="button"
                      onClick={() => setCdnViewMode("grid")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-hud text-[11px] font-semibold transition-colors ${
                        cdnViewMode === "grid"
                          ? "bg-cyan-500/20 text-[var(--cyan)]"
                          : "text-[var(--muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      Lưới
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleScanOrphanMedia}
                    disabled={scanningOrphans}
                    title="Tìm và xóa các ảnh trên CDN không còn được gắn vào laptop, blog hay avatar nào"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/12 px-3 py-2 font-hud text-xs font-bold text-[var(--amber)] hover:bg-amber-500/20 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {scanningOrphans ? "Đang quét..." : "Quét ảnh rác"}
                  </button>

                  <label className="hud-btn-purple hud-chamfer-sm cursor-pointer inline-flex items-center gap-2 px-4 py-2 font-hud text-xs">
                    <Upload className="h-4 w-4" />
                    {uploadingImage ? "Đang tải..." : "Upload Ảnh Lên CDN"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadFile(f);
                      }}
                    />
                  </label>
                </div>
              </div>

              <BulkSelectionBar
                selectedCount={selectedCdnIds.length}
                itemLabel="ảnh CDN"
                onClear={() => setSelectedCdnIds([])}
                onBulkDelete={handleBulkDeleteAssets}
                deleting={deletingItem || compressingMedia}
                extraActions={
                  selectedUncompressedIds.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => handleCompressAssets(selectedUncompressedIds)}
                      disabled={compressingMedia || deletingItem}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--teal)]/60 bg-[var(--teal)]/15 px-3.5 py-1.5 font-hud text-xs font-bold text-[var(--teal)] hover:bg-[var(--teal)] hover:text-slate-950 transition-colors disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {compressingMedia
                        ? "Đang nén WebP..."
                        : `Nén WebP (${selectedUncompressedIds.length} ảnh)`}
                    </button>
                  ) : null
                }
              />

              {filteredAssets.length === 0 ? (
                <p className="py-10 text-center text-xs text-[var(--muted)]">
                  {assets.length === 0
                    ? "Chưa có ảnh nào được upload. Bạn có thể upload ảnh sản phẩm hoặc banner bất kỳ lúc nào."
                    : "Không có ảnh nào khớp từ khóa tìm kiếm."}
                </p>
              ) : cdnViewMode === "table" ? (
                <Table<MediaAssetRow>
                  rowKey="id"
                  size="middle"
                  columns={cdnColumns}
                  dataSource={filteredAssets}
                  scroll={{ x: 820 }}
                  rowSelection={{
                    selectedRowKeys: selectedCdnIds,
                    preserveSelectedRowKeys: true,
                    onChange: (keys) => setSelectedCdnIds(keys.map(String)),
                  }}
                  pagination={{
                    current: safeCdnPage,
                    pageSize: cdnPageSize,
                    total: filteredAssets.length,
                    showSizeChanger: true,
                    pageSizeOptions: ["10", "15", "20", "30"],
                    showTotal: (total, range) =>
                      `Hiển thị ${range[0]}–${range[1]} trong ${total} ảnh CDN`,
                    onChange: (page, size) => {
                      setCdnPage(page);
                      if (size && size !== cdnPageSize) {
                        setCdnPageSize(size);
                        setCdnPage(1);
                      }
                    },
                  }}
                />
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                    <button
                      type="button"
                      onClick={() => {
                        const pageIds = paginatedAssets.map((a) => a.id);
                        const allSelectedOnPage = pageIds.every((id) =>
                          selectedCdnIds.includes(id)
                        );
                        setSelectedCdnIds((prev) =>
                          allSelectedOnPage
                            ? prev.filter((id) => !pageIds.includes(id))
                            : Array.from(new Set([...prev, ...pageIds]))
                        );
                      }}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-hud text-[11px] font-semibold text-[var(--cyan)] hover:border-cyan-400"
                    >
                      {paginatedAssets.every((a) => selectedCdnIds.includes(a.id))
                        ? "Bỏ chọn trang này"
                        : "Chọn tất cả trang này"}
                    </button>
                    <span>Trang {safeCdnPage}/{totalCdnPages}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {paginatedAssets.map((a) => {
                      const isSelected = selectedCdnIds.includes(a.id);
                      return (
                        <div
                          key={a.id}
                          className={`rounded-lg border p-2 space-y-2 transition-colors ${
                            isSelected
                              ? "border-[var(--amber)] bg-amber-500/10"
                              : "border-[var(--border)] bg-[var(--surface-2)]"
                          }`}
                        >
                          <div className="relative aspect-video overflow-hidden rounded bg-black/40 group">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={a.url}
                              alt={a.altText}
                              loading="lazy"
                              onClick={() =>
                                setPreviewImage({ url: a.url, title: a.filename })
                              }
                              title="Bấm để xem ảnh lớn"
                              className="h-full w-full object-cover cursor-zoom-in"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewImage({ url: a.url, title: a.filename })
                              }
                              title="Phóng to ảnh"
                              className="absolute right-1 bottom-1 rounded bg-black/70 p-1 text-cyan-300 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <ZoomIn className="h-3.5 w-3.5" />
                            </button>
                            <div className="absolute left-1.5 top-1.5 rounded bg-black/65 p-0.5 leading-none">
                              <Checkbox
                                checked={isSelected}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setSelectedCdnIds((prev) =>
                                    checked
                                      ? Array.from(new Set([...prev, a.id]))
                                      : prev.filter((id) => id !== a.id)
                                  );
                                }}
                              />
                            </div>
                            <span className="absolute right-1 top-1 rounded bg-black/70 px-1.5 py-0.5 font-hud text-[9px] uppercase text-cyan-300">
                              {a.provider}
                            </span>
                            {(() => {
                              const st = getAssetCompressionStatus(a);
                              return (
                                <span
                                  className={`absolute left-1.5 bottom-1 rounded px-1.5 py-0.5 font-hud text-[9px] font-bold ${
                                    st === "compressed"
                                      ? "bg-emerald-500/85 text-slate-950"
                                      : st === "uncompressed"
                                      ? "bg-amber-400/90 text-slate-950"
                                      : "bg-slate-700/85 text-slate-100"
                                  }`}
                                >
                                  {st === "compressed"
                                    ? "WebP"
                                    : st === "uncompressed"
                                    ? "Chưa nén"
                                    : "Gốc"}
                                </span>
                              );
                            })()}
                          </div>
                          <div className="truncate text-[11px] font-medium text-[var(--text)]" title={a.filename}>
                            {a.filename}
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(a.url);
                                  notify("ok", "Đã copy link ảnh!");
                                }}
                                className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-1 text-[10px] text-[var(--cyan)] hover:border-cyan-400"
                              >
                                <Copy className="h-3 w-3" /> Copy
                              </button>
                              {getAssetCompressionStatus(a) === "uncompressed" && (
                                <button
                                  type="button"
                                  disabled={compressingMedia}
                                  onClick={() => handleCompressAssets([a.id])}
                                  title="Nén sang WebP"
                                  className="inline-flex items-center gap-1 rounded border border-[var(--teal)]/50 bg-[var(--teal)]/12 px-2 py-1 text-[10px] font-semibold text-[var(--teal)] hover:bg-[var(--teal)]/20 disabled:opacity-50"
                                >
                                  <Sparkles className="h-3 w-3" /> Nén
                                </button>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteAsset(a.id)}
                              aria-label={`Xóa ${a.filename}`}
                              className="rounded p-1 text-[var(--red)] hover:bg-[var(--red)]/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {cdnViewMode === "grid" && filteredAssets.length > 0 && (
              <div className="hud-frame rounded-xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="font-hud text-xs text-[var(--muted)]">
                  Hiển thị{" "}
                  <strong className="text-[var(--text)]">
                    {(safeCdnPage - 1) * cdnPageSize + 1}–
                    {Math.min(safeCdnPage * cdnPageSize, filteredAssets.length)}
                  </strong>{" "}
                  trong{" "}
                  <strong className="text-[var(--amber)]">{filteredAssets.length}</strong>{" "}
                  ảnh CDN
                </span>
                <Pagination
                  current={safeCdnPage}
                  pageSize={cdnPageSize}
                  total={filteredAssets.length}
                  showSizeChanger
                  pageSizeOptions={["10", "15", "20", "30"]}
                  onChange={(page, size) => {
                    setCdnPage(page);
                    if (size && size !== cdnPageSize) {
                      setCdnPageSize(size);
                      setCdnPage(1);
                    }
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* TAB 4A: CUSTOMERS */}
        {tab === "customers" && <AdminCustomersPanel notify={notify} />}

        {/* TAB 4: ORDERS */}
        {tab === "orders" && (
          <AdminOrdersPanel
            orders={orders}
            laptops={laptops}
            storeName={setting.storeName}
            storePhone={setting.phone}
            storeAddress={setting.address}
            canViewProfit={roleMeta.canViewProfit}
            canDeleteCritical={roleMeta.canDeleteCritical}
            reloading={reloadingOrders}
            onReload={handleReloadOrders}
            onOrderAction={handleOrderAction}
            onOrdersDeleted={(deletedIds) =>
              setOrders((prev) => prev.filter((o) => !deletedIds.includes(o.id)))
            }
            notify={notify}
          />
        )}

        {tab === "staff" && canAccessAdminTab(adminRole, "staff") && (
          <AdminStaffPanel
            currentUsername={adminUser.username}
            notify={notify}
          />
        )}

        {/* TAB 4.1: THU CŨ ĐỔI MỚI */}
        {tab === "tradein" && <AdminTradeInAndApptsPanel section="tradein" notify={notify} />}

        {/* TAB 4.1B: LỊCH HẸN TEST MÁY */}
        {tab === "appointments" && <AdminTradeInAndApptsPanel section="appointments" notify={notify} />}

        {/* TAB 4.1C: BÁO GIẢM GIÁ & EMAIL */}
        {tab === "stockalerts" && <AdminTradeInAndApptsPanel section="stockalerts" notify={notify} />}

        {/* TAB 4.2: FLASH SALE & MÃ GIẢM GIÁ */}
        {tab === "marketing" && (
          <AdminMarketingAndReviewsPanel
            section="marketing"
            laptops={laptops}
            notify={notify}
            onRefreshLaptops={handleReloadLaptops}
            storeName={setting.storeName}
            siteUrl={setting.siteUrl}
          />
        )}

        {/* TAB 4.3: BLOG & SEO */}
        {tab === "blog" && (
          <AdminMarketingAndReviewsPanel
            section="blog"
            laptops={laptops}
            notify={notify}
            storeName={setting.storeName}
            siteUrl={setting.siteUrl}
          />
        )}

        {/* TAB 4.4: ĐÁNH GIÁ KHÁCH HÀNG */}
        {tab === "reviews" && (
          <AdminMarketingAndReviewsPanel
            section="reviews"
            laptops={laptops}
            notify={notify}
            storeName={setting.storeName}
            siteUrl={setting.siteUrl}
          />
        )}

        {/* TAB 4.5: LIVE CHAT */}
        {tab === "chat" && (
          <AdminLiveChatPanel onUnreadCountChange={setChatUnreadCount} />
        )}

        {/* TAB 4.5A: MENU HEADER */}
        {tab === "headermenu" && (
          <AdminHeaderMenuPanel
            initialHeaderMenuJson={setting.headerMenuJson}
            initialHeaderMenuBackupsJson={setting.headerMenuBackupsJson}
            notify={notify}
            onSaved={(updated) =>
              setSetting((prev) => ({
                ...prev,
                headerMenuJson: updated.headerMenuJson,
                ...(updated.headerMenuBackupsJson !== undefined
                  ? { headerMenuBackupsJson: updated.headerMenuBackupsJson }
                  : {}),
              }))
            }
          />
        )}

        {/* TAB 4.5: BẢNG GIÁ NÂNG CẤP, BẢO HÀNH & CÔNG CỤ */}
        {tab === "pricing" && (
          <AdminUpgradePricingPanel
            initialUpgradePricingJson={setting.upgradePricingJson}
            initialWarrantyPolicyJson={setting.warrantyPolicyJson}
            initialInstallmentConfigJson={setting.installmentConfigJson}
            initialConfigAdvisorJson={setting.configAdvisorJson}
            initialTradeInPricingJson={setting.tradeInPricingJson}
            notify={notify}
            onSaved={(updated) =>
              setSetting((prev) => ({
                ...prev,
                upgradePricingJson: updated.upgradePricingJson,
                warrantyPolicyJson: updated.warrantyPolicyJson,
                installmentConfigJson: updated.installmentConfigJson,
                configAdvisorJson: updated.configAdvisorJson,
                tradeInPricingJson: updated.tradeInPricingJson,
              }))
            }
          />
        )}

        {/* TAB 4.6: TEST 15 BƯỚC */}
        {tab === "testprocess" && (
          <AdminTestProcessPanel
            initialTestProcessJson={setting.testProcessJson}
            notify={notify}
            onSaved={(testProcessJson) =>
              setSetting((prev) => ({
                ...prev,
                testProcessJson,
              }))
            }
          />
        )}

        {/* TAB 5: INTEGRATIONS & PAYMENTS */}
        {tab === "settings" && (
          <div className="space-y-6">
          <div className="hud-frame rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 border-cyan-400/35">
            <div className="space-y-0.5">
              <div className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--cyan)] flex items-center gap-1.5">
                <Globe className="h-4 w-4" />
                Quản lý Thương hiệu, Tên miền &amp; SEO đã được tách riêng rõ ràng
              </div>
              <p className="text-xs text-[var(--muted)]">
                Đổi Tên shop, Địa chỉ, Hotline, Zalo, Logo, Favicon, Ảnh OG và SEO toàn trang tại tab <strong>Thương hiệu &amp; SEO</strong>; chỉnh kệ trang chủ tại tab <strong>Giao diện &amp; Banner</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTab("branding")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20"
              >
                <Globe className="h-3.5 w-3.5" />
                Mở Thương hiệu &amp; SEO →
              </button>
              <button
                type="button"
                onClick={() => setTab("media")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--amber)] hover:bg-amber-500/20"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Giao diện &amp; Banner →
              </button>
            </div>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-6">
            {/* Cấu hình VietQR Động cho thanh toán */}
            <div className="hud-frame hud-chamfer p-5 space-y-4">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-emerald-400" />
                <h2 className="font-hud text-base font-bold text-emerald-300">
                  1. Cấu hình Tài Khoản Ngân Hàng VietQR Động &amp; Tiền Cọc COD
                </h2>
              </div>
              <p className="text-xs text-[var(--muted)]">
                Khi khách chọn Chuyển khoản ngân hàng ở trang /thanh-toan, hệ thống tự động tạo mã QR VietQR chứa sẵn số tiền và mã đơn hàng.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Mã Ngân Hàng (VietQR Bank ID)
                  </label>
                  <input
                    type="text"
                    value={setting.bankId || ""}
                    onChange={(e) =>
                      setSetting({ ...setting, bankId: e.target.value })
                    }
                    placeholder="MB, VCB, TCB, ACB, TPB..."
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Số tài khoản nhận tiền
                  </label>
                  <input
                    type="text"
                    value={setting.bankAccountNo || ""}
                    onChange={(e) =>
                      setSetting({ ...setting, bankAccountNo: e.target.value })
                    }
                    placeholder="Nhập số tài khoản ngân hàng"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Tên chủ tài khoản (Không dấu)
                  </label>
                  <input
                    type="text"
                    value={setting.bankAccountName || ""}
                    onChange={(e) =>
                      setSetting({ ...setting, bankAccountName: e.target.value })
                    }
                    placeholder="NGUYEN VAN A"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Mức đặt cọc giao hàng COD (VNĐ — 0 để tắt)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50000}
                    value={setting.codDepositAmount ?? 300000}
                    onChange={(e) =>
                      setSetting({
                        ...setting,
                        codDepositAmount: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    placeholder="300000"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Google Sheets */}
            <div className="hud-frame hud-chamfer p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-hud text-base font-bold text-[var(--teal)]">
                  2. Đồng bộ đơn hàng về Google Sheets
                </h2>
                <button
                  type="button"
                  onClick={() => handleTestIntegration("sheets")}
                  className="rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 font-hud text-xs text-[var(--teal)]"
                >
                  Gửi dòng Test vào Sheets
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Google Apps Script Web App URL
                  </label>
                  <input
                    type="url"
                    value={setting.googleSheetsWebhookUrl}
                    onChange={(e) =>
                      setSetting({ ...setting, googleSheetsWebhookUrl: e.target.value })
                    }
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <details className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs">
                <summary className="cursor-pointer font-hud font-bold text-cyan-300">
                  Xem code Google Apps Script (copy dán vào Google Sheets trong 1 phút)
                </summary>
                <pre className="mt-2 overflow-x-auto rounded bg-black/50 p-3 text-[11px] text-slate-200">
                  {APPS_SCRIPT_SAMPLE}
                </pre>
              </details>
            </div>

            {/* Thông báo về điện thoại & CDN */}
            <div className="hud-frame hud-chamfer p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-hud text-base font-bold text-cyan-300">
                  3. Nhận thông báo đơn hàng trên điện thoại &amp; Nguồn lưu ảnh CDN
                </h2>
                <button
                  type="button"
                  onClick={() => handleTestIntegration("notify")}
                  className="rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3 py-1.5 font-hud text-xs text-cyan-300"
                >
                  Gửi tin nhắn Test về điện thoại
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Telegram Bot Token (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={setting.telegramBotToken}
                    onChange={(e) =>
                      setSetting({ ...setting, telegramBotToken: e.target.value })
                    }
                    placeholder="123456:ABC-DEF..."
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    Telegram Chat ID (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={setting.telegramChatId}
                    onChange={(e) =>
                      setSetting({ ...setting, telegramChatId: e.target.value })
                    }
                    placeholder="-100... hoặc ID cá nhân"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    ntfy Topic (cài app ntfy trên iOS/Android, không cần tạo Bot)
                  </label>
                  <input
                    type="text"
                    value={setting.ntfyTopic}
                    onChange={(e) =>
                      setSetting({ ...setting, ntfyTopic: e.target.value })
                    }
                    placeholder="vd: shop-laptop-orders-secret"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    CDN Lưu Ảnh
                  </label>
                  <select
                    value={setting.cdnProvider}
                    onChange={(e) =>
                      setSetting({ ...setting, cdnProvider: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm"
                  >
                    <option value="local">Local Server (/uploads)</option>
                    <option value="r2">Cloudflare R2 (cấu hình key trong .env)</option>
                    <option value="cloudinary">Cloudinary (cấu hình key trong .env)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="hud-btn-gold hud-chamfer-sm inline-flex h-10 items-center justify-center gap-2 px-5 font-hud text-xs font-bold uppercase tracking-wide disabled:opacity-60 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                {savingSettings ? "Đang lưu cấu hình..." : "Lưu Cấu Hình Tích Hợp & Thanh Toán"}
              </button>
            </div>
          </form>
          </div>
        )}

        {/* TAB: OPERATIONS DOCS */}
        {tab === "docs" && (
          <AdminOperationsDocsPanel
            initialOperationsDocsJson={setting.operationsDocsJson}
            notify={notify}
            onSaved={(operationsDocsJson) =>
              setSetting((prev) => ({
                ...prev,
                operationsDocsJson,
              }))
            }
            onNavigateTab={(k) => setTab(k as TabKey)}
          />
        )}
        </main>
      </div>

      {/* LAPTOP CREATE/EDIT MODAL (Wide 2-Column Workspace) */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 lg:p-6 backdrop-blur-sm">
          <div className="flex max-h-[94vh] w-full max-w-[96vw] xl:max-w-[1380px] flex-col hud-frame hud-chamfer overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-2)] px-5 py-3.5 shrink-0">
              <div className="flex items-center gap-3">
                <h2 className="font-hud text-base font-bold text-[var(--amber)]">
                  {editingId ? "Cập Nhật Bài Viết Laptop" : "Đăng Bài Viết Laptop Mới"}
                </h2>
                <span className="hidden sm:inline-block rounded border border-cyan-400/40 bg-cyan-500/10 px-2 py-0.5 font-hud text-[10px] text-cyan-300">
                  Giao diện 2 cột mở rộng
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded p-1 text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveLaptop}
              className="flex flex-1 flex-col min-h-0"
            >
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* LEFT COLUMN (7 cols): Content + AI Autofill FIRST -> Basic Info -> Specs -> Summary & Gifts */}
                  <div className="lg:col-span-7 space-y-5">
                    {/* 1. Nội dung chi tiết & AI Autofill FIRST */}
                    <div className="rounded-xl border border-purple-400/45 bg-gradient-to-br from-purple-500/10 via-[var(--surface-2)]/60 to-cyan-500/5 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-hud text-xs font-bold uppercase tracking-wider text-purple-300">
                            1. Nội dung bài viết chi tiết & Tự điền bằng AI
                          </div>
                          <p className="text-[11px] text-[var(--muted)] mt-0.5">
                            Dán mô tả, cấu hình, giá bán... vào ô dưới đây rồi bấm nút để AI tự điền toàn bộ Tiêu đề, Thông số, Tóm tắt và SEO.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={autoFillingContent}
                          onClick={handleAutoFillFromContent}
                          className="hud-btn-purple hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-2 font-hud text-[11px] font-bold uppercase disabled:opacity-60"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          {autoFillingContent
                            ? "AI đang phân tích..."
                            : "Tạo toàn bộ trường bằng AI"}
                        </button>
                      </div>
                      <RhfTextArea
                        control={laptopHookForm.control}
                        name="content"
                        label="Nội dung bài viết chi tiết"
                        required
                        rows={7}
                        placeholder="Dán thông tin máy, cấu hình (CPU, RAM, SSD, màn hình, giá bán, tình trạng, bảo hành...) vào đây rồi bấm 'Tạo toàn bộ trường bằng AI'"
                      />
                    </div>

                    {/* 2. Basic Info & Price */}
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-4 space-y-4">
                      <div className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--amber)]">
                        2. Thông tin cơ bản & Giá bán
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <RhfInput
                          control={laptopHookForm.control}
                          name="title"
                          label="Tiêu đề bài viết (Tên laptop + Cấu hình nổi bật)"
                          required
                          className="sm:col-span-2 lg:col-span-4"
                        />

                        <RhfSelect
                          control={laptopHookForm.control}
                          name="categoryId"
                          label="Danh mục"
                          required
                          options={categories.map((c) => ({
                            value: c.id,
                            label: c.name,
                          }))}
                        />

                        <RhfInput
                          control={laptopHookForm.control}
                          name="brand"
                          label="Hãng"
                          required
                        />

                        <RhfInput
                          control={laptopHookForm.control}
                          name="modelCode"
                          label="Dòng máy (Model)"
                          placeholder="vd: Latitude 7420"
                        />

                        <RhfSelect
                          control={laptopHookForm.control}
                          name="status"
                          label="Trạng thái"
                          options={[
                            { value: "AVAILABLE", label: "Còn hàng" },
                            { value: "SOLD", label: "Đã bán" },
                            { value: "PREORDER", label: "Đặt trước" },
                            { value: "HIDDEN", label: "Ẩn bài" },
                          ]}
                        />

                        <RhfNumber
                          control={laptopHookForm.control}
                          name="price"
                          label="Giá bán (VNĐ)"
                          required
                          step={100000}
                          currency
                          className="sm:col-span-1 lg:col-span-2"
                        />

                        <RhfNumber
                          control={laptopHookForm.control}
                          name="originalPrice"
                          label="Giá gốc (tùy chọn - chỉ hiện khi nhập)"
                          step={100000}
                          currency
                          className="sm:col-span-1 lg:col-span-2"
                        />

                        <RhfInput
                          control={laptopHookForm.control}
                          name="badgeText"
                          label="Nhãn nổi bật trên thẻ (Badge)"
                          placeholder="vd: BÁN CHẠY, RTX 3060, RAM 16GB"
                          className="sm:col-span-2 lg:col-span-4"
                        />
                      </div>
                    </div>

                    {/* 3. Technical Specs (3-column compact grid) */}
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-4 space-y-3">
                      <div className="font-hud text-xs font-bold uppercase tracking-wider text-cyan-300">
                        3. Thông số kỹ thuật chi tiết
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <RhfInput
                          control={laptopHookForm.control}
                          name="cpu"
                          label="CPU"
                          required
                        />
                        <RhfInput
                          control={laptopHookForm.control}
                          name="ram"
                          label="RAM"
                          required
                        />
                        <RhfInput
                          control={laptopHookForm.control}
                          name="ssd"
                          label="SSD"
                          required
                        />
                        <RhfInput
                          control={laptopHookForm.control}
                          name="gpu"
                          label="Card đồ họa (GPU)"
                        />
                        <RhfInput
                          control={laptopHookForm.control}
                          name="screen"
                          label="Màn hình"
                          required
                        />
                        <RhfInput
                          control={laptopHookForm.control}
                          name="battery"
                          label="Pin"
                          placeholder="vd: 63Wh (5-7 giờ)"
                        />
                        <RhfInput
                          control={laptopHookForm.control}
                          name="weight"
                          label="Trọng lượng"
                          placeholder="vd: 1.22 kg"
                        />
                        <RhfInput
                          control={laptopHookForm.control}
                          name="os"
                          label="Hệ điều hành"
                        />
                        <RhfInput
                          control={laptopHookForm.control}
                          name="condition"
                          label="Tình trạng máy"
                          placeholder="vd: Like New 99%"
                        />
                        <RhfInput
                          control={laptopHookForm.control}
                          name="ports"
                          label="Cổng kết nối"
                          placeholder="vd: 2x Thunderbolt 4, USB-A, HDMI, Jack 3.5mm"
                          className="sm:col-span-2 lg:col-span-2"
                        />
                        <RhfInput
                          control={laptopHookForm.control}
                          name="warranty"
                          label="Chế độ bảo hành"
                          placeholder="vd: 12 tháng phần cứng"
                        />
                      </div>
                    </div>

                    {/* 4. Summary & Gifts */}
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-4 space-y-3">
                      <div className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--amber)]">
                        4. Tóm tắt ngắn & Quà tặng kèm theo
                      </div>
                      <RhfTextArea
                        control={laptopHookForm.control}
                        name="shortSummary"
                        label="Tóm tắt ngắn (SEO & mô tả nhanh)"
                        required
                        rows={2}
                      />
                      <RhfInput
                        control={laptopHookForm.control}
                        name="gifts"
                        label="Quà tặng & Ưu đãi kèm theo máy"
                        placeholder="vd: Balo chống sốc, Chuột không dây, Cài phần mềm trọn đời"
                      />
                    </div>

                    {/* 5. Upgrade Options Manager */}
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-hud text-xs font-bold uppercase tracking-wider text-cyan-300">
                          5. Tùy chọn nâng cấp phần cứng ({upgradeFieldArray.fields.length})
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              upgradeFieldArray.append({
                                id: `upg-${Date.now()}-ram8`,
                                label: "Nâng cấp thêm RAM +8GB",
                                price: "",
                              })
                            }
                            className="rounded border border-cyan-400/40 bg-cyan-500/10 px-2 py-1 font-hud text-[10px] font-bold text-cyan-300 hover:bg-cyan-500/20"
                          >
                            +RAM 8GB
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              upgradeFieldArray.append({
                                id: `upg-${Date.now()}-ssd512`,
                                label: "Nâng cấp SSD 512GB NVMe",
                                price: "",
                              })
                            }
                            className="rounded border border-cyan-400/40 bg-cyan-500/10 px-2 py-1 font-hud text-[10px] font-bold text-cyan-300 hover:bg-cyan-500/20"
                          >
                            +SSD 512GB
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              upgradeFieldArray.append({
                                id: `upg-${Date.now()}`,
                                label: "",
                                price: "",
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 font-hud text-[10px] font-bold text-[var(--amber)] hover:bg-amber-500/25"
                          >
                            <Plus className="h-3 w-3" /> Thêm gói
                          </button>
                        </div>
                      </div>

                      {upgradeFieldArray.fields.length === 0 ? (
                        <p className="text-xs text-[var(--muted)]">
                          Chưa có gói nâng cấp nào. Bấm &ldquo;+ Thêm gói&rdquo; để cho khách chọn nâng RAM/SSD khi đặt mua.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {upgradeFieldArray.fields.map((field, idx) => (
                            <div
                              key={field.id}
                              className="grid grid-cols-12 gap-2 items-center"
                            >
                              <div className="col-span-7">
                                <input
                                  type="text"
                                  {...laptopHookForm.register(`upgradeOptions.${idx}.label`)}
                                  placeholder="vd: Nâng RAM từ 8GB lên 16GB"
                                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs text-[var(--text)]"
                                />
                              </div>
                              <div className="col-span-4">
                                <RhfNumber
                                  control={laptopHookForm.control}
                                  name={`upgradeOptions.${idx}.price`}
                                  step={50000}
                                  currency
                                  placeholder="Giá cộng thêm (VNĐ)"
                                />
                              </div>
                              <div className="col-span-1 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => upgradeFieldArray.remove(idx)}
                                  aria-label="Xóa gói nâng cấp"
                                  className="rounded border border-red-500/40 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 6. Rich Text Description for Product Detail Page */}
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 p-4 space-y-2.5">
                      <div className="font-hud text-xs font-bold uppercase tracking-wider text-emerald-300">
                        6. Mô tả chi tiết hiển thị trên Web (Rich Text Editor)
                      </div>
                      <p className="text-[11px] text-[var(--muted)] leading-relaxed">
                        Dán nhanh bài viết chi tiết (hỗ trợ hình ảnh Base64, in đậm, danh sách) để hiển thị tại mục{" "}
                        <strong>ĐÁNH GIÁ &amp; MÔ TẢ CHI TIẾT</strong>. Nếu để trống, trang chi tiết sẽ tự hiển thị phần{" "}
                        <em>Nội dung chi tiết đọc AI</em> ở mục 1.
                      </p>
                      <BlogRichEditor
                        value={laptopHookForm.watch("richDescription") || ""}
                        onChange={(html) => laptopHookForm.setValue("richDescription", html)}
                        placeholder="Dán (Ctrl+V) hoặc soạn bài mô tả chi tiết sản phẩm kèm hình ảnh..."
                      />
                    </div>
                  </div>

                  {/* RIGHT COLUMN (5 cols): Media + FAQ + SEO + Featured */}
                  <div className="lg:col-span-5 space-y-5">
                    {/* Cover Image + Gallery */}
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-hud text-xs font-bold uppercase text-cyan-300">
                          Ảnh bìa & Album chi tiết
                        </span>
                        <div className="flex items-center gap-1.5">
                          {COLOR_PRESETS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() =>
                                laptopHookForm.setValue("placeholderColor", c)
                              }
                              style={{ backgroundColor: c }}
                              className={`h-5 w-5 rounded-full border-2 ${
                                watchedColor === c
                                  ? "border-[var(--amber)]"
                                  : "border-white/20"
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div
                          onClick={() =>
                            watchedCover &&
                            setPreviewImage({
                              url: watchedCover,
                              title: watchedTitle || "Ảnh bìa sản phẩm",
                            })
                          }
                          title={watchedCover ? "Bấm để xem ảnh lớn" : undefined}
                          className={`w-44 aspect-video overflow-hidden rounded-lg border border-[var(--border)] shrink-0 ${
                            watchedCover
                              ? "cursor-zoom-in hover:border-cyan-400 transition-colors"
                              : ""
                          }`}
                        >
                          <SmartMedia
                            src={watchedCover || null}
                            alt="Preview"
                            placeholderColor={watchedColor}
                            compact
                            className="h-full w-full"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="hud-btn-purple hud-chamfer-sm cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 font-hud text-xs">
                            <Upload className="h-3.5 w-3.5" />{" "}
                            {uploadingImage ? "Đang tải..." : "Upload Ảnh Bìa"}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                const asset = await uploadFile(f);
                                if (asset) {
                                  laptopHookForm.setValue("coverImageUrl", asset.url);
                                }
                              }}
                            />
                          </label>
                          {watchedCover && (
                            <button
                              type="button"
                              onClick={() => laptopHookForm.setValue("coverImageUrl", "")}
                              className="rounded border border-[var(--red)]/50 px-3 py-2 font-hud text-xs text-[var(--red)]"
                            >
                              Xóa ảnh bìa
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Gallery Images */}
                      <div className="border-t border-[var(--border)] pt-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-hud text-xs text-[var(--muted)]">
                            Album ảnh chi tiết ({watchedGallery.length} ảnh)
                          </span>
                          <label className="cursor-pointer rounded border border-cyan-400/50 bg-cyan-500/10 px-2.5 py-1 font-hud text-[11px] text-cyan-300 hover:bg-cyan-500/20">
                            + Thêm ảnh album
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={async (e) => {
                                const files = Array.from(e.target.files || []);
                                for (const f of files) {
                                  const asset = await uploadFile(f);
                                  if (asset) {
                                    const current =
                                      laptopHookForm.getValues("galleryImages") || [];
                                    laptopHookForm.setValue("galleryImages", [
                                      ...current,
                                      asset.url,
                                    ]);
                                  }
                                }
                              }}
                            />
                          </label>
                        </div>
                        {watchedGallery.length > 0 && (
                          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                            {watchedGallery.map((url, idx) => (
                              <div
                                key={idx}
                                className="relative aspect-video overflow-hidden rounded border border-[var(--border)]"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={url}
                                  alt=""
                                  onClick={() =>
                                    setPreviewImage({
                                      url,
                                      title: `${watchedTitle || "Album sản phẩm"} (#${idx + 1})`,
                                    })
                                  }
                                  title="Bấm để xem ảnh lớn"
                                  className="h-full w-full object-cover cursor-zoom-in"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const current =
                                      laptopHookForm.getValues("galleryImages") || [];
                                    laptopHookForm.setValue(
                                      "galleryImages",
                                      current.filter((_, i) => i !== idx)
                                    );
                                  }}
                                  className="absolute right-0.5 top-0.5 rounded bg-black/80 px-1 text-[10px] text-[var(--red)]"
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* FAQ Editor (useFieldArray) */}
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-hud text-xs font-bold uppercase text-cyan-300">
                          Hỏi đáp (FAQ) ({faqFieldArray.fields.length})
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setFaqPresetModalOpen(true)}
                            className="inline-flex items-center gap-1 rounded border border-purple-400/50 bg-purple-500/15 px-2.5 py-1 font-hud text-[11px] text-purple-300 hover:bg-purple-500/25"
                          >
                            <FolderCog className="h-3 w-3" /> Quản lý bộ câu hỏi
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              faqFieldArray.replace(defaultLaptopFaqs);
                              toast.success("Đã nạp bộ 4 câu hỏi FAQ mặc định theo thương hiệu!");
                            }}
                            className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-amber-500/10 px-2.5 py-1 font-hud text-[11px] text-[var(--amber)] hover:bg-amber-500/20"
                          >
                            Nạp bộ FAQ mẫu
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              faqFieldArray.append({ question: "", answer: "" })
                            }
                            className="inline-flex items-center gap-1 rounded border border-cyan-400/50 bg-cyan-500/10 px-2.5 py-1 font-hud text-[11px] text-cyan-300"
                          >
                            <Plus className="h-3 w-3" /> Thêm câu hỏi
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                        {faqFieldArray.fields.map((fieldItem, idx) => (
                          <div
                            key={fieldItem.id}
                            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <RhfInput
                                control={laptopHookForm.control}
                                name={`faqs.${idx}.question`}
                                placeholder={`Câu hỏi #${idx + 1}`}
                                className="flex-1"
                              />
                              <button
                                type="button"
                                onClick={() => faqFieldArray.remove(idx)}
                                className="rounded p-1 text-[var(--red)] hover:bg-[var(--red)]/10"
                                title="Xóa câu hỏi"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <RhfTextArea
                              control={laptopHookForm.control}
                              name={`faqs.${idx}.answer`}
                              placeholder="Câu trả lời..."
                              rows={2}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* SEO Metadata & Featured */}
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-hud text-xs font-bold uppercase text-[var(--amber)]">
                          SEO & Hiển thị nổi bật
                        </div>
                        <span className="font-hud text-[10px] text-cyan-400">
                          Tự động điền từ nút AI ở mục 1
                        </span>
                      </div>
                      <div className="space-y-3">
                        <RhfInput
                          control={laptopHookForm.control}
                          name="slug"
                          label="Đường dẫn URL (Slug - để trống sẽ tự tạo)"
                          placeholder="vd: dell-latitude-7420-i7"
                        />
                        <div>
                          <RhfInput
                            control={laptopHookForm.control}
                            name="metaTitle"
                            label="SEO Title (Meta Title)"
                            placeholder="Tiêu đề hiển thị trên Google"
                          />
                          <div className="mt-1 flex justify-end font-hud text-[10px]">
                            <span
                              className={
                                watchedMetaTitle.length > 65
                                  ? "text-[var(--amber)]"
                                  : watchedMetaTitle.length >= 40
                                  ? "text-[var(--teal)]"
                                  : "text-[var(--muted)]"
                              }
                            >
                              {watchedMetaTitle.length} / 60 ký tự khuyến nghị
                            </span>
                          </div>
                        </div>
                        <div>
                          <RhfTextArea
                            control={laptopHookForm.control}
                            name="metaDescription"
                            label="SEO Description (Meta Description)"
                            placeholder="Mô tả ngắn hiển thị dưới kết quả tìm kiếm Google..."
                            rows={2}
                          />
                          <div className="mt-1 flex justify-end font-hud text-[10px]">
                            <span
                              className={
                                watchedMetaDescription.length > 160
                                  ? "text-[var(--amber)]"
                                  : watchedMetaDescription.length >= 110
                                  ? "text-[var(--teal)]"
                                  : "text-[var(--muted)]"
                              }
                            >
                              {watchedMetaDescription.length} / 155 ký tự khuyến nghị
                            </span>
                          </div>
                        </div>

                        {/* Live Google Search Snippet Preview */}
                        {(watchedMetaTitle || watchedTitle || watchedMetaDescription) && (
                          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 space-y-1">
                            <div className="font-hud text-[10px] uppercase tracking-wider text-[var(--muted)]">
                              Xem trước trên Google
                            </div>
                            <div className="text-[11px] text-[var(--teal)] truncate">
                              {(setting.siteUrl?.trim() || "https://tenmien-cua-ban.vn")
                                .replace(/^https?:\/\//i, "")
                                .replace(/\/+$/, "")}
                              /laptop/{watchedSlug || "tu-dong-tao-slug"}
                            </div>
                            <div className="text-sm font-semibold text-cyan-300 line-clamp-1">
                              {watchedMetaTitle || `${watchedTitle} | ${setting.storeName}`}
                            </div>
                            <div className="text-xs text-[var(--muted)] line-clamp-2">
                              {watchedMetaDescription ||
                                "Sẽ được AI tự động tạo khi bấm 'Tạo toàn bộ trường bằng AI' ở mục 1."}
                            </div>
                          </div>
                        )}

                        <Controller
                          control={laptopHookForm.control}
                          name="featured"
                          render={({ field }) => (
                            <Checkbox
                              checked={field.value}
                              onChange={(e) => field.onChange(e.target.checked)}
                            >
                              <span className="font-hud text-xs text-[var(--text)]">
                                Ghim máy này lên Carousel nổi bật trang chủ
                              </span>
                            </Checkbox>
                          )}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Footer Action Bar */}
              <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface-2)] px-5 py-3.5 shrink-0">
                <span className="hidden sm:inline text-xs text-[var(--muted)]">
                  Các trường đánh dấu <strong className="text-[var(--amber)]">*</strong> là bắt buộc
                </span>
                <div className="flex items-center gap-3 ml-auto">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="rounded-lg border border-[var(--border)] px-4 py-2 font-hud text-xs text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={laptopHookForm.formState.isSubmitting}
                    className="hud-btn-gold hud-chamfer-sm px-6 py-2.5 font-hud text-xs uppercase"
                  >
                    {laptopHookForm.formState.isSubmitting
                      ? "Đang lưu..."
                      : "Lưu Bài Viết"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY CREATE/EDIT MODAL */}
      {catEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg hud-frame hud-chamfer overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-2)] px-5 py-3.5">
              <h2 className="font-hud text-base font-bold text-[var(--amber)]">
                {editingCatId ? "Cập Nhật Danh Mục" : "Thêm Danh Mục Mới"}
              </h2>
              <button
                type="button"
                onClick={() => setCatEditorOpen(false)}
                className="rounded p-1 text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="p-5 space-y-4">
              <RhfInput
                control={categoryHookForm.control}
                name="name"
                label="Tên danh mục"
                required
                placeholder="vd: Laptop Workstation & Kỹ Thuật"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <RhfInput
                  control={categoryHookForm.control}
                  name="badgeLabel"
                  label="Nhãn Badge"
                  required
                  placeholder="vd: WORKSTATION"
                />
                <RhfNumber
                  control={categoryHookForm.control}
                  name="sortOrder"
                  label="Thứ tự hiển thị"
                />
              </div>

              <RhfInput
                control={categoryHookForm.control}
                name="slug"
                label="Slug URL (để trống sẽ tự tạo)"
                placeholder="vd: laptop-workstation"
              />

              <RhfTextArea
                control={categoryHookForm.control}
                name="description"
                label="Mô tả ngắn"
                placeholder="Mô tả ngắn gọn về nhóm laptop này..."
                rows={2}
              />

              <div className="flex items-center justify-end gap-3 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => setCatEditorOpen(false)}
                  className="rounded-lg border border-[var(--border)] px-4 py-2 font-hud text-xs text-[var(--muted)]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={categoryHookForm.formState.isSubmitting}
                  className="hud-btn-gold hud-chamfer-sm px-5 py-2.5 font-hud text-xs uppercase"
                >
                  {categoryHookForm.formState.isSubmitting
                    ? "Đang lưu..."
                    : "Lưu Danh Mục"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SIDEBAR & MENU MANAGER MODAL */}
      {sidebarSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
          onClick={() => setSidebarSettingsOpen(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col hud-frame hud-chamfer overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-2)] px-5 py-3.5 shrink-0">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[var(--amber)]" />
                <h2 className="font-hud text-base font-bold text-[var(--amber)]">
                  Cài đặt & Quản lý Menu Sidebar
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSidebarSettingsOpen(false)}
                className="rounded p-1 text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Layout Settings */}
              <div className="space-y-4">
                <div className="font-hud text-xs font-bold uppercase tracking-wider text-cyan-300">
                  1. Tùy chỉnh giao diện Sidebar
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                      Chế độ hiển thị
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSidebarPrefs((p) => ({ ...p, collapsed: false }))
                        }
                        className={`rounded-lg border px-2 py-2 font-hud text-xs font-semibold ${
                          !sidebarPrefs.collapsed
                            ? "border-[var(--amber)] bg-[var(--amber)]/15 text-[var(--amber)]"
                            : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                        }`}
                      >
                        Mở rộng
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSidebarPrefs((p) => ({ ...p, collapsed: true }))
                        }
                        className={`rounded-lg border px-2 py-2 font-hud text-xs font-semibold ${
                          sidebarPrefs.collapsed
                            ? "border-[var(--amber)] bg-[var(--amber)]/15 text-[var(--amber)]"
                            : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                        }`}
                      >
                        Thu gọn
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                      Vị trí Sidebar
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSidebarPrefs((p) => ({ ...p, position: "left" }))
                        }
                        className={`rounded-lg border px-2 py-2 font-hud text-xs font-semibold ${
                          sidebarPrefs.position === "left"
                            ? "border-cyan-400 bg-cyan-500/15 text-cyan-300"
                            : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                        }`}
                      >
                        Bên trái
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSidebarPrefs((p) => ({ ...p, position: "right" }))
                        }
                        className={`rounded-lg border px-2 py-2 font-hud text-xs font-semibold ${
                          sidebarPrefs.position === "right"
                            ? "border-cyan-400 bg-cyan-500/15 text-cyan-300"
                            : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                        }`}
                      >
                        Bên phải
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-hud text-xs text-[var(--muted)]">
                      Độ rộng Sidebar
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { val: "220px" as const, label: "Gọn" },
                        { val: "256px" as const, label: "Chuẩn" },
                        { val: "296px" as const, label: "Rộng" },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() =>
                            setSidebarPrefs((p) => ({ ...p, width: opt.val }))
                          }
                          className={`rounded-lg border px-2 py-2 font-hud text-xs font-semibold ${
                            sidebarPrefs.width === opt.val
                              ? "border-[var(--amber)] bg-[var(--amber)]/15 text-[var(--amber)]"
                              : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3.5 py-2.5 cursor-pointer">
                  <div>
                    <div className="font-hud text-xs font-bold text-[var(--text)]">
                      Hiển thị badge số lượng trên menu
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      Hiện tổng số laptop, danh mục, ảnh và đơn hàng cạnh tên mục
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={sidebarPrefs.showBadges}
                    onChange={(e) =>
                      setSidebarPrefs((p) => ({
                        ...p,
                        showBadges: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[var(--amber)]"
                  />
                </label>
              </div>

              {/* Menu Manager */}
              <div className="space-y-3 border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between">
                  <div className="font-hud text-xs font-bold uppercase tracking-wider text-cyan-300">
                    2. Quản lý Menu Sidebar (Sắp xếp & Đổi tên / Ẩn hiện)
                  </div>
                </div>

                <div className="space-y-2">
                  {orderedMenuItems.map((item, idx) => {
                    const Icon = item.icon;
                    const isOverview = item.key === "overview";
                    return (
                      <div
                        key={item.key}
                        className={`flex flex-wrap sm:flex-nowrap items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
                          item.visible
                            ? "border-[var(--border)] bg-[var(--surface-2)]/70"
                            : "border-[var(--border)]/50 bg-[var(--surface-2)]/25 opacity-60"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0 text-cyan-300" />
                        <input
                          type="text"
                          value={item.customLabel}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSidebarPrefs((prev) => ({
                              ...prev,
                              menuConfig: prev.menuConfig.map((m) =>
                                m.key === item.key ? { ...m, customLabel: val } : m
                              ),
                            }));
                          }}
                          placeholder={item.defaultLabel}
                          aria-label={`Tên hiển thị cho ${item.defaultLabel}`}
                          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text)] outline-none focus:border-cyan-400"
                        />

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveMenuItem(idx, -1)}
                            title="Di chuyển lên"
                            aria-label="Di chuyển lên"
                            className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-cyan-400 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === orderedMenuItems.length - 1}
                            onClick={() => moveMenuItem(idx, 1)}
                            title="Di chuyển xuống"
                            aria-label="Di chuyển xuống"
                            className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-cyan-400 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isOverview}
                            onClick={() => {
                              if (isOverview) return;
                              setSidebarPrefs((prev) => {
                                const nextMenu = prev.menuConfig.map((m) =>
                                  m.key === item.key
                                    ? { ...m, visible: !m.visible }
                                    : m
                                );
                                return { ...prev, menuConfig: nextMenu };
                              });
                              if (tab === item.key && item.visible) {
                                setTab("overview");
                              }
                            }}
                            title={
                              isOverview
                                ? "Mục Tổng quan luôn hiển thị"
                                : item.visible
                                ? "Ẩn mục này"
                                : "Hiện mục này"
                            }
                            className={`flex h-7 items-center gap-1 rounded border px-2 font-hud text-[11px] ${
                              item.visible
                                ? "border-[var(--teal)]/50 bg-[var(--teal)]/15 text-[var(--teal)]"
                                : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                            } disabled:opacity-40`}
                          >
                            {item.visible ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                            <span>{item.visible ? "Hiện" : "Ẩn"}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface-2)] px-5 py-3.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSidebarPrefs(DEFAULT_SIDEBAR_PREFS);
                  notify("ok", "Đã khôi phục cài đặt & menu sidebar mặc định.");
                }}
                className="rounded-lg border border-[var(--border)] px-3.5 py-2 font-hud text-xs text-[var(--muted)] hover:text-[var(--text)]"
              >
                Khôi phục mặc định
              </button>
              <button
                type="button"
                onClick={() => setSidebarSettingsOpen(false)}
                className="hud-btn-gold hud-chamfer-sm px-5 py-2 font-hud text-xs uppercase"
              >
                Xong
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title={deleteTarget?.title || "Xác nhận xóa"}
        description={deleteTarget?.description || ""}
        loading={deletingItem}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={executeDeleteTarget}
      />

      <DeleteConfirmModal
        open={Boolean(orphanScanResult)}
        title={`Dọn ${orphanScanResult?.orphanCount || 0} ảnh rác không sử dụng?`}
        description={`Phát hiện ${orphanScanResult?.orphanCount || 0} ảnh trên CDN (${((orphanScanResult?.orphanBytes || 0) / (1024 * 1024)).toFixed(2)} MB) hiện không còn gắn vào bất kỳ laptop, bài blog, banner, đánh giá hay avatar nào. Xóa sạch để giải phóng dung lượng?`}
        loading={cleaningOrphans}
        onCancel={() => setOrphanScanResult(null)}
        onConfirm={handleCleanOrphanMedia}
      />

      <FaqPresetModal
        open={faqPresetModalOpen}
        onClose={() => setFaqPresetModalOpen(false)}
        onApplyPreset={(faqs) => {
          faqFieldArray.replace(faqs);
          toast.success(`Đã áp dụng bộ ${faqs.length} câu hỏi FAQ!`);
        }}
      />

      {/* ADMIN LARGE IMAGE PREVIEW MODAL */}
      {previewImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewImage.title}
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] max-w-[94vw] flex-col items-center gap-3"
          >
            <div className="flex w-full max-w-4xl items-center justify-between gap-3 rounded-xl border border-cyan-400/35 bg-[#070d1c]/95 px-4 py-2.5 text-slate-100 shadow-2xl">
              <div className="min-w-0 truncate font-hud text-xs sm:text-sm font-bold text-cyan-300">
                {previewImage.title}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewImage.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 font-hud text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/25"
                >
                  <ExternalLink className="h-3 w-3" /> Mở tab mới
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  aria-label="Đóng xem ảnh lớn"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-slate-200 hover:border-red-400/50 hover:bg-red-500/20 hover:text-red-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewImage.url}
              alt={previewImage.title}
              className="max-h-[80vh] max-w-[92vw] rounded-xl border border-white/15 bg-[#050811]/90 object-contain shadow-[0_24px_64px_rgba(0,0,0,0.75)]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
