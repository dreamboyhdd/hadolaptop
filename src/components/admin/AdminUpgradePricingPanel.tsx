"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cpu,
  ExternalLink,
  HardDrive,
  HelpCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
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

interface AdminUpgradePricingPanelProps {
  initialUpgradePricingJson?: string | null;
  initialWarrantyPolicyJson?: string | null;
  notify: (type: "ok" | "err", msg: string) => void;
  onSaved?: (updated: {
    upgradePricingJson: string;
    warrantyPolicyJson: string;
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

export function AdminUpgradePricingPanel({
  initialUpgradePricingJson,
  initialWarrantyPolicyJson,
  notify,
  onSaved,
}: AdminUpgradePricingPanelProps) {
  const [subTab, setSubTab] = useState<"upgrade" | "warranty">("upgrade");
  const [groups, setGroups] = useState<UpgradePriceGroup[]>(() =>
    parseUpgradeGroupsJson(initialUpgradePricingJson)
  );
  const [warranty, setWarranty] = useState<WarrantyPolicyConfig>(() =>
    parseWarrantyPolicyJson(initialWarrantyPolicyJson)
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
      testDaysTitle: warranty.testDaysTitle.trim() || DEFAULT_WARRANTY_POLICY.testDaysTitle,
      testDaysDesc: warranty.testDaysDesc.trim(),
      hardwareTitle: warranty.hardwareTitle.trim() || DEFAULT_WARRANTY_POLICY.hardwareTitle,
      hardwareDesc: warranty.hardwareDesc.trim(),
      softwareTitle: warranty.softwareTitle.trim() || DEFAULT_WARRANTY_POLICY.softwareTitle,
      softwareDesc: warranty.softwareDesc.trim(),
      conditions: warranty.conditions.map((c) => c.trim()).filter(Boolean),
      faqs: warranty.faqs
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
        .filter((f) => f.question && f.answer),
    };

    const upgradePricingJson = JSON.stringify(cleanedGroups);
    const warrantyPolicyJson = JSON.stringify(cleanedWarranty);

    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          upgradePricingJson,
          warrantyPolicyJson,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Lưu Bảng giá & Bảo hành thất bại.");
        return;
      }
      setGroups(cleanedGroups);
      setWarranty(cleanedWarranty);
      onSaved?.({ upgradePricingJson, warrantyPolicyJson });
      notify("ok", "Đã lưu Bảng giá nâng cấp & Chính sách bảo hành lên website!");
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
    } else {
      setWarranty(DEFAULT_WARRANTY_POLICY);
      notify("ok", "Đã nạp lại Chính sách bảo hành mặc định. Bấm Lưu để áp dụng.");
    }
  };

  const inputClass =
    "w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs text-[var(--text)] outline-none focus:border-[var(--cyan)] transition-colors";

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <Wrench className="h-5 w-5 text-[var(--cyan)]" />
            Quản Lý Bảng Giá Nâng Cấp &amp; Chính Sách Bảo Hành
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Chỉnh sửa trực quan nội dung hiển thị trên trang{" "}
            <code className="text-[var(--cyan)]">/bang-gia-nang-cap</code> và{" "}
            <code className="text-[var(--cyan)]">/chinh-sach-bao-hanh</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={subTab === "upgrade" ? "/bang-gia-nang-cap" : "/chinh-sach-bao-hanh"}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-2 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {subTab === "upgrade" ? "Xem /bang-gia-nang-cap" : "Xem /chinh-sach-bao-hanh"}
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
      <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1 gap-1">
        <button
          type="button"
          onClick={() => setSubTab("upgrade")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-hud text-xs font-bold transition-colors cursor-pointer ${
            subTab === "upgrade"
              ? "bg-cyan-500/20 text-[var(--cyan)] border border-cyan-400/40"
              : "text-[var(--muted)] hover:text-[var(--text)]"
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          Bảng giá nâng cấp ({groups.length} nhóm)
        </button>
        <button
          type="button"
          onClick={() => setSubTab("warranty")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-hud text-xs font-bold transition-colors cursor-pointer ${
            subTab === "warranty"
              ? "bg-amber-500/20 text-[var(--amber)] border border-amber-400/40"
              : "text-[var(--muted)] hover:text-[var(--text)]"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Chính sách bảo hành &amp; FAQ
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
                {/* Group Header Row */}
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

                {/* Items List */}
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
              {saving ? "Đang lưu..." : "Lưu Bảng Giá Nâng Cấp"}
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

          {/* Conditions */}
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

          {/* FAQs */}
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
              {saving ? "Đang lưu..." : "Lưu Chính Sách Bảo Hành"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
