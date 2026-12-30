"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Laptop,
  Menu as MenuIcon,
  Newspaper,
  Package,
  Phone,
  Plus,
  Repeat,
  RotateCcw,
  Scale,
  Shield,
  Sparkles,
  Trash2,
  Wand2,
  Wrench,
} from "lucide-react";
import {
  DEFAULT_HEADER_MENU,
  parseHeaderMenuJson,
  type HeaderIconKey,
  type HeaderMenuConfig,
  type HeaderNavItem,
} from "@/lib/site-tools-config";

interface AdminHeaderMenuPanelProps {
  initialHeaderMenuJson?: string | null;
  notify: (type: "ok" | "err", msg: string) => void;
  onSaved?: (headerMenuJson: string) => void;
}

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
  { label: "Kho máy", href: "/laptop", iconKey: "laptop" as HeaderIconKey },
  { label: "So sánh", href: "/so-sanh", iconKey: "scale" as HeaderIconKey },
  { label: "Tư vấn Game/App", href: "/tu-van-cau-hinh", iconKey: "wand" as HeaderIconKey },
  { label: "Thu cũ đổi mới", href: "/thu-cu-doi-moi", iconKey: "repeat" as HeaderIconKey },
  { label: "Đặt lịch", href: "/dat-lich", iconKey: "calendar" as HeaderIconKey },
  { label: "Test Laptop", href: "/test", iconKey: "wrench" as HeaderIconKey },
  { label: "Blog", href: "/tin-tuc", iconKey: "newspaper" as HeaderIconKey },
  { label: "Tra cứu đơn hàng", href: "/tra-cuu-don-hang", iconKey: "package" as HeaderIconKey },
  { label: "Tra cứu bảo hành", href: "/tra-cuu-bao-hanh", iconKey: "shield" as HeaderIconKey },
  { label: "Bảng giá nâng cấp", href: "/bang-gia-nang-cap", iconKey: "wrench" as HeaderIconKey },
  { label: "Ước tính trả góp", href: "/tra-gop", iconKey: "credit-card" as HeaderIconKey },
  { label: "Quy trình test 15 bước", href: "/quy-trinh-test", iconKey: "shield" as HeaderIconKey },
  { label: "Chính sách bảo hành", href: "/chinh-sach-bao-hanh", iconKey: "shield" as HeaderIconKey },
];

function getIconComponent(key: HeaderIconKey) {
  return HEADER_ICON_OPTIONS.find((opt) => opt.key === key)?.Icon || Laptop;
}

