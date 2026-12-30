"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  History,
  Laptop,
  LayoutGrid,
  Menu as MenuIcon,
  Newspaper,
  Package,
  Phone,
  Plus,
  Repeat,
  RotateCcw,
  Save,
  Scale,
  Shield,
  Sparkles,
  Trash2,
  Wand2,
  Wrench,
  X,
} from "lucide-react";
import {
  DEFAULT_HEADER_MENU,
  MAX_HEADER_MENU_BACKUPS,
  groupHeaderServiceItems,
  parseHeaderMenuBackupsJson,
  parseHeaderMenuJson,
  type HeaderIconKey,
  type HeaderMenuBackup,
  type HeaderMenuConfig,
  type HeaderNavItem,
} from "@/lib/site-tools-config";

interface AdminHeaderMenuPanelProps {
  initialHeaderMenuJson?: string | null;
  initialHeaderMenuBackupsJson?: string | null;
  notify: (type: "ok" | "err", msg: string) => void;
  onSaved?: (updated: {
    headerMenuJson: string;
    headerMenuBackupsJson?: string;
  }) => void;
}

type EditorSubTab = "structure" | "megamenu" | "utilities";
type NavSectionKey = "primary" | "services" | "utilities";

const HEADER_ICON_OPTIONS: Array<{
  key: HeaderIconKey;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "laptop", label: "Laptop / Kho máy", Icon: Laptop },
  { key: "scale", label: "Cân so sánh", Icon: Scale },
  { key: "wand", label: "Đũa tư vấn", Icon: Wand2 },
  { key: "repeat", label: "Thu cũ đổi mới", Icon: Repeat },
  { key: "calendar", label: "Lịch hẹn", Icon: Calendar },
  { key: "wrench", label: "Cờ lê / Kỹ thuật", Icon: Wrench },
  { key: "newspaper", label: "Tin tức / Blog", Icon: Newspaper },
  { key: "package", label: "Đơn hàng", Icon: Package },
  { key: "shield", label: "Bảo hành / Test", Icon: Shield },
  { key: "credit-card", label: "Trả góp / Thẻ", Icon: CreditCard },
  { key: "sparkles", label: "Nổi bật / Ưu đãi", Icon: Sparkles },
  { key: "phone", label: "Liên hệ / Hotline", Icon: Phone },
];

const QUICK_ROUTE_SUGGESTIONS = [
  { label: "Kho máy", href: "/laptop" },
  { label: "So sánh cấu hình", href: "/so-sanh" },
  { label: "Tư vấn Game/App", href: "/tu-van-cau-hinh" },
  { label: "Thu cũ đổi mới", href: "/thu-cu-doi-moi" },
  { label: "Đặt lịch test máy", href: "/dat-lich" },
  { label: "Test Laptop Online", href: "/test" },
  { label: "Blog & Tin tức", href: "/tin-tuc" },
  { label: "Tra cứu đơn hàng", href: "/tra-cuu-don-hang" },
  { label: "Tra cứu bảo hành", href: "/tra-cuu-bao-hanh" },
  { label: "Bảng giá nâng cấp", href: "/bang-gia-nang-cap" },
  { label: "Ước tính trả góp", href: "/tra-gop" },
  { label: "Quy trình test 15 bước", href: "/quy-trinh-test" },
  { label: "Chính sách bảo hành", href: "/chinh-sach-bao-hanh" },
];

const BUILTIN_DEFAULT_BACKUP_ID = "__system_default__";

function getIconComponent(key: HeaderIconKey) {
  return HEADER_ICON_OPTIONS.find((opt) => opt.key === key)?.Icon || Laptop;
}

function formatBackupTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function itemSelectionKey(
  section: NavSectionKey,
  item: HeaderNavItem,
  idx: number
): string {
  return `${section}::${item.id || item.href || idx}`;
}

function getDiffStatus(
  item: HeaderNavItem,
  currentList: HeaderNavItem[]
): "missing" | "changed" | "same" {
  const match =
    currentList.find((c) => c.id && c.id === item.id) ||
    currentList.find((c) => c.href.trim() === item.href.trim());
  if (!match) return "missing";
  const same =
    match.label.trim() === item.label.trim() &&
    match.href.trim() === item.href.trim() &&
    match.iconKey === item.iconKey &&
    Boolean(match.enabled) === Boolean(item.enabled) &&
    (match.group || "").trim() === (item.group || "").trim() &&
    (match.description || "").trim() === (item.description || "").trim();
  return same ? "same" : "changed";
}

function mergeSelectedItems(
  currentList: HeaderNavItem[],
  selectedItems: HeaderNavItem[]
): HeaderNavItem[] {
  const next = [...currentList];
  for (const incoming of selectedItems) {
    const byId = incoming.id ? next.findIndex((c) => c.id === incoming.id) : -1;
    const byHref =
      byId === -1
        ? next.findIndex((c) => c.href.trim() === incoming.href.trim())
        : byId;
    if (byHref !== -1) {
      next[byHref] = { ...incoming };
    } else {
      next.push({ ...incoming });
    }
  }
  return next;
}

