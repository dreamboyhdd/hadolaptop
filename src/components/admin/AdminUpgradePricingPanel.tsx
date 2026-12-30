"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cpu,
  CreditCard,
  ExternalLink,
  HardDrive,
  HelpCircle,
  Plus,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Wand2,
  Wrench,
} from "lucide-react";
import {
  DEFAULT_UPGRADE_GROUPS,
  DEFAULT_WARRANTY_POLICY,
  parseUpgradeGroupsJson,
  parseWarrantyPolicyJson,
  type UpgradePriceGroup,
  type UpgradePriceItem,
  type WarrantyPolicyConfig,
} from "@/lib/upgrade-warranty-config";
import {
  DEFAULT_CONFIG_ADVISOR,
  DEFAULT_INSTALLMENT_CONFIG,
  DEFAULT_TRADE_IN_PRICING,
  parseConfigAdvisorJson,
  parseInstallmentConfigJson,
  parseTradeInPricingJson,
  type AdvisorBudgetOption,
  type AdvisorWorkloadOption,
  type ConfigAdvisorConfig,
  type InstallmentConfig,
  type InstallmentTenorOption,
  type TradeInPricingConfig,
} from "@/lib/site-tools-config";

type PricingSubTab = "upgrade" | "warranty" | "installment" | "advisor" | "tradein";

interface AdminUpgradePricingPanelProps {
  initialUpgradePricingJson?: string | null;
  initialWarrantyPolicyJson?: string | null;
  initialInstallmentConfigJson?: string | null;
  initialConfigAdvisorJson?: string | null;
  initialTradeInPricingJson?: string | null;
  notify: (type: "ok" | "err", msg: string) => void;
  onSaved?: (updated: {
    upgradePricingJson: string;
    warrantyPolicyJson: string;
    installmentConfigJson: string;
    configAdvisorJson: string;
    tradeInPricingJson: string;
  }) => void;
}

const ICON_OPTIONS: Array<{
  key: UpgradePriceGroup["iconKey"];
  label: string;
}> = [
  { key: "cpu", label: "RAM / CPU" },
  { key: "ssd", label: "Ổ cứng SSD" },
  { key: "wrench", label: "Vệ sinh / Dịch vụ" },
];

const SUBTAB_META: Record<
  PricingSubTab,
  { previewHref: string; previewLabel: string; saveLabel: string }
> = {
  upgrade: {
    previewHref: "/bang-gia-nang-cap",
    previewLabel: "Xem /bang-gia-nang-cap",
    saveLabel: "Lưu Bảng Giá Nâng Cấp",
  },
  warranty: {
    previewHref: "/chinh-sach-bao-hanh",
    previewLabel: "Xem /chinh-sach-bao-hanh",
    saveLabel: "Lưu Chính Sách Bảo Hành",
  },
  installment: {
    previewHref: "/tra-gop",
    previewLabel: "Xem /tra-gop",
    saveLabel: "Lưu Cấu Hình Trả Góp",
  },
  advisor: {
    previewHref: "/tu-van-cau-hinh",
    previewLabel: "Xem /tu-van-cau-hinh",
    saveLabel: "Lưu Tư Vấn Game/App",
  },
  tradein: {
    previewHref: "/thu-cu-doi-moi",
    previewLabel: "Xem /thu-cu-doi-moi",
    saveLabel: "Lưu Hệ Số Thu Cũ",
  },
};