export function AdminHeaderMenuPanel({
  initialHeaderMenuJson,
  notify,
  onSaved,
}: AdminHeaderMenuPanelProps) {
  const [config, setConfig] = useState<HeaderMenuConfig>(() =>
    parseHeaderMenuJson(initialHeaderMenuJson)
  );
  const [saving, setSaving] = useState(false);

  const moveItem = (
    section: "primary" | "services",
    idx: number,
    dir: -1 | 1
  ) => {
    setConfig((prev) => {
      const list = [...prev[section]];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return { ...prev, [section]: list };
    });
  };

  const updateItem = (
    section: "primary" | "services",
    idx: number,
    patch: Partial<HeaderNavItem>
  ) => {
    setConfig((prev) => ({
      ...prev,
      [section]: prev[section].map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const addItem = (section: "primary" | "services") => {
    const newItem: HeaderNavItem = {
      id: `${section}-${Date.now()}`,
      label: section === "primary" ? "Mục menu mới" : "Dịch vụ mới",
      href: "/laptop",
      iconKey: section === "primary" ? "sparkles" : "shield",
      enabled: true,
      mobileHighlight: "default",
    };
    setConfig((prev) => ({
      ...prev,
      [section]: [...prev[section], newItem],
    }));
  };

  const removeItem = (section: "primary" | "services", idx: number) => {
    setConfig((prev) => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async () => {
    const cleanItems = (items: HeaderNavItem[]) =>
      items
        .map((item, idx) => ({
          id: item.id?.trim() || `nav-${idx + 1}`,
          label: item.label.trim(),
          href: item.href.trim(),
          iconKey: item.iconKey,
          enabled: Boolean(item.enabled),
          mobileHighlight: item.mobileHighlight === "gold" ? ("gold" as const) : ("default" as const),
        }))
        .filter((item) => item.label.length > 0 && item.href.length > 0);

    const cleaned: HeaderMenuConfig = {
      primary: cleanItems(config.primary),
      servicesDropdownLabel:
        config.servicesDropdownLabel.trim() ||
        DEFAULT_HEADER_MENU.servicesDropdownLabel,
      showServicesDropdown: Boolean(config.showServicesDropdown),
      services: cleanItems(config.services),
    };

    if (cleaned.primary.length === 0) {
      notify("err", "Menu chính cần có ít nhất 1 mục có tên và đường dẫn hợp lệ.");
      return;
    }

    const headerMenuJson = JSON.stringify(cleaned);
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headerMenuJson }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Lưu cấu hình Menu Header thất bại.");
        return;
      }
      setConfig(cleaned);
      onSaved?.(headerMenuJson);
      notify("ok", "Đã lưu cấu hình Menu Header lên website!");
    } catch {
      notify("err", "Lỗi kết nối máy chủ khi lưu Menu Header.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setConfig(DEFAULT_HEADER_MENU);
    notify("ok", "Đã nạp lại Menu Header mặc định. Bấm Lưu Thay Đổi để áp dụng.");
  };

  const inputClass =
    "w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)] transition-colors";

  const activePrimaryPreview = config.primary.filter(
    (item) => item.enabled && item.label.trim() && item.href.trim()
  );
  const activeServicesPreview = config.services.filter(
    (item) => item.enabled && item.label.trim() && item.href.trim()
  );

  const renderSectionEditor = (
    section: "primary" | "services",
    title: string,
    description: string
  ) => {
    const items = config[section];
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
            Thêm mục menu
          </button>
        </div>

        <div className="hidden lg:grid lg:grid-cols-12 gap-2 px-1 font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
          <div className="col-span-3">Tên hiển thị</div>
          <div className="col-span-3">Đường dẫn (URL)</div>
          <div className="col-span-2">Biểu tượng</div>
          <div className="col-span-2">
            {section === "primary" ? "Nhấn màu Mobile" : "Trạng thái"}
          </div>
          <div className="col-span-2 text-right">Thao tác</div>
        </div>

        <div className="space-y-2">
          {items.map((item, idx) => {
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
                      updateItem(section, idx, { label: e.target.value })
                    }
                    placeholder="Tên mục menu..."
                    className={`${inputClass} font-semibold`}
                  />
                </div>

                <div className="lg:col-span-3">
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

                <div className="lg:col-span-2">
                  {section === "primary" ? (
                    <select
                      value={item.mobileHighlight || "default"}
                      onChange={(e) =>
                        updateItem(section, idx, {
                          mobileHighlight: e.target.value as "default" | "gold",
                        })
                      }
                      aria-label="Màu nhấn trên Mobile"
                      className={inputClass}
                    >
                      <option value="default">Mặc định (Cyan)</option>
                      <option value="gold">Nổi bật (Vàng Gold)</option>
                    </select>
                  ) : (
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-hud text-[11px] font-bold ${
                        item.enabled
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-400/35"
                          : "bg-slate-500/15 text-[var(--muted)] border border-[var(--border)]"
                      }`}
                    >
                      {item.enabled ? "Đang hiện" : "Đang ẩn"}
                    </span>
                  )}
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
          })}
        </div>
      </div>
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

      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <MenuIcon className="h-5 w-5 text-[var(--cyan)]" />
            Quản Lý Thanh Menu Header (Desktop &amp; Mobile)
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Thêm, xóa, đổi tên, sắp xếp thứ tự hoặc bật/tắt các mục trên thanh điều hướng chính và menu thả xuống Dịch vụ &amp; Tra cứu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            Khôi phục mặc định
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

      {/* Live Desktop Preview */}
      <div className="hud-frame rounded-xl p-4 space-y-2.5 border-cyan-400/30">
        <div className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--cyan)]">
          Xem trước thanh Menu Desktop
        </div>
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/85 px-3 py-2.5">
          {activePrimaryPreview.map((item) => (
            <span
              key={item.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-hud text-[11px] font-semibold uppercase tracking-wider text-[var(--text)]"
            >
              {item.label}
            </span>
          ))}
          {config.showServicesDropdown && activeServicesPreview.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/12 px-2.5 py-1 font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--amber)]">
              {config.servicesDropdownLabel || "Dịch vụ & Tra cứu"}
              <ChevronDown className="h-3 w-3" />
              <span className="text-[10px] opacity-80">
                ({activeServicesPreview.length})
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Primary Nav Editor */}
      {renderSectionEditor(
        "primary",
        "1. Thanh điều hướng chính (Primary Nav)",
        "Hiển thị trực tiếp trên thanh Header Desktop và nhóm mục chính trong Drawer Mobile."
      )}

      {/* Services Dropdown Settings + Editor */}
      <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
        <h3 className="font-hud text-sm font-bold uppercase text-[var(--cyan)] border-b hairline-border pb-2">
          2. Cấu hình nút Dropdown Dịch vụ &amp; Tra cứu
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Tên nút dropdown trên thanh Header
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
              placeholder="Dịch vụ & Tra cứu"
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
                Hiển thị dropdown &quot;{config.servicesDropdownLabel || "Dịch vụ & Tra cứu"}&quot;
              </div>
              <div className="text-[11px] text-[var(--muted)]">
                Tắt nếu muốn chỉ dùng các mục điều hướng chính ở trên.
              </div>
            </div>
          </label>
        </div>
      </div>

      {renderSectionEditor(
        "services",
        "3. Danh sách mục trong Dropdown Dịch vụ & Tra cứu",
        "Hiển thị khi bấm vào nút dropdown trên Desktop và ở mục Dịch vụ & Tra cứu trong Drawer Mobile."
      )}

      <div className="flex justify-end">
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
    </div>
  );
}