export function AdminHeaderMenuPanel({
  initialHeaderMenuJson,
  initialHeaderMenuBackupsJson,
  notify,
  onSaved,
}: AdminHeaderMenuPanelProps) {
  const [subTab, setSubTab] = useState<EditorSubTab>("structure");
  const [clusterFilter, setClusterFilter] = useState<string>("ALL");
  const [config, setConfig] = useState<HeaderMenuConfig>(() =>
    parseHeaderMenuJson(initialHeaderMenuJson)
  );
  const [lastSavedConfig, setLastSavedConfig] = useState<HeaderMenuConfig>(() =>
    parseHeaderMenuJson(initialHeaderMenuJson)
  );
  const [backups, setBackups] = useState<HeaderMenuBackup[]>(() =>
    parseHeaderMenuBackupsJson(initialHeaderMenuBackupsJson)
  );
  const [saving, setSaving] = useState(false);

  // Backup / Restore Modal State
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"restore" | "create">("restore");
  const [selectedBackupId, setSelectedBackupId] = useState<string>(
    () =>
      parseHeaderMenuBackupsJson(initialHeaderMenuBackupsJson)[0]?.id ||
      BUILTIN_DEFAULT_BACKUP_ID
  );
  const [restoreSelectedKeys, setRestoreSelectedKeys] = useState<Set<string>>(
    () => new Set()
  );
  const [restoreHeaderMeta, setRestoreHeaderMeta] = useState(true);

  const [newBackupName, setNewBackupName] = useState("");
  const [createSelectedKeys, setCreateSelectedKeys] = useState<Set<string>>(
    () => new Set()
  );
  const [savingBackup, setSavingBackup] = useState(false);

  const systemDefaultBackup: HeaderMenuBackup = useMemo(
    () => ({
      id: BUILTIN_DEFAULT_BACKUP_ID,
      name: "Cấu hình 3 tầng mặc định (5 mục + Mega-Menu 3×3)",
      createdAt: "",
      source: "auto",
      config: DEFAULT_HEADER_MENU,
    }),
    []
  );

  const allSelectableBackups = useMemo(
    () => [...backups, systemDefaultBackup],
    [backups, systemDefaultBackup]
  );

  const activeBackup = useMemo(
    () =>
      allSelectableBackups.find((b) => b.id === selectedBackupId) ||
      allSelectableBackups[0],
    [allSelectableBackups, selectedBackupId]
  );

  const selectAllForConfig = (cfg: HeaderMenuConfig): Set<string> => {
    const keys = new Set<string>();
    cfg.primary.forEach((item, idx) =>
      keys.add(itemSelectionKey("primary", item, idx))
    );
    cfg.services.forEach((item, idx) =>
      keys.add(itemSelectionKey("services", item, idx))
    );
    (cfg.utilities || []).forEach((item, idx) =>
      keys.add(itemSelectionKey("utilities", item, idx))
    );
    return keys;
  };

  useEffect(() => {
    if (!backupModalOpen) return;
    if (modalTab === "restore" && activeBackup) {
      setRestoreSelectedKeys(selectAllForConfig(activeBackup.config));
      setRestoreHeaderMeta(true);
    }
  }, [backupModalOpen, modalTab, activeBackup]);

  const openBackupModal = (initialMode: "restore" | "create" = "restore") => {
    setModalTab(initialMode);
    const defaultId = backups[0]?.id || BUILTIN_DEFAULT_BACKUP_ID;
    setSelectedBackupId(defaultId);
    const targetCfg =
      backups.find((b) => b.id === defaultId)?.config || DEFAULT_HEADER_MENU;
    setRestoreSelectedKeys(selectAllForConfig(targetCfg));
    setRestoreHeaderMeta(true);
    setCreateSelectedKeys(selectAllForConfig(config));
    setNewBackupName("");
    setBackupModalOpen(true);
  };

  const toggleKeyInSet = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    key: string
  ) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectOnlyDiffsInRestore = () => {
    if (!activeBackup) return;
    const keys = new Set<string>();
    activeBackup.config.primary.forEach((item, idx) => {
      if (getDiffStatus(item, config.primary) !== "same") {
        keys.add(itemSelectionKey("primary", item, idx));
      }
    });
    activeBackup.config.services.forEach((item, idx) => {
      if (getDiffStatus(item, config.services) !== "same") {
        keys.add(itemSelectionKey("services", item, idx));
      }
    });
    (activeBackup.config.utilities || []).forEach((item, idx) => {
      if (getDiffStatus(item, config.utilities || []) !== "same") {
        keys.add(itemSelectionKey("utilities", item, idx));
      }
    });
    setRestoreSelectedKeys(keys);
  };

  const persistBackupsOnly = async (
    nextBackups: HeaderMenuBackup[],
    successMsg: string
  ): Promise<boolean> => {
    const headerMenuBackupsJson = JSON.stringify(
      nextBackups.slice(0, MAX_HEADER_MENU_BACKUPS)
    );
    setSavingBackup(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headerMenuBackupsJson }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Không thể lưu danh sách bản sao lưu.");
        return false;
      }
      setBackups(nextBackups.slice(0, MAX_HEADER_MENU_BACKUPS));
      onSaved?.({
        headerMenuJson: JSON.stringify(lastSavedConfig),
        headerMenuBackupsJson,
      });
      notify("ok", successMsg);
      return true;
    } catch {
      notify("err", "Lỗi kết nối máy chủ khi lưu bản sao lưu.");
      return false;
    } finally {
      setSavingBackup(false);
    }
  };

  const handleCreateSelectiveBackup = async () => {
    const pickedPrimary = config.primary.filter((item, idx) =>
      createSelectedKeys.has(itemSelectionKey("primary", item, idx))
    );
    const pickedServices = config.services.filter((item, idx) =>
      createSelectedKeys.has(itemSelectionKey("services", item, idx))
    );
    const pickedUtilities = (config.utilities || []).filter((item, idx) =>
      createSelectedKeys.has(itemSelectionKey("utilities", item, idx))
    );

    if (
      pickedPrimary.length === 0 &&
      pickedServices.length === 0 &&
      pickedUtilities.length === 0
    ) {
      notify("err", "Vui lòng chọn ít nhất 1 mục menu để sao lưu.");
      return;
    }

    const now = new Date();
    const fallbackName = `Backup Menu (${now.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    })} ${now.toLocaleDateString("vi-VN")})`;

    const snapshot: HeaderMenuBackup = {
      id: `bk-${Date.now()}`,
      name: newBackupName.trim() || fallbackName,
      createdAt: now.toISOString(),
      source: "manual",
      config: {
        showTopInfoBar: config.showTopInfoBar,
        topBarTrustText: config.topBarTrustText,
        showCategoriesDropdown: config.showCategoriesDropdown,
        categoriesDropdownLabel: config.categoriesDropdownLabel,
        primary: pickedPrimary.map((i) => ({ ...i })),
        servicesDropdownLabel: config.servicesDropdownLabel,
        showServicesDropdown: config.showServicesDropdown,
        services: pickedServices.map((i) => ({ ...i })),
        utilities: pickedUtilities.map((i) => ({ ...i })),
      },
    };

    const nextBackups = [snapshot, ...backups].slice(0, MAX_HEADER_MENU_BACKUPS);
    const ok = await persistBackupsOnly(
      nextBackups,
      `Đã tạo bản sao lưu "${snapshot.name}" (${pickedPrimary.length} chính, ${pickedServices.length} Mega-Menu, ${pickedUtilities.length} tiện ích).`
    );
    if (ok) {
      setSelectedBackupId(snapshot.id);
      setModalTab("restore");
      setNewBackupName("");
    }
  };

  const handleDeleteBackup = async (backupId: string) => {
    const target = backups.find((b) => b.id === backupId);
    if (!target) return;
    const nextBackups = backups.filter((b) => b.id !== backupId);
    const ok = await persistBackupsOnly(
      nextBackups,
      `Đã xóa bản sao lưu "${target.name}".`
    );
    if (ok && selectedBackupId === backupId) {
      setSelectedBackupId(nextBackups[0]?.id || BUILTIN_DEFAULT_BACKUP_ID);
    }
  };

  const handleApplyRestore = (mode: "merge" | "replace") => {
    if (!activeBackup) return;
    const bkCfg = activeBackup.config;
    const pickedPrimary = bkCfg.primary.filter((item, idx) =>
      restoreSelectedKeys.has(itemSelectionKey("primary", item, idx))
    );
    const pickedServices = bkCfg.services.filter((item, idx) =>
      restoreSelectedKeys.has(itemSelectionKey("services", item, idx))
    );
    const pickedUtilities = (bkCfg.utilities || []).filter((item, idx) =>
      restoreSelectedKeys.has(itemSelectionKey("utilities", item, idx))
    );

    const totalPicked =
      pickedPrimary.length + pickedServices.length + pickedUtilities.length;

    if (totalPicked === 0 && !restoreHeaderMeta) {
      notify("err", "Vui lòng tick chọn ít nhất 1 mục menu cần khôi phục.");
      return;
    }

    const metaPatch = restoreHeaderMeta
      ? {
          showTopInfoBar: bkCfg.showTopInfoBar ?? true,
          topBarTrustText:
            bkCfg.topBarTrustText ?? DEFAULT_HEADER_MENU.topBarTrustText,
          showCategoriesDropdown: bkCfg.showCategoriesDropdown ?? true,
          categoriesDropdownLabel:
            bkCfg.categoriesDropdownLabel ||
            DEFAULT_HEADER_MENU.categoriesDropdownLabel,
          servicesDropdownLabel: bkCfg.servicesDropdownLabel,
          showServicesDropdown: bkCfg.showServicesDropdown,
        }
      : {};

    setConfig((prev) => ({
      ...prev,
      ...metaPatch,
      primary:
        pickedPrimary.length > 0
          ? mode === "replace"
            ? pickedPrimary.map((i) => ({ ...i }))
            : mergeSelectedItems(prev.primary, pickedPrimary)
          : prev.primary,
      services:
        pickedServices.length > 0
          ? mode === "replace"
            ? pickedServices.map((i) => ({ ...i }))
            : mergeSelectedItems(prev.services, pickedServices)
          : prev.services,
      utilities:
        pickedUtilities.length > 0
          ? mode === "replace"
            ? pickedUtilities.map((i) => ({ ...i }))
            : mergeSelectedItems(prev.utilities || [], pickedUtilities)
          : prev.utilities,
    }));

    setBackupModalOpen(false);
    notify(
      "ok",
      `Đã ${mode === "merge" ? "ghép" : "thay thế"} ${totalPicked} mục từ "${activeBackup.name}". Bấm Lưu Menu Header để áp dụng lên web!`
    );
  };

  // --- List Mutation Helpers ---
  const getSectionList = (cfg: HeaderMenuConfig, section: NavSectionKey): HeaderNavItem[] =>
    section === "utilities" ? cfg.utilities || [] : cfg[section];

  const moveItem = (section: NavSectionKey, idx: number, dir: -1 | 1) => {
    setConfig((prev) => {
      const list = [...getSectionList(prev, section)];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return { ...prev, [section]: list };
    });
  };

  const updateItem = (
    section: NavSectionKey,
    idx: number,
    patch: Partial<HeaderNavItem>
  ) => {
    setConfig((prev) => ({
      ...prev,
      [section]: getSectionList(prev, section).map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const addItem = (section: NavSectionKey, presetGroup?: string) => {
    const newItem: HeaderNavItem = {
      id: `${section}-${Date.now()}`,
      label:
        section === "primary"
          ? "Mục điều hướng mới"
          : section === "utilities"
            ? "Tiện ích mới"
            : "Mục dịch vụ mới",
      href: "/laptop",
      iconKey:
        section === "primary"
          ? "sparkles"
          : section === "utilities"
            ? "package"
            : "shield",
      enabled: true,
      ...(section === "services"
        ? {
            group: presetGroup || "Công cụ chọn & Test máy",
            description: "Mô tả ngắn 1 dòng cho mục này",
          }
        : {}),
    };
    setConfig((prev) => ({
      ...prev,
      [section]: [...getSectionList(prev, section), newItem],
    }));
  };

  const removeItem = (section: NavSectionKey, idx: number) => {
    setConfig((prev) => ({
      ...prev,
      [section]: getSectionList(prev, section).filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async () => {
    const cleanItems = (items: HeaderNavItem[], includeGroupMeta: boolean) =>
      items
        .map((item, idx) => ({
          id: item.id?.trim() || `nav-${idx + 1}`,
          label: item.label.trim(),
          href: item.href.trim(),
          iconKey: item.iconKey,
          enabled: Boolean(item.enabled),
          ...(includeGroupMeta
            ? {
                group: item.group?.trim() || "Dịch vụ & Hỗ trợ",
                description: (item.description || "").trim(),
              }
            : {}),
        }))
        .filter((item) => item.label.length > 0 && item.href.length > 0);

    const cleaned: HeaderMenuConfig = {
      showTopInfoBar: config.showTopInfoBar !== false,
      topBarTrustText: (config.topBarTrustText || "").trim(),
      showCategoriesDropdown: config.showCategoriesDropdown !== false,
      categoriesDropdownLabel:
        config.categoriesDropdownLabel?.trim() || "Danh mục Laptop",
      primary: cleanItems(config.primary, false),
      servicesDropdownLabel:
        config.servicesDropdownLabel.trim() ||
        DEFAULT_HEADER_MENU.servicesDropdownLabel,
      showServicesDropdown: Boolean(config.showServicesDropdown),
      services: cleanItems(config.services, true),
      utilities: cleanItems(config.utilities || [], false),
    };

    if (cleaned.primary.length === 0) {
      notify(
        "err",
        "Menu chính cần có ít nhất 1 mục có tên và đường dẫn hợp lệ."
      );
      return;
    }

    const headerMenuJson = JSON.stringify(cleaned);
    const prevSavedJson = JSON.stringify(lastSavedConfig);

    let nextBackups = backups;
    let didAutoBackup = false;
    if (headerMenuJson !== prevSavedJson) {
      const latestBackupJson = backups[0]
        ? JSON.stringify(backups[0].config)
        : "";
      if (latestBackupJson !== prevSavedJson) {
        const now = new Date();
        const autoSnap: HeaderMenuBackup = {
          id: `auto-${Date.now()}`,
          name: `Tự động trước khi lưu (${now.toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          })})`,
          createdAt: now.toISOString(),
          source: "auto",
          config: lastSavedConfig,
        };
        nextBackups = [autoSnap, ...backups].slice(0, MAX_HEADER_MENU_BACKUPS);
        didAutoBackup = true;
      }
    }

    const headerMenuBackupsJson = JSON.stringify(nextBackups);

    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headerMenuJson,
          ...(didAutoBackup ? { headerMenuBackupsJson } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Lưu cấu hình Menu Header thất bại.");
        return;
      }
      setConfig(cleaned);
      setLastSavedConfig(cleaned);
      if (didAutoBackup) {
        setBackups(nextBackups);
      }
      onSaved?.({
        headerMenuJson,
        ...(didAutoBackup ? { headerMenuBackupsJson } : {}),
      });
      notify(
        "ok",
        didAutoBackup
          ? "Đã lưu Menu Header 3 tầng (đồng thời tự động sao lưu bản cũ)!"
          : "Đã lưu cấu hình Menu Header 3 tầng lên website!"
      );
    } catch {
      notify("err", "Lỗi kết nối máy chủ khi lưu Menu Header.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setConfig(DEFAULT_HEADER_MENU);
    setClusterFilter("ALL");
    notify(
      "ok",
      "Đã nạp lại cấu hình Header 3 tầng mặc định. Bấm Lưu Menu Header để áp dụng."
    );
  };

  const inputClass =
    "w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)] transition-colors";

  const activePrimaryPreview = config.primary.filter(
    (item) => item.enabled && item.label.trim() && item.href.trim()
  );
  const activeServicesPreview = config.services.filter(
    (item) => item.enabled && item.label.trim() && item.href.trim()
  );
  const activeUtilitiesPreview = (config.utilities || []).filter(
    (item) => item.enabled && item.label.trim() && item.href.trim()
  );
  const serviceClustersPreview = useMemo(
    () => groupHeaderServiceItems(activeServicesPreview),
    [activeServicesPreview]
  );
  const allClusterGroups = useMemo(
    () => groupHeaderServiceItems(config.services),
    [config.services]
  );
  const existingClusterNames = useMemo(() => {
    const set = new Set<string>([
      "Công cụ chọn & Test máy",
      "Dịch vụ & Tài chính",
      "Tra cứu & Bảo hành",
    ]);
    config.services.forEach((s) => {
      if (s.group?.trim()) set.add(s.group.trim());
    });
    return Array.from(set);
  }, [config.services]);

  const renderSimpleNavEditor = (
    section: "primary" | "utilities",
    title: string,
    description: string,
    addLabel: string
  ) => {
    const items = getSectionList(config, section);
    return (
      <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <div>
            <h3 className="font-hud text-sm font-bold uppercase text-[var(--amber)]">
              {title} ({items.filter((i) => i.enabled).length}/{items.length} đang hiện)
            </h3>
            <p className="text-xs text-[var(--muted)] mt-0.5">{description}</p>
          </div>
          <button
            type="button"
            onClick={() => addItem(section)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {addLabel}
          </button>
        </div>

        <div className="hidden lg:grid lg:grid-cols-12 gap-2 px-1 font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
          <div className="col-span-4">Tên hiển thị</div>
          <div className="col-span-4">Đường dẫn (URL)</div>
          <div className="col-span-2">Biểu tượng</div>
          <div className="col-span-2 text-right">Thao tác</div>
        </div>

        <div className="space-y-2">
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] px-4 py-6 text-center text-xs text-[var(--muted)]">
              Chưa có mục nào. Bấm &quot;{addLabel}&quot; để thêm mới.
            </div>
          ) : (
            items.map((item, idx) => {
              const IconComp = getIconComponent(item.iconKey);
              return (
                <div
                  key={item.id || idx}
                  className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 items-center rounded-xl border p-2.5 transition-opacity ${
                    item.enabled
                      ? "border-[var(--border)]/80 bg-[var(--surface)]/60"
                      : "border-[var(--border)]/40 bg-[var(--surface)]/25 opacity-60"
                  }`}
                >
                  <div className="lg:col-span-4 flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--cyan-border)] bg-[var(--cyan-soft)] text-[var(--cyan)]">
                      <IconComp className="h-3.5 w-3.5" />
                    </span>
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        updateItem(section, idx, { label: e.target.value })
                      }
                      placeholder="Tên hiển thị..."
                      className={`${inputClass} font-semibold`}
                    />
                  </div>

                  <div className="lg:col-span-4">
                    <input
                      type="text"
                      value={item.href}
                      onChange={(e) =>
                        updateItem(section, idx, { href: e.target.value })
                      }
                      list="header-route-suggestions"
                      placeholder="/laptop hoặc https://..."
                      className={`${inputClass} font-mono`}
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <select
                      value={item.iconKey}
                      onChange={(e) =>
                        updateItem(section, idx, {
                          iconKey: e.target.value as HeaderIconKey,
                        })
                      }
                      aria-label="Chọn biểu tượng"
                      className={inputClass}
                    >
                      {HEADER_ICON_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-2 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateItem(section, idx, { enabled: !item.enabled })
                      }
                      title={item.enabled ? "Ẩn mục này" : "Hiện mục này"}
                      className={`flex h-7 w-7 items-center justify-center rounded border transition-colors cursor-pointer ${
                        item.enabled
                          ? "border-emerald-400/45 bg-emerald-500/10 text-emerald-400"
                          : "border-[var(--border)] text-[var(--muted)]"
                      }`}
                    >
                      {item.enabled ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(section, idx, -1)}
                      title="Đưa lên"
                      className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(section, idx, 1)}
                      title="Đưa xuống"
                      className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(section, idx)}
                      title="Xóa mục"
                      className="flex h-7 w-7 items-center justify-center rounded border border-rose-500/35 text-[var(--red)] hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  // --- Backup & Selective Restore Modal ---
  const renderBackupModal = () => {
    if (!backupModalOpen || typeof document === "undefined") return null;

    const activeCfg = activeBackup?.config || DEFAULT_HEADER_MENU;

    const renderSelectableMenuGroup = (
      title: string,
      section: NavSectionKey,
      items: HeaderNavItem[],
      selectedSet: Set<string>,
      setter: React.Dispatch<React.SetStateAction<Set<string>>>,
      showDiff: boolean
    ) => (
      <div className="space-y-2">
        <div className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--cyan)]">
          {title} ({items.length})
        </div>
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border)] px-3 py-2 text-xs text-[var(--muted)]">
            Không có mục nào trong nhóm này.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {items.map((item, idx) => {
              const key = itemSelectionKey(section, item, idx);
              const checked = selectedSet.has(key);
              const IconComp = getIconComponent(item.iconKey);
              const diff = showDiff
                ? getDiffStatus(item, getSectionList(config, section))
                : null;

              return (
                <label
                  key={key}
                  className={`flex items-start gap-2.5 rounded-xl border p-2.5 cursor-pointer transition-colors ${
                    checked
                      ? "border-[var(--cyan)]/60 bg-cyan-500/10"
                      : "border-[var(--border)] bg-[var(--surface-2)]/50 opacity-75 hover:opacity-100"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleKeyInSet(setter, key)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-cyan-400"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <IconComp className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)]" />
                      <span className="font-hud text-xs font-bold text-[var(--text)] truncate">
                        {item.label}
                      </span>
                      {section === "services" && item.group && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.2 text-[9.5px] font-semibold text-[var(--amber)]">
                          {item.group}
                        </span>
                      )}
                      {diff === "missing" && (
                        <span className="rounded-full border border-emerald-400/45 bg-emerald-500/15 px-1.5 py-0.2 font-hud text-[9.5px] font-bold text-emerald-400">
                          Đã xóa / Thiếu
                        </span>
                      )}
                      {diff === "changed" && (
                        <span className="rounded-full border border-amber-400/45 bg-amber-500/15 px-1.5 py-0.2 font-hud text-[9.5px] font-bold text-[var(--amber)]">
                          Khác hiện tại
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--muted)] truncate">
                      {item.href}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </div>
    );

    return createPortal(
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm"
        onClick={() => setBackupModalOpen(false)}
      >
        <div
          className="hud-frame flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--cyan-border)] bg-[var(--surface)] shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface-2)]/85 px-4 py-3.5 sm:px-5">
            <div className="min-w-0">
              <h3 className="font-hud text-sm sm:text-base font-bold text-[var(--text)] flex items-center gap-2">
                <History className="h-4 w-4 text-[var(--amber)] shrink-0" />
                Sao Lưu &amp; Khôi Phục Menu Header 3 Tầng
              </h3>
              <p className="text-[11px] sm:text-xs text-[var(--muted)] mt-0.5">
                Tự động sao lưu mỗi lần bạn lưu thay đổi. Tick chọn chính xác các mục menu muốn sao lưu hoặc khôi phục lại.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBackupModalOpen(false)}
              aria-label="Đóng cửa sổ sao lưu"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Modal Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2.5 sm:px-5 bg-[var(--surface)]">
            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1 gap-1">
              <button
                type="button"
                onClick={() => setModalTab("restore")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-hud text-xs font-bold transition-colors cursor-pointer ${
                  modalTab === "restore"
                    ? "bg-cyan-500/20 text-[var(--cyan)] border border-cyan-400/40"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Khôi phục từ Backup ({backups.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreateSelectedKeys(selectAllForConfig(config));
                  setModalTab("create");
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-hud text-xs font-bold transition-colors cursor-pointer ${
                  modalTab === "create"
                    ? "bg-amber-500/20 text-[var(--amber)] border border-amber-400/40"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                <Archive className="h-3.5 w-3.5" />
                Tạo Backup chọn lọc
              </button>
            </div>
            <span className="text-[11px] text-[var(--muted)]">
              Lưu tối đa {MAX_HEADER_MENU_BACKUPS} bản trên máy chủ
            </span>
          </div>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {modalTab === "restore" ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-4 space-y-2">
                  <div className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Chọn phiên bản sao lưu
                  </div>
                  <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                    {allSelectableBackups.map((bk) => {
                      const active = bk.id === activeBackup?.id;
                      const isSystem = bk.id === BUILTIN_DEFAULT_BACKUP_ID;
                      return (
                        <div
                          key={bk.id}
                          onClick={() => setSelectedBackupId(bk.id)}
                          className={`group rounded-xl border p-2.5 cursor-pointer transition-all ${
                            active
                              ? "border-[var(--amber)] bg-amber-500/12"
                              : "border-[var(--border)] bg-[var(--surface-2)]/55 hover:border-[var(--cyan-border)]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="font-hud text-xs font-bold text-[var(--text)] truncate">
                                {bk.name}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-[var(--muted)]">
                                <span
                                  className={`rounded-full px-1.5 py-0.2 font-hud text-[9.5px] font-bold ${
                                    isSystem
                                      ? "bg-purple-500/15 text-purple-300 border border-purple-400/35"
                                      : bk.source === "manual"
                                        ? "bg-cyan-500/15 text-[var(--cyan)] border border-cyan-400/35"
                                        : "bg-slate-500/15 text-[var(--muted)] border border-[var(--border)]"
                                  }`}
                                >
                                  {isSystem
                                    ? "Mặc định"
                                    : bk.source === "manual"
                                      ? "Thủ công"
                                      : "Tự động"}
                                </span>
                                <span>
                                  {bk.config.primary.length} chính ·{" "}
                                  {bk.config.services.length} Mega ·{" "}
                                  {(bk.config.utilities || []).length} tiện ích
                                </span>
                              </div>
                              {bk.createdAt && (
                                <div className="mt-1 flex items-center gap-1 text-[10px] text-[var(--muted)]">
                                  <Clock className="h-3 w-3 shrink-0" />
                                  {formatBackupTime(bk.createdAt)}
                                </div>
                              )}
                            </div>

                            {!isSystem && (
                              <button
                                type="button"
                                disabled={savingBackup}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteBackup(bk.id);
                                }}
                                title="Xóa bản sao lưu này"
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-rose-500/35 text-[var(--red)] opacity-70 hover:opacity-100 hover:bg-rose-500/15 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-8 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/35 p-3.5 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                    <div>
                      <div className="font-hud text-xs font-bold text-[var(--amber)]">
                        Tick chọn các mục menu muốn lấy lại ({restoreSelectedKeys.size} mục)
                      </div>
                      <p className="text-[11px] text-[var(--muted)]">
                        Bản đang xem:{" "}
                        <strong className="text-[var(--text)]">
                          {activeBackup?.name}
                        </strong>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setRestoreSelectedKeys(selectAllForConfig(activeCfg))
                        }
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-hud text-[11px] font-semibold text-[var(--text)] hover:border-[var(--cyan)] cursor-pointer"
                      >
                        Chọn tất cả
                      </button>
                      <button
                        type="button"
                        onClick={selectOnlyDiffsInRestore}
                        className="rounded-lg border border-emerald-400/45 bg-emerald-500/10 px-2.5 py-1 font-hud text-[11px] font-semibold text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
                      >
                        Chỉ chọn mục thiếu / khác
                      </button>
                      <button
                        type="button"
                        onClick={() => setRestoreSelectedKeys(new Set())}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-hud text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                      >
                        Bỏ chọn
                      </button>
                    </div>
                  </div>

                  {renderSelectableMenuGroup(
                    "Thanh điều hướng chính (Primary Nav)",
                    "primary",
                    activeCfg.primary,
                    restoreSelectedKeys,
                    setRestoreSelectedKeys,
                    true
                  )}

                  {renderSelectableMenuGroup(
                    `Mega-Menu "${activeCfg.servicesDropdownLabel}"`,
                    "services",
                    activeCfg.services,
                    restoreSelectedKeys,
                    setRestoreSelectedKeys,
                    true
                  )}

                  {renderSelectableMenuGroup(
                    "Tiện ích nhanh mép phải",
                    "utilities",
                    activeCfg.utilities || [],
                    restoreSelectedKeys,
                    setRestoreSelectedKeys,
                    true
                  )}

                  <label className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]/70 px-3 py-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={restoreHeaderMeta}
                      onChange={(e) => setRestoreHeaderMeta(e.target.checked)}
                      className="h-4 w-4 accent-cyan-400"
                    />
                    <span className="text-[var(--text)]">
                      Khôi phục cả cấu hình khung 3 tầng (Top Bar, nút{" "}
                      <strong className="text-[var(--cyan)]">
                        {activeCfg.categoriesDropdownLabel || "Danh mục Laptop"}
                      </strong>{" "}
                      và tên Mega-Menu{" "}
                      <strong className="text-[var(--amber)]">
                        {activeCfg.servicesDropdownLabel}
                      </strong>
                      )
                    </span>
                  </label>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-7">
                    <label className="mb-1 block font-hud text-xs font-bold text-[var(--amber)]">
                      Tên bản sao lưu
                    </label>
                    <input
                      type="text"
                      value={newBackupName}
                      onChange={(e) => setNewBackupName(e.target.value)}
                      placeholder="vd: Menu 3 tầng chuẩn trước đợt Sale..."
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-5 flex flex-wrap justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCreateSelectedKeys(selectAllForConfig(config))
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 font-hud text-[11px] font-semibold text-[var(--text)] hover:border-[var(--cyan)] cursor-pointer"
                    >
                      Chọn tất cả (
                      {config.primary.length +
                        config.services.length +
                        (config.utilities || []).length}
                      )
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreateSelectedKeys(new Set())}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 font-hud text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                    >
                      Bỏ chọn hết
                    </button>
                  </div>
                </div>

                <div className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/35 p-3.5 sm:p-4">
                  <div className="font-hud text-xs font-bold text-[var(--cyan)]">
                    Chọn các mục menu cần đưa vào bản sao lưu ({createSelectedKeys.size} mục đã chọn)
                  </div>
                  {renderSelectableMenuGroup(
                    "Thanh điều hướng chính (Primary Nav)",
                    "primary",
                    config.primary,
                    createSelectedKeys,
                    setCreateSelectedKeys,
                    false
                  )}
                  {renderSelectableMenuGroup(
                    `Mega-Menu "${config.servicesDropdownLabel}"`,
                    "services",
                    config.services,
                    createSelectedKeys,
                    setCreateSelectedKeys,
                    false
                  )}
                  {renderSelectableMenuGroup(
                    "Tiện ích nhanh mép phải",
                    "utilities",
                    config.utilities || [],
                    createSelectedKeys,
                    setCreateSelectedKeys,
                    false
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-2)]/85 px-4 py-3 sm:px-5">
            <button
              type="button"
              onClick={() => setBackupModalOpen(false)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 font-hud text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              Đóng
            </button>

            {modalTab === "restore" ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleApplyRestore("merge")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3.5 py-2 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/25 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ghép các mục đã chọn
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyRestore("replace")}
                  className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold uppercase cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Thay thế bằng các mục đã chọn
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={savingBackup}
                onClick={handleCreateSelectiveBackup}
                className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold uppercase disabled:opacity-60 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                {savingBackup ? "Đang sao lưu..." : "Lưu bản sao lưu ngay"}
              </button>
            )}
          </div>
        </div>
      </div>,
      document.body
    );
  };

  return (
    <div className="space-y-5">
      <datalist id="header-route-suggestions">
        {QUICK_ROUTE_SUGGESTIONS.map((s) => (
          <option key={s.href} value={s.href}>
            {s.label}
          </option>
        ))}
      </datalist>
      <datalist id="header-cluster-suggestions">
        {existingClusterNames.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <MenuIcon className="h-5 w-5 text-[var(--cyan)]" />
            Quản Lý Header 3 Tầng &amp; Mega-Menu Chia Cụm
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Đồng bộ 1:1 với giao diện Storefront (Tầng thông tin trên cùng, nút Danh mục Laptop, Thanh điều hướng chính, Mega-Menu 3 cụm và Tiện ích mép phải).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openBackupModal("restore")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/12 px-3 py-2 font-hud text-xs font-bold text-[var(--amber)] hover:bg-amber-500/20 transition-colors cursor-pointer"
          >
            <History className="h-3.5 w-3.5" />
            Backup &amp; Khôi phục ({backups.length})
          </button>

          <button
            type="button"
            onClick={() => openBackupModal("create")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/12 px-3 py-2 font-hud text-xs font-bold text-[var(--teal)] hover:bg-emerald-500/20 transition-colors cursor-pointer"
          >
            <Archive className="h-3.5 w-3.5" />
            Tạo Backup
          </button>

          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-2 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Xem trang chủ
          </Link>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 font-hud text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Mặc định
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2 font-hud text-xs font-bold uppercase disabled:opacity-60 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            {saving ? "Đang lưu..." : "Lưu Menu Header"}
          </button>
        </div>
      </div>

      {/* Live 3-Tier Header Preview */}
      <div className="hud-frame rounded-2xl overflow-hidden border border-cyan-400/30">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-[var(--border)]/70 bg-[var(--surface-2)]/70">
          <div className="font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--cyan)]">
            Xem trước trực tiếp bố cục Header 3 tầng (Desktop)
          </div>
          {backups[0] && (
            <button
              type="button"
              onClick={() => openBackupModal("restore")}
              className="inline-flex items-center gap-1 text-[11px] text-[var(--muted)] hover:text-[var(--amber)] transition-colors cursor-pointer"
            >
              <Clock className="h-3 w-3" />
              Backup gần nhất: {backups[0].name}
            </button>
          )}
        </div>

        {/* Simulated Tier 1 */}
        {config.showTopInfoBar !== false && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-black/35 px-4 py-1.5 text-[10.5px] text-[var(--muted)] border-b border-white/[0.06]">
            <span>📍 Địa chỉ cửa hàng · ● Giờ mở cửa (lấy từ Thương hiệu &amp; SEO)</span>
            <div className="flex items-center gap-3">
              {config.topBarTrustText?.trim() && (
                <span className="text-emerald-400">
                  ✓ {config.topBarTrustText.trim()}
                </span>
              )}
              <span className="font-hud font-bold text-[var(--amber)]">
                📞 Hotline Shop
              </span>
            </div>
          </div>
        )}

        {/* Simulated Tier 3 Full-Width Nav Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--surface-2)]/65 px-4 py-2.5 border-b border-[var(--border)]/60">
          <div className="flex flex-wrap items-center gap-1.5">
            {config.showCategoriesDropdown !== false && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--cyan)]">
                <LayoutGrid className="h-3 w-3" />
                {config.categoriesDropdownLabel?.trim() || "Danh mục Laptop"}
                <ChevronDown className="h-3 w-3" />
              </span>
            )}
            {activePrimaryPreview.map((item) => (
              <span
                key={item.id}
                className="rounded-lg bg-[var(--surface)]/80 px-2.5 py-1 text-[11.5px] font-medium text-[var(--text)]"
              >
                {item.label}
              </span>
            ))}
            {config.showServicesDropdown && activeServicesPreview.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/12 px-2.5 py-1 text-[11.5px] font-semibold text-[var(--amber)]">
                <Sparkles className="h-3 w-3" />
                {config.servicesDropdownLabel || "Công cụ & Dịch vụ"}
                <ChevronDown className="h-3 w-3" />
                <span className="text-[10px] opacity-80">
                  ({serviceClustersPreview.length} cụm · {activeServicesPreview.length})
                </span>
              </span>
            )}
          </div>

          {activeUtilitiesPreview.length > 0 && (
            <div className="flex items-center gap-1.5">
              {activeUtilitiesPreview.map((u) => (
                <span
                  key={u.id}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)]/75 px-2 py-1 text-[11px] font-medium text-[var(--muted)]"
                >
                  {u.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Mini Cluster Summary */}
        {config.showServicesDropdown && serviceClustersPreview.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-[var(--surface)]/45">
            {serviceClustersPreview.map((cluster, cIdx) => (
              <div
                key={cluster.name}
                className="rounded-xl border border-[var(--border)]/70 bg-[var(--surface)]/70 p-2.5 space-y-1.5"
              >
                <div className="flex items-center gap-1.5 font-hud text-[10px] font-extrabold uppercase tracking-wider text-[var(--text)]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      cIdx % 3 === 0
                        ? "bg-[var(--cyan)]"
                        : cIdx % 3 === 1
                          ? "bg-[var(--amber)]"
                          : "bg-[var(--teal)]"
                    }`}
                  />
                  <span>
                    {cluster.name} ({cluster.items.length})
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {cluster.items.map((it) => (
                    <span
                      key={it.id}
                      className="rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[10.5px] text-[var(--muted)]"
                    >
                      {it.label}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Focused 3-Tab Switcher */}
      <div className="flex flex-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1 gap-1">
        <button
          type="button"
          onClick={() => setSubTab("structure")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-hud text-xs font-bold transition-colors cursor-pointer ${
            subTab === "structure"
              ? "bg-cyan-500/20 text-[var(--cyan)] border border-cyan-400/40"
              : "text-[var(--muted)] hover:text-[var(--text)]"
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          1. Khung 3 tầng &amp; Menu chính ({config.primary.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("megamenu")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-hud text-xs font-bold transition-colors cursor-pointer ${
            subTab === "megamenu"
              ? "bg-amber-500/20 text-[var(--amber)] border border-amber-400/40"
              : "text-[var(--muted)] hover:text-[var(--text)]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          2. Mega-Menu chia cụm ({allClusterGroups.length} cụm · {config.services.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("utilities")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-hud text-xs font-bold transition-colors cursor-pointer ${
            subTab === "utilities"
              ? "bg-emerald-500/20 text-[var(--teal)] border border-emerald-400/40"
              : "text-[var(--muted)] hover:text-[var(--text)]"
          }`}
        >
          <Scale className="h-3.5 w-3.5" />
          3. Tiện ích mép phải ({(config.utilities || []).length})
        </button>
      </div>

      {/* TAB 1: TIER 1 + CATEGORIES ANCHOR + PRIMARY NAV */}
      {subTab === "structure" && (
        <div className="space-y-4">
          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-4">
            <h3 className="font-hud text-sm font-bold uppercase text-[var(--cyan)] border-b hairline-border pb-2">
              Cấu hình Tầng 1 (Top Info Bar) &amp; Nút Danh mục Laptop
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Tier 1 Controls */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/55 p-3.5 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showTopInfoBar !== false}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        showTopInfoBar: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-cyan-400"
                  />
                  <div>
                    <div className="font-hud text-xs font-bold text-[var(--text)]">
                      Hiển thị Thanh Thông Tin trên cùng (Tầng 1)
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      Chứa Địa chỉ, Giờ mở cửa, Cam kết &amp; Hotline trên Desktop (tự cuộn ẩn khi lướt xuống).
                    </div>
                  </div>
                </label>

                <div>
                  <label className="mb-1 block font-hud text-[11px] text-[var(--muted)]">
                    Dòng cam kết tin cậy bên phải Tầng 1
                  </label>
                  <input
                    type="text"
                    value={config.topBarTrustText || ""}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        topBarTrustText: e.target.value,
                      }))
                    }
                    placeholder="vd: Kiểm định 15 bước · Bao test 7 ngày"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Categories Dropdown Controls */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/55 p-3.5 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showCategoriesDropdown !== false}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        showCategoriesDropdown: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-cyan-400"
                  />
                  <div>
                    <div className="font-hud text-xs font-bold text-[var(--text)]">
                      Hiển thị nút &quot;Danh mục Laptop&quot; ở mép trái Tầng 3
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      Tự động đồng bộ danh sách danh mục &amp; số lượng máy sẵn kho từ tab Quản lý Danh mục.
                    </div>
                  </div>
                </label>

                <div>
                  <label className="mb-1 block font-hud text-[11px] text-[var(--muted)]">
                    Tên hiển thị trên nút Danh mục
                  </label>
                  <input
                    type="text"
                    value={config.categoriesDropdownLabel || ""}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        categoriesDropdownLabel: e.target.value,
                      }))
                    }
                    placeholder="Danh mục Laptop"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </div>

          {renderSimpleNavEditor(
            "primary",
            "Thanh điều hướng chính (Primary Nav)",
            "Khuyên giữ gọn 4–5 mục quan trọng nhất để hàng menu thoáng, cân đối trên cả Tablet và Desktop.",
            "Thêm mục điều hướng"
          )}
        </div>
      )}

      {/* TAB 2: GROUPED MEGA-MENU (3x3 CLUSTERS) */}
      {subTab === "megamenu" && (
        <div className="space-y-4">
          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
            <h3 className="font-hud text-sm font-bold uppercase text-[var(--amber)] border-b hairline-border pb-2">
              Cấu hình nút mở Mega-Menu
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Tên nút Mega-Menu trên thanh điều hướng
                </label>
                <input
                  type="text"
                  value={config.servicesDropdownLabel}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      servicesDropdownLabel: e.target.value,
                    }))
                  }
                  placeholder="Công cụ & Dịch vụ"
                  className={inputClass}
                />
              </div>
              <label className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 px-3.5 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showServicesDropdown}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      showServicesDropdown: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
                <div>
                  <div className="font-hud text-xs font-bold text-[var(--text)]">
                    Bật Mega-Menu &quot;{config.servicesDropdownLabel || "Công cụ & Dịch vụ"}&quot;
                  </div>
                  <div className="text-[11px] text-[var(--muted)]">
                    Tự động chia 3 cột trên Desktop, 2 cột trên Tablet và dạng Accordion trên Mobile.
                  </div>
                </div>
              </label>
            </div>
          </div>

          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="font-hud text-sm font-bold uppercase text-[var(--cyan)]">
                  Danh sách mục trong Mega-Menu ({config.services.filter((i) => i.enabled).length}/{config.services.length} đang hiện)
                </h3>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  Các mục có cùng <strong>Tên cụm</strong> sẽ tự động gom vào chung 1 cột Bento trên Desktop và 1 Accordion trên Mobile.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  addItem(
                    "services",
                    clusterFilter !== "ALL" ? clusterFilter : undefined
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm mục Mega-Menu
              </button>
            </div>

            {/* Cluster Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setClusterFilter("ALL")}
                className={`rounded-full px-3 py-1 font-hud text-[11px] font-bold transition-colors cursor-pointer ${
                  clusterFilter === "ALL"
                    ? "bg-cyan-500/20 text-[var(--cyan)] border border-cyan-400/45"
                    : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                Tất cả ({config.services.length})
              </button>
              {allClusterGroups.map((grp, gIdx) => (
                <button
                  key={grp.name}
                  type="button"
                  onClick={() => setClusterFilter(grp.name)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-hud text-[11px] font-bold transition-colors cursor-pointer ${
                    clusterFilter === grp.name
                      ? "bg-amber-500/20 text-[var(--amber)] border border-amber-400/45"
                      : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      gIdx % 3 === 0
                        ? "bg-[var(--cyan)]"
                        : gIdx % 3 === 1
                          ? "bg-[var(--amber)]"
                          : "bg-[var(--teal)]"
                    }`}
                  />
                  <span>
                    {grp.name} ({grp.items.length})
                  </span>
                </button>
              ))}
            </div>

            <div className="hidden lg:grid lg:grid-cols-12 gap-2 px-1 font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
              <div className="col-span-3">Tên hiển thị</div>
              <div className="col-span-3">Đường dẫn (URL)</div>
              <div className="col-span-2">Biểu tượng</div>
              <div className="col-span-2">Cụm / Nhóm Mega-Menu</div>
              <div className="col-span-2 text-right">Thao tác</div>
            </div>

            <div className="space-y-2">
              {config.services.map((item, idx) => {
                const itemGroup = item.group?.trim() || "Dịch vụ & Hỗ trợ";
                if (clusterFilter !== "ALL" && itemGroup !== clusterFilter) {
                  return null;
                }
                const IconComp = getIconComponent(item.iconKey);
                return (
                  <div
                    key={item.id || idx}
                    className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 items-center rounded-xl border p-2.5 transition-opacity ${
                      item.enabled
                        ? "border-[var(--border)]/80 bg-[var(--surface)]/60"
                        : "border-[var(--border)]/40 bg-[var(--surface)]/25 opacity-60"
                    }`}
                  >
                    <div className="lg:col-span-3 flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--cyan-border)] bg-[var(--cyan-soft)] text-[var(--cyan)]">
                        <IconComp className="h-3.5 w-3.5" />
                      </span>
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) =>
                          updateItem("services", idx, { label: e.target.value })
                        }
                        placeholder="Tên mục..."
                        className={`${inputClass} font-semibold`}
                      />
                    </div>

                    <div className="lg:col-span-3">
                      <input
                        type="text"
                        value={item.href}
                        onChange={(e) =>
                          updateItem("services", idx, { href: e.target.value })
                        }
                        list="header-route-suggestions"
                        placeholder="/tra-gop..."
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div className="lg:col-span-2">
                      <select
                        value={item.iconKey}
                        onChange={(e) =>
                          updateItem("services", idx, {
                            iconKey: e.target.value as HeaderIconKey,
                          })
                        }
                        aria-label="Chọn biểu tượng"
                        className={inputClass}
                      >
                        {HEADER_ICON_OPTIONS.map((opt) => (
                          <option key={opt.key} value={opt.key}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="lg:col-span-2">
                      <input
                        type="text"
                        value={item.group || ""}
                        onChange={(e) =>
                          updateItem("services", idx, { group: e.target.value })
                        }
                        list="header-cluster-suggestions"
                        placeholder="Tên cụm..."
                        className={`${inputClass} font-semibold text-[var(--amber)]`}
                      />
                    </div>

                    <div className="lg:col-span-2 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateItem("services", idx, { enabled: !item.enabled })
                        }
                        title={item.enabled ? "Ẩn mục này" : "Hiện mục này"}
                        className={`flex h-7 w-7 items-center justify-center rounded border transition-colors cursor-pointer ${
                          item.enabled
                            ? "border-emerald-400/45 bg-emerald-500/10 text-emerald-400"
                            : "border-[var(--border)] text-[var(--muted)]"
                        }`}
                      >
                        {item.enabled ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveItem("services", idx, -1)}
                        title="Đưa lên"
                        className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === config.services.length - 1}
                        onClick={() => moveItem("services", idx, 1)}
                        title="Đưa xuống"
                        className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem("services", idx)}
                        title="Xóa mục"
                        className="flex h-7 w-7 items-center justify-center rounded border border-rose-500/35 text-[var(--red)] hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="sm:col-span-2 lg:col-span-12 lg:pl-9">
                      <input
                        type="text"
                        value={item.description || ""}
                        onChange={(e) =>
                          updateItem("services", idx, {
                            description: e.target.value,
                          })
                        }
                        placeholder="Mô tả ngắn 1 dòng hiển thị dưới tên mục trong Mega-Menu..."
                        className={`${inputClass} text-[11px] text-[var(--muted)]`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RIGHT-SIDE BUYER UTILITY SHORTCUTS */}
      {subTab === "utilities" && (
        <div className="space-y-4">
          {renderSimpleNavEditor(
            "utilities",
            "Tiện ích nhanh mép phải Thanh điều hướng (Desktop xl+)",
            "Hiển thị gọn ở mép phải Tầng 3 (thẳng hàng dưới Giỏ hàng / Đăng nhập). Nên giữ 1–2 lối tắt mua sắm thiết thực nhất (vd: So sánh, Tra cứu đơn). Link /so-sanh sẽ tự hiện số máy đang chọn so sánh.",
            "Thêm tiện ích mép phải"
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => openBackupModal("restore")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/10 px-4 py-2.5 font-hud text-xs font-bold text-[var(--amber)] hover:bg-amber-500/20 transition-colors cursor-pointer"
        >
          <History className="h-4 w-4" />
          Mở Modal Backup &amp; Khôi phục ({backups.length})
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs font-bold uppercase disabled:opacity-60 cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          {saving ? "Đang lưu..." : "Lưu Menu Header"}
        </button>
      </div>

      {renderBackupModal()}
    </div>
  );
}