export function AdminUpgradePricingPanel({
  initialUpgradePricingJson,
  initialWarrantyPolicyJson,
  initialInstallmentConfigJson,
  initialConfigAdvisorJson,
  initialTradeInPricingJson,
  notify,
  onSaved,
}: AdminUpgradePricingPanelProps) {
  const [subTab, setSubTab] = useState<PricingSubTab>("upgrade");
  const [groups, setGroups] = useState<UpgradePriceGroup[]>(() =>
    parseUpgradeGroupsJson(initialUpgradePricingJson)
  );
  const [warranty, setWarranty] = useState<WarrantyPolicyConfig>(() =>
    parseWarrantyPolicyJson(initialWarrantyPolicyJson)
  );
  const [installment, setInstallment] = useState<InstallmentConfig>(() =>
    parseInstallmentConfigJson(initialInstallmentConfigJson)
  );
  const [downPercentInput, setDownPercentInput] = useState(() =>
    parseInstallmentConfigJson(initialInstallmentConfigJson).downPercentOptions.join(", ")
  );
  const [advisor, setAdvisor] = useState<ConfigAdvisorConfig>(() =>
    parseConfigAdvisorJson(initialConfigAdvisorJson)
  );
  const [tradeIn, setTradeIn] = useState<TradeInPricingConfig>(() =>
    parseTradeInPricingJson(initialTradeInPricingJson)
  );
  const [saving, setSaving] = useState(false);

  const moveInArray = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= arr.length) return arr;
    const copy = [...arr];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    return copy;
  };

  // --- Upgrade Groups Helpers ---
  const addGroup = () => {
    setGroups((prev) => [
      ...prev,
      {
        title: "Nhóm dịch vụ nâng cấp mới",
        iconKey: "wrench",
        items: [
          {
            name: "Tên linh kiện / dịch vụ",
            price: "Liên hệ",
            warranty: "BH 12 tháng",
            note: "Miễn phí công lắp",
          },
        ],
      },
    ]);
  };

  const updateGroup = (idx: number, patch: Partial<UpgradePriceGroup>) => {
    setGroups((prev) =>
      prev.map((g, i) => (i === idx ? { ...g, ...patch } : g))
    );
  };

  const removeGroup = (idx: number) => {
    setGroups((prev) => prev.filter((_, i) => i !== idx));
  };

  const addItemToGroup = (groupIdx: number) => {
    setGroups((prev) =>
      prev.map((g, i) =>
        i === groupIdx
          ? {
              ...g,
              items: [
                ...g.items,
                {
                  name: "",
                  price: "",
                  warranty: "BH 12 tháng",
                  note: "",
                },
              ],
            }
          : g
      )
    );
  };

  const updateItem = (
    groupIdx: number,
    itemIdx: number,
    patch: Partial<UpgradePriceItem>
  ) => {
    setGroups((prev) =>
      prev.map((g, gi) =>
        gi === groupIdx
          ? {
              ...g,
              items: g.items.map((item, ii) =>
                ii === itemIdx ? { ...item, ...patch } : item
              ),
            }
          : g
      )
    );
  };

  const removeItem = (groupIdx: number, itemIdx: number) => {
    setGroups((prev) =>
      prev.map((g, gi) =>
        gi === groupIdx
          ? { ...g, items: g.items.filter((_, ii) => ii !== itemIdx) }
          : g
      )
    );
  };

  const moveItemInGroup = (groupIdx: number, itemIdx: number, dir: -1 | 1) => {
    setGroups((prev) =>
      prev.map((g, gi) =>
        gi === groupIdx
          ? { ...g, items: moveInArray(g.items, itemIdx, dir) }
          : g
      )
    );
  };

  // --- Installment Helpers ---
  const updateTenor = (idx: number, patch: Partial<InstallmentTenorOption>) => {
    setInstallment((prev) => ({
      ...prev,
      tenors: prev.tenors.map((t, i) => (i === idx ? { ...t, ...patch } : t)),
    }));
  };

  // --- Advisor Helpers ---
  const updateWorkload = (
    idx: number,
    patch: Partial<AdvisorWorkloadOption>
  ) => {
    setAdvisor((prev) => ({
      ...prev,
      workloads: prev.workloads.map((w, i) =>
        i === idx ? { ...w, ...patch } : w
      ),
    }));
  };

  const updateBudget = (idx: number, patch: Partial<AdvisorBudgetOption>) => {
    setAdvisor((prev) => ({
      ...prev,
      budgets: prev.budgets.map((b, i) => (i === idx ? { ...b, ...patch } : b)),
    }));
  };

  // --- Save Handler ---
  const handleSave = async () => {
    const cleanedGroups = groups
      .map((g) => ({
        title: g.title.trim() || "Nhóm nâng cấp",
        iconKey: g.iconKey,
        items: g.items
          .map((it) => ({
            name: it.name.trim(),
            price: it.price.trim(),
            warranty: it.warranty.trim(),
            note: it.note.trim(),
          }))
          .filter((it) => it.name.length > 0),
      }))
      .filter((g) => g.items.length > 0);

    if (cleanedGroups.length === 0) {
      notify("err", "Bảng giá cần có ít nhất 1 nhóm kèm 1 hạng mục hợp lệ.");
      return;
    }

    const cleanedWarranty: WarrantyPolicyConfig = {
      ...warranty,
      intro: warranty.intro.trim(),
      testDaysTitle:
        warranty.testDaysTitle.trim() || DEFAULT_WARRANTY_POLICY.testDaysTitle,
      testDaysDesc: warranty.testDaysDesc.trim(),
      hardwareTitle:
        warranty.hardwareTitle.trim() || DEFAULT_WARRANTY_POLICY.hardwareTitle,
      hardwareDesc: warranty.hardwareDesc.trim(),
      softwareTitle:
        warranty.softwareTitle.trim() || DEFAULT_WARRANTY_POLICY.softwareTitle,
      softwareDesc: warranty.softwareDesc.trim(),
      conditions: warranty.conditions.map((c) => c.trim()).filter(Boolean),
      faqs: warranty.faqs
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
        .filter((f) => f.question && f.answer),
    };

    const parsedDownOpts = downPercentInput
      .split(/[,\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= 90)
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .sort((a, b) => a - b);

    const cleanedTenors = installment.tenors
      .map((t) => ({
        months: Math.max(1, Math.min(60, Math.round(Number(t.months) || 6))),
        feePercent: Math.max(0, Math.min(50, Number(t.feePercent) || 0)),
        monthlyRatePercent: Math.max(
          0,
          Math.min(20, Number(t.monthlyRatePercent) || 0)
        ),
      }))
      .filter((t, i, arr) => arr.findIndex((x) => x.months === t.months) === i)
      .sort((a, b) => a.months - b.months);

    if (cleanedTenors.length === 0) {
      notify("err", "Cấu hình trả góp cần có ít nhất 1 kỳ hạn tháng.");
      return;
    }

    const cleanedInstallment: InstallmentConfig = {
      subtitle:
        installment.subtitle.trim() || DEFAULT_INSTALLMENT_CONFIG.subtitle,
      minPrice: Math.max(1_000_000, Math.round(Number(installment.minPrice) || 5_000_000)),
      maxPrice: Math.max(10_000_000, Math.round(Number(installment.maxPrice) || 45_000_000)),
      defaultDownPercent: Math.max(
        0,
        Math.min(80, Math.round(Number(installment.defaultDownPercent) || 0))
      ),
      downPercentOptions:
        parsedDownOpts.length > 0
          ? parsedDownOpts
          : DEFAULT_INSTALLMENT_CONFIG.downPercentOptions,
      tenors: cleanedTenors,
      partnersText:
        installment.partnersText.trim() || DEFAULT_INSTALLMENT_CONFIG.partnersText,
      notes: installment.notes.map((n) => n.trim()).filter(Boolean),
    };

    const cleanedWorkloads = advisor.workloads
      .map((w, idx) => ({
        id: w.id?.trim() || `wl-${idx + 1}`,
        label: w.label.trim(),
        group: w.group === "game" ? ("game" as const) : ("software" as const),
        minRam: Math.max(4, Math.min(128, Math.round(Number(w.minRam) || 8))),
        needsDedicatedGpu: Boolean(w.needsDedicatedGpu),
        needsHighGpu: Boolean(w.needsHighGpu),
      }))
      .filter((w) => w.label.length > 0);

    const cleanedBudgets = advisor.budgets
      .map((b, idx) => ({
        id: b.id?.trim() || `bg-${idx + 1}`,
        label: b.label.trim(),
        min: Math.max(0, Math.round(Number(b.min) || 0)),
        max:
          b.max === null || b.max === undefined || Number(b.max) <= 0
            ? null
            : Math.round(Number(b.max)),
      }))
      .filter((b) => b.label.length > 0);

    if (cleanedWorkloads.length === 0 || cleanedBudgets.length === 0) {
      notify(
        "err",
        "Tư vấn Game/App cần ít nhất 1 nhu cầu và 1 khoảng ngân sách."
      );
      return;
    }

    const cleanedAdvisor: ConfigAdvisorConfig = {
      workloads: cleanedWorkloads,
      budgets: cleanedBudgets,
    };

    const cleanedTradeIn: TradeInPricingConfig = {
      globalMultiplier: Math.max(
        0.5,
        Math.min(2.5, Number(tradeIn.globalMultiplier) || 1.0)
      ),
      conditionMultipliers: {
        EXCELLENT: Math.max(0.2, Math.min(2.0, Number(tradeIn.conditionMultipliers.EXCELLENT) || 1.08)),
        GOOD: Math.max(0.2, Math.min(2.0, Number(tradeIn.conditionMultipliers.GOOD) || 0.95)),
        FAIR: Math.max(0.2, Math.min(2.0, Number(tradeIn.conditionMultipliers.FAIR) || 0.78)),
        POOR: Math.max(0.2, Math.min(2.0, Number(tradeIn.conditionMultipliers.POOR) || 0.58)),
      },
      cpuBase: {
        macM4: Math.max(0, Math.round(Number(tradeIn.cpuBase.macM4) || 0)),
        macM3: Math.max(0, Math.round(Number(tradeIn.cpuBase.macM3) || 0)),
        macM2: Math.max(0, Math.round(Number(tradeIn.cpuBase.macM2) || 0)),
        macM1: Math.max(0, Math.round(Number(tradeIn.cpuBase.macM1) || 0)),
        i9: Math.max(0, Math.round(Number(tradeIn.cpuBase.i9) || 0)),
        i7: Math.max(0, Math.round(Number(tradeIn.cpuBase.i7) || 0)),
        i5: Math.max(0, Math.round(Number(tradeIn.cpuBase.i5) || 0)),
        i3: Math.max(0, Math.round(Number(tradeIn.cpuBase.i3) || 0)),
        defaultBase: Math.max(0, Math.round(Number(tradeIn.cpuBase.defaultBase) || 0)),
      },
      gpuBonus: {
        rtx5080_4080: Math.max(0, Math.round(Number(tradeIn.gpuBonus.rtx5080_4080) || 0)),
        rtx5070_4070: Math.max(0, Math.round(Number(tradeIn.gpuBonus.rtx5070_4070) || 0)),
        rtx5060_4060: Math.max(0, Math.round(Number(tradeIn.gpuBonus.rtx5060_4060) || 0)),
        rtx5050_4050: Math.max(0, Math.round(Number(tradeIn.gpuBonus.rtx5050_4050) || 0)),
        rtx3050_2060: Math.max(0, Math.round(Number(tradeIn.gpuBonus.rtx3050_2060) || 0)),
        gtx1650_2050: Math.max(0, Math.round(Number(tradeIn.gpuBonus.gtx1650_2050) || 0)),
        gamingLineBonus: Math.max(0, Math.round(Number(tradeIn.gpuBonus.gamingLineBonus) || 0)),
      },
      adjustments: {
        fullboxBonus: Math.max(0, Math.round(Number(tradeIn.adjustments.fullboxBonus) || 0)),
        replacementChargerDeduction: Math.max(
          0,
          Math.round(Number(tradeIn.adjustments.replacementChargerDeduction) || 0)
        ),
        noChargerDeduction: Math.max(
          0,
          Math.round(Number(tradeIn.adjustments.noChargerDeduction) || 0)
        ),
        brokenScreenDeduction: Math.max(
          0,
          Math.round(Number(tradeIn.adjustments.brokenScreenDeduction) || 0)
        ),
        badBatteryDeduction: Math.max(
          0,
          Math.round(Number(tradeIn.adjustments.badBatteryDeduction) || 0)
        ),
      },
    };

    const upgradePricingJson = JSON.stringify(cleanedGroups);
    const warrantyPolicyJson = JSON.stringify(cleanedWarranty);
    const installmentConfigJson = JSON.stringify(cleanedInstallment);
    const configAdvisorJson = JSON.stringify(cleanedAdvisor);
    const tradeInPricingJson = JSON.stringify(cleanedTradeIn);

    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          upgradePricingJson,
          warrantyPolicyJson,
          installmentConfigJson,
          configAdvisorJson,
          tradeInPricingJson,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Lưu cấu hình Bảng giá & Công cụ thất bại.");
        return;
      }
      setGroups(cleanedGroups);
      setWarranty(cleanedWarranty);
      setInstallment(cleanedInstallment);
      setDownPercentInput(cleanedInstallment.downPercentOptions.join(", "));
      setAdvisor(cleanedAdvisor);
      setTradeIn(cleanedTradeIn);
      onSaved?.({
        upgradePricingJson,
        warrantyPolicyJson,
        installmentConfigJson,
        configAdvisorJson,
        tradeInPricingJson,
      });
      notify("ok", "Đã lưu toàn bộ cấu hình Bảng giá, Bảo hành & Công cụ lên website!");
    } catch {
      notify("err", "Lỗi kết nối máy chủ khi lưu cấu hình.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (subTab === "upgrade") {
      setGroups(DEFAULT_UPGRADE_GROUPS);
      notify("ok", "Đã nạp lại Bảng giá nâng cấp mặc định. Bấm Lưu để áp dụng.");
    } else if (subTab === "warranty") {
      setWarranty(DEFAULT_WARRANTY_POLICY);
      notify("ok", "Đã nạp lại Chính sách bảo hành mặc định. Bấm Lưu để áp dụng.");
    } else if (subTab === "installment") {
      setInstallment(DEFAULT_INSTALLMENT_CONFIG);
      setDownPercentInput(DEFAULT_INSTALLMENT_CONFIG.downPercentOptions.join(", "));
      notify("ok", "Đã nạp lại cấu hình Trả góp mặc định. Bấm Lưu để áp dụng.");
    } else if (subTab === "advisor") {
      setAdvisor(DEFAULT_CONFIG_ADVISOR);
      notify("ok", "Đã nạp lại danh sách Game/App & Ngân sách mặc định. Bấm Lưu để áp dụng.");
    } else {
      setTradeIn(DEFAULT_TRADE_IN_PRICING);
      notify("ok", "Đã nạp lại Hệ số Thu cũ mặc định. Bấm Lưu để áp dụng.");
    }
  };

  const inputClass =
    "w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)] transition-colors";

  const activeMeta = SUBTAB_META[subTab];

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <Wrench className="h-5 w-5 text-[var(--cyan)]" />
            Quản Lý Bảng Giá, Bảo Hành &amp; Công Cụ Khách Hàng
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Chỉnh sửa trực quan nội dung và thông số tính toán cho{" "}
            <code className="text-[var(--cyan)]">/bang-gia-nang-cap</code>,{" "}
            <code className="text-[var(--cyan)]">/chinh-sach-bao-hanh</code>,{" "}
            <code className="text-[var(--cyan)]">/tra-gop</code>,{" "}
            <code className="text-[var(--cyan)]">/tu-van-cau-hinh</code> và{" "}
            <code className="text-[var(--cyan)]">/thu-cu-doi-moi</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={activeMeta.previewHref}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-2 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {activeMeta.previewLabel}
          </Link>

          <button
            type="button"
            onClick={handleResetDefaults}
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
            {saving ? "Đang lưu..." : "Lưu Thay Đổi"}
          </button>
        </div>
      </div>

      {/* Sub-tab Switcher */}
      <div className="flex flex-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1 gap-1">
        <button
          type="button"
          onClick={() => setSubTab("upgrade")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-hud text-xs font-bold transition-colors cursor-pointer ${
            subTab === "upgrade"
              ? "bg-cyan-500/20 text-[var(--cyan)] border border-cyan-400/40"
              : "text-[var(--muted)] hover:text-[var(--text)]"
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          Bảng giá nâng cấp ({groups.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("warranty")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-hud text-xs font-bold transition-colors cursor-pointer ${
            subTab === "warranty"
              ? "bg-amber-500/20 text-[var(--amber)] border border-amber-400/40"
              : "text-[var(--muted)] hover:text-[var(--text)]"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Bảo hành &amp; FAQ
        </button>
        <button
          type="button"
          onClick={() => setSubTab("installment")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-hud text-xs font-bold transition-colors cursor-pointer ${
            subTab === "installment"
              ? "bg-cyan-500/20 text-[var(--cyan)] border border-cyan-400/40"
              : "text-[var(--muted)] hover:text-[var(--text)]"
          }`}
        >
          <CreditCard className="h-3.5 w-3.5" />
          Ước tính trả góp ({installment.tenors.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("advisor")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-hud text-xs font-bold transition-colors cursor-pointer ${
            subTab === "advisor"
              ? "bg-amber-500/20 text-[var(--amber)] border border-amber-400/40"
              : "text-[var(--muted)] hover:text-[var(--text)]"
          }`}
        >
          <Wand2 className="h-3.5 w-3.5" />
          Tư vấn Game/App ({advisor.workloads.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("tradein")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-hud text-xs font-bold transition-colors cursor-pointer ${
            subTab === "tradein"
              ? "bg-emerald-500/20 text-[var(--teal)] border border-emerald-400/40"
              : "text-[var(--muted)] hover:text-[var(--text)]"
          }`}
        >
          <Repeat className="h-3.5 w-3.5" />
          Hệ số Thu cũ
        </button>
      </div>

      {/* SUB-TAB 1: VISUAL UPGRADE PRICING EDITOR */}
      {subTab === "upgrade" && (
        <div className="space-y-4">
          {groups.map((group, gIdx) => {
            const GroupIcon =
              group.iconKey === "cpu"
                ? Cpu
                : group.iconKey === "ssd"
                ? HardDrive
                : Wrench;

            return (
              <div
                key={gIdx}
                className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex flex-wrap items-center gap-2.5 border-b border-[var(--border)] pb-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--cyan-border)] bg-[var(--cyan-soft)] text-[var(--cyan)]">
                    <GroupIcon className="h-4 w-4" />
                  </span>

                  <div className="flex-1 min-w-[220px]">
                    <input
                      type="text"
                      value={group.title}
                      onChange={(e) =>
                        updateGroup(gIdx, { title: e.target.value })
                      }
                      placeholder="Tên nhóm dịch vụ (vd: Nâng cấp RAM Laptop...)"
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-sm font-bold text-[var(--amber)] outline-none focus:border-[var(--cyan)]"
                    />
                  </div>

                  <select
                    value={group.iconKey}
                    onChange={(e) =>
                      updateGroup(gIdx, {
                        iconKey: e.target.value as UpgradePriceGroup["iconKey"],
                      })
                    }
                    aria-label="Biểu tượng nhóm"
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 font-hud text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)]"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        Icon: {opt.label}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={gIdx === 0}
                      onClick={() => setGroups((prev) => moveInArray(prev, gIdx, -1))}
                      title="Đưa nhóm lên"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={gIdx === groups.length - 1}
                      onClick={() => setGroups((prev) => moveInArray(prev, gIdx, 1))}
                      title="Đưa nhóm xuống"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeGroup(gIdx)}
                      title="Xóa nhóm này"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 text-[var(--red)] hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="hidden lg:grid lg:grid-cols-12 gap-2 px-1 font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    <div className="col-span-4">Hạng mục linh kiện / Dịch vụ</div>
                    <div className="col-span-2">Giá tham khảo</div>
                    <div className="col-span-2">Bảo hành</div>
                    <div className="col-span-3">Ghi chú</div>
                    <div className="col-span-1 text-right">Thao tác</div>
                  </div>

                  {group.items.map((item, iIdx) => (
                    <div
                      key={iIdx}
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 items-center rounded-xl border border-[var(--border)]/70 bg-[var(--surface)]/50 p-2"
                    >
                      <div className="lg:col-span-4">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) =>
                            updateItem(gIdx, iIdx, { name: e.target.value })
                          }
                          placeholder="vd: RAM DDR4 16GB Bus 3200MHz"
                          className={`${inputClass} font-semibold`}
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <input
                          type="text"
                          value={item.price}
                          onChange={(e) =>
                            updateItem(gIdx, iIdx, { price: e.target.value })
                          }
                          placeholder="vd: 850.000đ – 990.000đ"
                          className={`${inputClass} font-hud font-bold text-[var(--amber)]`}
                        />
                      </div>
                      <div className="lg:col-span-2">
                        <input
                          type="text"
                          value={item.warranty}
                          onChange={(e) =>
                            updateItem(gIdx, iIdx, { warranty: e.target.value })
                          }
                          placeholder="vd: BH 12 tháng"
                          className={`${inputClass} text-[var(--teal)]`}
                        />
                      </div>
                      <div className="lg:col-span-3">
                        <input
                          type="text"
                          value={item.note}
                          onChange={(e) =>
                            updateItem(gIdx, iIdx, { note: e.target.value })
                          }
                          placeholder="vd: Miễn phí công lắp"
                          className={inputClass}
                        />
                      </div>
                      <div className="lg:col-span-1 flex items-center justify-end gap-1">
                        <button
                          type="button"
                          disabled={iIdx === 0}
                          onClick={() => moveItemInGroup(gIdx, iIdx, -1)}
                          title="Lên"
                          className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={iIdx === group.items.length - 1}
                          onClick={() => moveItemInGroup(gIdx, iIdx, 1)}
                          title="Xuống"
                          className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(gIdx, iIdx)}
                          title="Xóa dòng"
                          className="flex h-7 w-7 items-center justify-center rounded border border-rose-500/35 text-[var(--red)] hover:bg-rose-500/15 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => addItemToGroup(gIdx)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/10 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm hạng mục vào nhóm này
                  </button>
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={addGroup}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/12 px-4 py-2.5 font-hud text-xs font-bold text-[var(--teal)] hover:bg-emerald-500/20 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Thêm nhóm dịch vụ mới
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs font-bold uppercase disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? "Đang lưu..." : activeMeta.saveLabel}
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: VISUAL WARRANTY POLICY & FAQ EDITOR */}
      {subTab === "warranty" && (
        <div className="space-y-4">
          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-4">
            <h3 className="font-hud text-sm font-bold uppercase text-[var(--amber)] border-b hairline-border pb-2">
              1. Giới thiệu &amp; 3 Cam kết bảo hành chính
            </h3>

            <div>
              <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                Đoạn giới thiệu đầu trang
              </label>
              <textarea
                rows={2}
                value={warranty.intro}
                onChange={(e) =>
                  setWarranty((prev) => ({ ...prev, intro: e.target.value }))
                }
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/60 p-3 space-y-2">
                <label className="block font-hud text-[11px] font-bold text-[var(--cyan)]">
                  Cột 1: Bao test
                </label>
                <input
                  type="text"
                  value={warranty.testDaysTitle}
                  onChange={(e) =>
                    setWarranty((prev) => ({
                      ...prev,
                      testDaysTitle: e.target.value,
                    }))
                  }
                  className={`${inputClass} font-bold`}
                />
                <textarea
                  rows={3}
                  value={warranty.testDaysDesc}
                  onChange={(e) =>
                    setWarranty((prev) => ({
                      ...prev,
                      testDaysDesc: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/60 p-3 space-y-2">
                <label className="block font-hud text-[11px] font-bold text-[var(--amber)]">
                  Cột 2: Phần cứng
                </label>
                <input
                  type="text"
                  value={warranty.hardwareTitle}
                  onChange={(e) =>
                    setWarranty((prev) => ({
                      ...prev,
                      hardwareTitle: e.target.value,
                    }))
                  }
                  className={`${inputClass} font-bold`}
                />
                <textarea
                  rows={3}
                  value={warranty.hardwareDesc}
                  onChange={(e) =>
                    setWarranty((prev) => ({
                      ...prev,
                      hardwareDesc: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/60 p-3 space-y-2">
                <label className="block font-hud text-[11px] font-bold text-[var(--teal)]">
                  Cột 3: Phần mềm &amp; Vệ sinh
                </label>
                <input
                  type="text"
                  value={warranty.softwareTitle}
                  onChange={(e) =>
                    setWarranty((prev) => ({
                      ...prev,
                      softwareTitle: e.target.value,
                    }))
                  }
                  className={`${inputClass} font-bold`}
                />
                <textarea
                  rows={3}
                  value={warranty.softwareDesc}
                  onChange={(e) =>
                    setWarranty((prev) => ({
                      ...prev,
                      softwareDesc: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b hairline-border pb-2">
              <h3 className="font-hud text-sm font-bold uppercase text-[var(--cyan)]">
                2. Điều kiện bảo hành ({warranty.conditions.length} mục)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setWarranty((prev) => ({
                    ...prev,
                    conditions: [...prev.conditions, ""],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/10 px-2.5 py-1 font-hud text-xs font-bold text-[var(--cyan)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm điều kiện
              </button>
            </div>
            <div className="space-y-2">
              {warranty.conditions.map((cond, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <textarea
                    rows={2}
                    value={cond}
                    onChange={(e) =>
                      setWarranty((prev) => ({
                        ...prev,
                        conditions: prev.conditions.map((c, i) =>
                          i === idx ? e.target.value : c
                        ),
                      }))
                    }
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setWarranty((prev) => ({
                        ...prev,
                        conditions: prev.conditions.filter((_, i) => i !== idx),
                      }))
                    }
                    title="Xóa điều kiện"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/35 text-[var(--red)] hover:bg-rose-500/15 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b hairline-border pb-2">
              <h3 className="font-hud text-sm font-bold uppercase text-[var(--amber)] flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4 text-[var(--cyan)]" />
                3. Câu hỏi thường gặp ({warranty.faqs.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setWarranty((prev) => ({
                    ...prev,
                    faqs: [...prev.faqs, { question: "", answer: "" }],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/10 px-2.5 py-1 font-hud text-xs font-bold text-[var(--teal)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm câu hỏi
              </button>
            </div>
            <div className="space-y-2.5">
              {warranty.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/55 p-3 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) =>
                        setWarranty((prev) => ({
                          ...prev,
                          faqs: prev.faqs.map((f, i) =>
                            i === idx ? { ...f, question: e.target.value } : f
                          ),
                        }))
                      }
                      placeholder="Câu hỏi..."
                      className={`${inputClass} font-bold`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setWarranty((prev) => ({
                          ...prev,
                          faqs: prev.faqs.filter((_, i) => i !== idx),
                        }))
                      }
                      title="Xóa câu hỏi"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/35 text-[var(--red)] hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) =>
                      setWarranty((prev) => ({
                        ...prev,
                        faqs: prev.faqs.map((f, i) =>
                          i === idx ? { ...f, answer: e.target.value } : f
                        ),
                      }))
                    }
                    placeholder="Câu trả lời..."
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs font-bold uppercase disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? "Đang lưu..." : activeMeta.saveLabel}
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: INSTALLMENT CALCULATOR CONFIG (/tra-gop) */}
      {subTab === "installment" && (
        <div className="space-y-4">
          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-4">
            <h3 className="font-hud text-sm font-bold uppercase text-[var(--cyan)] border-b hairline-border pb-2">
              1. Thông số chung trang Ước tính trả góp (/tra-gop)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Mô tả ngắn đầu trang
                </label>
                <textarea
                  rows={2}
                  value={installment.subtitle}
                  onChange={(e) =>
                    setInstallment((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Thông tin ngân hàng / đối tác hỗ trợ
                </label>
                <textarea
                  rows={2}
                  value={installment.partnersText}
                  onChange={(e) =>
                    setInstallment((prev) => ({
                      ...prev,
                      partnersText: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Giá trượt tối thiểu (VNĐ)
                </label>
                <input
                  type="number"
                  step={500_000}
                  value={installment.minPrice}
                  onChange={(e) =>
                    setInstallment((prev) => ({
                      ...prev,
                      minPrice: Number(e.target.value) || 0,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Giá trượt tối đa (VNĐ)
                </label>
                <input
                  type="number"
                  step={500_000}
                  value={installment.maxPrice}
                  onChange={(e) =>
                    setInstallment((prev) => ({
                      ...prev,
                      maxPrice: Number(e.target.value) || 0,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  % Trả trước mặc định
                </label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={installment.defaultDownPercent}
                  onChange={(e) =>
                    setInstallment((prev) => ({
                      ...prev,
                      defaultDownPercent: Number(e.target.value) || 0,
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                  Các mốc % trả trước (ngăn dấu phẩy)
                </label>
                <input
                  type="text"
                  value={downPercentInput}
                  onChange={(e) => setDownPercentInput(e.target.value)}
                  placeholder="0, 10, 20, 30, 40, 50"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b hairline-border pb-2">
              <h3 className="font-hud text-sm font-bold uppercase text-[var(--amber)]">
                2. Các kỳ hạn góp, phí chuyển đổi &amp; lãi suất
              </h3>
              <button
                type="button"
                onClick={() =>
                  setInstallment((prev) => ({
                    ...prev,
                    tenors: [
                      ...prev.tenors,
                      { months: 18, feePercent: 0, monthlyRatePercent: 0 },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/10 px-2.5 py-1 font-hud text-xs font-bold text-[var(--cyan)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm kỳ hạn
              </button>
            </div>

            <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-1 font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
              <div className="col-span-3">Kỳ hạn (tháng)</div>
              <div className="col-span-4">Phí chuyển đổi 1 lần (%)</div>
              <div className="col-span-4">Lãi suất hàng tháng (%)</div>
              <div className="col-span-1 text-right">Xóa</div>
            </div>

            <div className="space-y-2">
              {installment.tenors.map((tenor, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-[var(--border)]/70 bg-[var(--surface)]/50 p-2"
                >
                  <div className="sm:col-span-3">
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={tenor.months}
                      onChange={(e) =>
                        updateTenor(idx, { months: Number(e.target.value) || 3 })
                      }
                      className={`${inputClass} font-bold text-[var(--amber)]`}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={50}
                      value={tenor.feePercent}
                      onChange={(e) =>
                        updateTenor(idx, {
                          feePercent: Number(e.target.value) || 0,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      max={20}
                      value={tenor.monthlyRatePercent}
                      onChange={(e) =>
                        updateTenor(idx, {
                          monthlyRatePercent: Number(e.target.value) || 0,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setInstallment((prev) => ({
                          ...prev,
                          tenors: prev.tenors.filter((_, i) => i !== idx),
                        }))
                      }
                      title="Xóa kỳ hạn"
                      className="flex h-7 w-7 items-center justify-center rounded border border-rose-500/35 text-[var(--red)] hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b hairline-border pb-2">
              <h3 className="font-hud text-sm font-bold uppercase text-[var(--teal)]">
                3. Lưu ý hiển thị dưới bảng kết quả ({installment.notes.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setInstallment((prev) => ({
                    ...prev,
                    notes: [...prev.notes, ""],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/10 px-2.5 py-1 font-hud text-xs font-bold text-[var(--teal)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm lưu ý
              </button>
            </div>
            <div className="space-y-2">
              {installment.notes.map((note, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={note}
                    onChange={(e) =>
                      setInstallment((prev) => ({
                        ...prev,
                        notes: prev.notes.map((n, i) =>
                          i === idx ? e.target.value : n
                        ),
                      }))
                    }
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setInstallment((prev) => ({
                        ...prev,
                        notes: prev.notes.filter((_, i) => i !== idx),
                      }))
                    }
                    title="Xóa lưu ý"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/35 text-[var(--red)] hover:bg-rose-500/15 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs font-bold uppercase disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? "Đang lưu..." : activeMeta.saveLabel}
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: CONFIG ADVISOR (/tu-van-cau-hinh) */}
      {subTab === "advisor" && (
        <div className="space-y-4">
          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b hairline-border pb-2">
              <h3 className="font-hud text-sm font-bold uppercase text-[var(--cyan)]">
                1. Danh sách Game &amp; Phần mềm khách chọn ({advisor.workloads.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setAdvisor((prev) => ({
                    ...prev,
                    workloads: [
                      ...prev.workloads,
                      {
                        id: `wl-${Date.now()}`,
                        label: "Tên Game / Phần mềm mới",
                        group: "game",
                        minRam: 16,
                        needsDedicatedGpu: true,
                        needsHighGpu: false,
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/10 px-2.5 py-1 font-hud text-xs font-bold text-[var(--cyan)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm nhu cầu
              </button>
            </div>

            <div className="hidden lg:grid lg:grid-cols-12 gap-2 px-1 font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
              <div className="col-span-4">Tên Game / Phần mềm</div>
              <div className="col-span-2">Nhóm</div>
              <div className="col-span-1">RAM min</div>
              <div className="col-span-3">Yêu cầu Card đồ họa</div>
              <div className="col-span-2 text-right">Thao tác</div>
            </div>

            <div className="space-y-2">
              {advisor.workloads.map((wl, idx) => (
                <div
                  key={wl.id || idx}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 items-center rounded-xl border border-[var(--border)]/70 bg-[var(--surface)]/50 p-2"
                >
                  <div className="lg:col-span-4">
                    <input
                      type="text"
                      value={wl.label}
                      onChange={(e) =>
                        updateWorkload(idx, { label: e.target.value })
                      }
                      className={`${inputClass} font-semibold`}
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <select
                      value={wl.group}
                      onChange={(e) =>
                        updateWorkload(idx, {
                          group: e.target.value as "game" | "software",
                        })
                      }
                      className={inputClass}
                    >
                      <option value="game">Game</option>
                      <option value="software">Phần mềm</option>
                    </select>
                  </div>
                  <div className="lg:col-span-1">
                    <select
                      value={wl.minRam}
                      onChange={(e) =>
                        updateWorkload(idx, { minRam: Number(e.target.value) })
                      }
                      className={inputClass}
                    >
                      <option value={8}>8GB</option>
                      <option value={16}>16GB</option>
                      <option value={32}>32GB</option>
                    </select>
                  </div>
                  <div className="lg:col-span-3 flex flex-wrap items-center gap-3 text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wl.needsDedicatedGpu}
                        onChange={(e) =>
                          updateWorkload(idx, {
                            needsDedicatedGpu: e.target.checked,
                          })
                        }
                        className="accent-cyan-400"
                      />
                      <span>Card rời</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wl.needsHighGpu}
                        onChange={(e) =>
                          updateWorkload(idx, {
                            needsHighGpu: e.target.checked,
                            needsDedicatedGpu: e.target.checked
                              ? true
                              : wl.needsDedicatedGpu,
                          })
                        }
                        className="accent-amber-400"
                      />
                      <span>GPU cao (RTX)</span>
                    </label>
                  </div>
                  <div className="lg:col-span-2 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        setAdvisor((prev) => ({
                          ...prev,
                          workloads: moveInArray(prev.workloads, idx, -1),
                        }))
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === advisor.workloads.length - 1}
                      onClick={() =>
                        setAdvisor((prev) => ({
                          ...prev,
                          workloads: moveInArray(prev.workloads, idx, 1),
                        }))
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAdvisor((prev) => ({
                          ...prev,
                          workloads: prev.workloads.filter((_, i) => i !== idx),
                        }))
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-rose-500/35 text-[var(--red)] hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b hairline-border pb-2">
              <h3 className="font-hud text-sm font-bold uppercase text-[var(--amber)]">
                2. Các khoảng ngân sách lọc nhanh ({advisor.budgets.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setAdvisor((prev) => ({
                    ...prev,
                    budgets: [
                      ...prev.budgets,
                      {
                        id: `bg-${Date.now()}`,
                        label: "25 – 35 triệu",
                        min: 25_000_000,
                        max: 35_000_000,
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/10 px-2.5 py-1 font-hud text-xs font-bold text-[var(--amber)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm mức ngân sách
              </button>
            </div>

            <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-1 font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
              <div className="col-span-4">Nhãn hiển thị</div>
              <div className="col-span-3">Từ mức giá (VNĐ)</div>
              <div className="col-span-3">Đến mức giá (trống = Không giới hạn)</div>
              <div className="col-span-2 text-right">Thao tác</div>
            </div>

            <div className="space-y-2">
              {advisor.budgets.map((bg, idx) => (
                <div
                  key={bg.id || idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-[var(--border)]/70 bg-[var(--surface)]/50 p-2"
                >
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      value={bg.label}
                      onChange={(e) =>
                        updateBudget(idx, { label: e.target.value })
                      }
                      className={`${inputClass} font-semibold`}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="number"
                      step={500_000}
                      min={0}
                      value={bg.min}
                      onChange={(e) =>
                        updateBudget(idx, { min: Number(e.target.value) || 0 })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="number"
                      step={500_000}
                      min={0}
                      value={bg.max ?? ""}
                      placeholder="Không giới hạn"
                      onChange={(e) =>
                        updateBudget(idx, {
                          max: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        setAdvisor((prev) => ({
                          ...prev,
                          budgets: moveInArray(prev.budgets, idx, -1),
                        }))
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === advisor.budgets.length - 1}
                      onClick={() =>
                        setAdvisor((prev) => ({
                          ...prev,
                          budgets: moveInArray(prev.budgets, idx, 1),
                        }))
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] text-[var(--muted)] hover:text-[var(--cyan)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAdvisor((prev) => ({
                          ...prev,
                          budgets: prev.budgets.filter((_, i) => i !== idx),
                        }))
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-rose-500/35 text-[var(--red)] hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs font-bold uppercase disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? "Đang lưu..." : activeMeta.saveLabel}
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: TRADE-IN PRICING MULTIPLIERS (/thu-cu-doi-moi) */}
      {subTab === "tradein" && (
        <div className="space-y-4">
          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-4">
            <h3 className="font-hud text-sm font-bold uppercase text-[var(--teal)] border-b hairline-border pb-2">
              1. Hệ số thị trường tổng &amp; Hệ số theo ngoại hình máy
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Áp dụng đồng nhất cho cả khung ước tính trực tiếp trên{" "}
              <code className="text-[var(--cyan)]">/thu-cu-doi-moi</code> và giá lưu vào hệ thống khi khách gửi yêu cầu.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="mb-1 block font-hud text-xs font-bold text-[var(--amber)]">
                  Hệ số thị trường tổng
                </label>
                <input
                  type="number"
                  step={0.05}
                  min={0.5}
                  max={2.5}
                  value={tradeIn.globalMultiplier}
                  onChange={(e) =>
                    setTradeIn((prev) => ({
                      ...prev,
                      globalMultiplier: Number(e.target.value) || 1.0,
                    }))
                  }
                  className={`${inputClass} font-bold text-[var(--amber)]`}
                />
                <span className="text-[10.5px] text-[var(--muted)]">
                  1.0 = chuẩn, 1.05 = tăng 5% toàn bộ
                </span>
              </div>
              {(
                [
                  ["EXCELLENT", "Đẹp 99% (Like New)"],
                  ["GOOD", "Khá đẹp 95–98%"],
                  ["FAIR", "Trầy xước / hao mòn"],
                  ["POOR", "Cấn móp / cần sửa"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    {label}
                  </label>
                  <input
                    type="number"
                    step={0.02}
                    min={0.2}
                    max={2.0}
                    value={tradeIn.conditionMultipliers[key]}
                    onChange={(e) =>
                      setTradeIn((prev) => ({
                        ...prev,
                        conditionMultipliers: {
                          ...prev.conditionMultipliers,
                          [key]: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
            <h3 className="font-hud text-sm font-bold uppercase text-[var(--cyan)] border-b hairline-border pb-2">
              2. Khung giá nền theo CPU (VNĐ)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(
                [
                  ["macM4", "Apple Silicon M4"],
                  ["macM3", "Apple Silicon M3"],
                  ["macM2", "Apple Silicon M2"],
                  ["macM1", "Apple Silicon M1"],
                  ["i9", "Core i9 / Ryzen 9 / Ultra 9"],
                  ["i7", "Core i7 / Ryzen 7 / Ultra 7"],
                  ["i5", "Core i5 / Ryzen 5 / Ultra 5"],
                  ["i3", "Core i3 / Ryzen 3"],
                  ["defaultBase", "CPU khác (mặc định)"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    {label}
                  </label>
                  <input
                    type="number"
                    step={500_000}
                    min={0}
                    value={tradeIn.cpuBase[key]}
                    onChange={(e) =>
                      setTradeIn((prev) => ({
                        ...prev,
                        cpuBase: {
                          ...prev.cpuBase,
                          [key]: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
            <h3 className="font-hud text-sm font-bold uppercase text-[var(--amber)] border-b hairline-border pb-2">
              3. Cộng giá theo Card đồ họa rời &amp; Dòng Gaming (VNĐ)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  ["rtx5080_4080", "RTX 4080 / 4090 / 5080 / 5090"],
                  ["rtx5070_4070", "RTX 3070 / 4070 / 5070"],
                  ["rtx5060_4060", "RTX 3060 / 4060 / 5060"],
                  ["rtx5050_4050", "RTX 4050 / 5050"],
                  ["rtx3050_2060", "RTX 3050 / 2060"],
                  ["gtx1650_2050", "GTX 1650 / 1660 / RTX 2050"],
                  ["gamingLineBonus", "Cộng thêm dòng Gaming / Pro"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    {label}
                  </label>
                  <input
                    type="number"
                    step={100_000}
                    min={0}
                    value={tradeIn.gpuBonus[key]}
                    onChange={(e) =>
                      setTradeIn((prev) => ({
                        ...prev,
                        gpuBonus: {
                          ...prev.gpuBonus,
                          [key]: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
            <h3 className="font-hud text-sm font-bold uppercase text-[var(--cyan)] border-b hairline-border pb-2">
              4. Cộng thưởng Fullbox &amp; Khấu trừ lỗi linh kiện (VNĐ)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(
                [
                  ["fullboxBonus", "+ Cộng máy Fullbox"],
                  ["replacementChargerDeduction", "- Trừ sạc lô / thay thế"],
                  ["noChargerDeduction", "- Trừ thiếu sạc"],
                  ["brokenScreenDeduction", "- Trừ màn sọc / đốm / liệt"],
                  ["badBatteryDeduction", "- Trừ pin chai nặng"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
                    {label}
                  </label>
                  <input
                    type="number"
                    step={50_000}
                    min={0}
                    value={tradeIn.adjustments[key]}
                    onChange={(e) =>
                      setTradeIn((prev) => ({
                        ...prev,
                        adjustments: {
                          ...prev.adjustments,
                          [key]: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs font-bold uppercase disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? "Đang lưu..." : activeMeta.saveLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
