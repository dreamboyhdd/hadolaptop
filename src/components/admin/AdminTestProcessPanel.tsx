"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  DEFAULT_TEST_PROCESS_CONFIG,
  parseTestProcessConfig,
  type TestPhaseAccentKey,
  type TestPhaseIconKey,
  type TestProcessConfig,
} from "@/lib/test-process-config";

interface AdminTestProcessPanelProps {
  initialTestProcessJson?: string | null;
  notify: (type: "ok" | "err", msg: string) => void;
  onSaved?: (testProcessJson: string) => void;
}

const ICON_OPTIONS: Array<{ value: TestPhaseIconKey; label: string }> = [
  { value: "shield", label: "Khiên bảo vệ" },
  { value: "monitor", label: "Màn hình" },
  { value: "cpu", label: "CPU / Tản nhiệt" },
  { value: "battery", label: "Pin & Cổng" },
  { value: "refresh", label: "Đổi trả 1-1" },
  { value: "wrench", label: "Bảo dưỡng" },
];

const ACCENT_OPTIONS: Array<{ value: TestPhaseAccentKey; label: string }> = [
  { value: "cyan", label: "Xanh Cyan" },
  { value: "amber", label: "Vàng Amber" },
  { value: "purple", label: "Tím Neon" },
  { value: "teal", label: "Xanh Ngọc Teal" },
];

export function AdminTestProcessPanel({
  initialTestProcessJson,
  notify,
  onSaved,
}: AdminTestProcessPanelProps) {
  const [config, setConfig] = useState<TestProcessConfig>(() =>
    parseTestProcessConfig(initialTestProcessJson)
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const serialized = JSON.stringify(config);
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testProcessJson: serialized }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Lưu cấu hình Test 15 bước thất bại");
        return;
      }
      onSaved?.(serialized);
      notify("ok", "Đã lưu nội dung trang Test 15 bước!");
    } catch {
      notify("err", "Lỗi kết nối khi lưu Quy trình Test 15 bước");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    setConfig(DEFAULT_TEST_PROCESS_CONFIG);
    notify("ok", "Đã khôi phục nội dung mặc định (bấm Lưu để áp dụng ra web).");
  };

  const updatePhase = (
    idx: number,
    patch: Partial<TestProcessConfig["phases"][number]>
  ) => {
    setConfig((prev) => ({
      ...prev,
      phases: prev.phases.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    }));
  };

  const updateStep = (
    phaseIdx: number,
    stepIdx: number,
    patch: Partial<TestProcessConfig["phases"][number]["steps"][number]>
  ) => {
    setConfig((prev) => ({
      ...prev,
      phases: prev.phases.map((p, i) =>
        i === phaseIdx
          ? {
              ...p,
              steps: p.steps.map((s, si) => (si === stepIdx ? { ...s, ...patch } : s)),
            }
          : p
      ),
    }));
  };

  const addStep = (phaseIdx: number) => {
    const totalSteps = config.phases.reduce((sum, p) => sum + p.steps.length, 0);
    const nextNum = String(totalSteps + 1).padStart(2, "0");
    setConfig((prev) => ({
      ...prev,
      phases: prev.phases.map((p, i) =>
        i === phaseIdx
          ? {
              ...p,
              steps: [
                ...p.steps,
                { num: nextNum, title: "Bước kiểm tra mới", detail: "" },
              ],
            }
          : p
      ),
    }));
  };

  const removeStep = (phaseIdx: number, stepIdx: number) => {
    setConfig((prev) => ({
      ...prev,
      phases: prev.phases.map((p, i) =>
        i === phaseIdx
          ? { ...p, steps: p.steps.filter((_, si) => si !== stepIdx) }
          : p
      ),
    }));
  };

  const moveStep = (phaseIdx: number, stepIdx: number, dir: -1 | 1) => {
    setConfig((prev) => ({
      ...prev,
      phases: prev.phases.map((p, i) => {
        if (i !== phaseIdx) return p;
        const target = stepIdx + dir;
        if (target < 0 || target >= p.steps.length) return p;
        const nextSteps = [...p.steps];
        [nextSteps[stepIdx], nextSteps[target]] = [
          nextSteps[target],
          nextSteps[stepIdx],
        ];
        return { ...p, steps: nextSteps };
      }),
    }));
  };

  const addPhase = () => {
    setConfig((prev) => ({
      ...prev,
      phases: [
        ...prev.phases,
        {
          phase: `Giai đoạn ${prev.phases.length + 1}`,
          title: "Nhóm kiểm định mới",
          accentKey: "cyan",
          iconKey: "shield",
          steps: [{ num: "01", title: "Bước kiểm tra", detail: "" }],
        },
      ],
    }));
  };

  const removePhase = (phaseIdx: number) => {
    setConfig((prev) => ({
      ...prev,
      phases: prev.phases.filter((_, i) => i !== phaseIdx),
    }));
  };

  const totalStepsCount = config.phases.reduce((sum, p) => sum + p.steps.length, 0);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--teal)]" />
            Quản lý trang Test 15 bước ({config.phases.length} giai đoạn • {totalStepsCount} bước)
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Chỉnh sửa nội dung hiển thị công khai tại{" "}
            <span className="font-hud text-[var(--cyan)]">/quy-trinh-test</span>. Hỗ trợ{" "}
            <code className="text-[var(--amber)]">{"{storeName}"}</code> để tự chèn tên shop.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/quy-trinh-test"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Xem trang Test 15 bước
          </Link>
          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 font-hud text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Khôi phục mặc định
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs uppercase disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Đang lưu..." : "Lưu Quy Trình"}
          </button>
        </div>
      </div>

      {/* 1. Hero & Cam kết đầu trang */}
      <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-4">
        <div className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--amber)]">
          1. Banner giới thiệu & 3 thẻ cam kết nổi bật
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block font-hud text-[11px] text-[var(--muted)]">
              Nhãn badge trên cùng
            </label>
            <input
              type="text"
              value={config.heroBadge}
              onChange={(e) => setConfig({ ...config, heroBadge: e.target.value })}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)]"
            />
          </div>
          <div>
            <label className="mb-1 block font-hud text-[11px] text-[var(--muted)]">
              Tiêu đề chính (H1)
            </label>
            <input
              type="text"
              value={config.heroTitle}
              onChange={(e) => setConfig({ ...config, heroTitle: e.target.value })}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block font-hud text-[11px] text-[var(--muted)]">
              Mô tả ngắn dưới tiêu đề
            </label>
            <textarea
              rows={2}
              value={config.heroSubtitle}
              onChange={(e) => setConfig({ ...config, heroSubtitle: e.target.value })}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {config.highlights.map((hl, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 space-y-2"
            >
              <div className="font-hud text-[10px] font-bold uppercase text-[var(--cyan)]">
                Thẻ cam kết #{idx + 1}
              </div>
              <input
                type="text"
                value={hl.title}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    highlights: prev.highlights.map((item, i) =>
                      i === idx ? { ...item, title: e.target.value } : item
                    ),
                  }))
                }
                placeholder="Tiêu đề cam kết"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)]"
              />
              <input
                type="text"
                value={hl.subtitle}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    highlights: prev.highlights.map((item, i) =>
                      i === idx ? { ...item, subtitle: e.target.value } : item
                    ),
                  }))
                }
                placeholder="Mô tả phụ"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs text-[var(--muted)]"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={hl.iconKey}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      highlights: prev.highlights.map((item, i) =>
                        i === idx
                          ? { ...item, iconKey: e.target.value as TestPhaseIconKey }
                          : item
                      ),
                    }))
                  }
                  className="rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1 text-[11px] text-[var(--text)]"
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <select
                  value={hl.accentKey}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      highlights: prev.highlights.map((item, i) =>
                        i === idx
                          ? { ...item, accentKey: e.target.value as TestPhaseAccentKey }
                          : item
                      ),
                    }))
                  }
                  className="rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2 py-1 text-[11px] text-[var(--text)]"
                >
                  {ACCENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Các Giai Đoạn & Từng Bước Kiểm Định */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--cyan)]">
            2. Chi tiết các giai đoạn & bước kiểm tra
          </div>
          <button
            type="button"
            onClick={addPhase}
            className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20"
          >
            <Plus className="h-3.5 w-3.5" /> Thêm giai đoạn
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {config.phases.map((group, phaseIdx) => (
            <div
              key={phaseIdx}
              className="hud-frame hud-chamfer p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2 border-b hairline-border pb-3">
                <div className="grid flex-1 grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={group.phase}
                    onChange={(e) => updatePhase(phaseIdx, { phase: e.target.value })}
                    placeholder="Nhãn giai đoạn (vd: Giai đoạn 1 • Bước 1 – 4)"
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 font-hud text-xs font-bold text-[var(--cyan)]"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={group.iconKey}
                      onChange={(e) =>
                        updatePhase(phaseIdx, {
                          iconKey: e.target.value as TestPhaseIconKey,
                        })
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5 text-xs text-[var(--text)]"
                    >
                      {ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={group.accentKey}
                      onChange={(e) =>
                        updatePhase(phaseIdx, {
                          accentKey: e.target.value as TestPhaseAccentKey,
                        })
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1.5 text-xs text-[var(--text)]"
                    >
                      {ACCENT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    value={group.title}
                    onChange={(e) => updatePhase(phaseIdx, { title: e.target.value })}
                    placeholder="Tiêu đề nhóm giai đoạn"
                    className="sm:col-span-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-bold text-[var(--text)]"
                  />
                </div>

                {config.phases.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePhase(phaseIdx)}
                    title="Xóa giai đoạn này"
                    className="rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {group.steps.map((step, stepIdx) => (
                  <div
                    key={stepIdx}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={step.num}
                        onChange={(e) =>
                          updateStep(phaseIdx, stepIdx, { num: e.target.value })
                        }
                        className="w-12 rounded-lg border border-cyan-400/40 bg-[var(--input-bg)] px-2 py-1 text-center font-hud text-xs font-extrabold text-[var(--cyan)]"
                      />
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) =>
                          updateStep(phaseIdx, stepIdx, { title: e.target.value })
                        }
                        placeholder="Tên bước kiểm tra"
                        className="flex-1 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-1 text-xs font-bold text-[var(--text)]"
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveStep(phaseIdx, stepIdx, -1)}
                          disabled={stepIdx === 0}
                          className="rounded border border-[var(--border)] p-1 text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveStep(phaseIdx, stepIdx, 1)}
                          disabled={stepIdx === group.steps.length - 1}
                          className="rounded border border-[var(--border)] p-1 text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeStep(phaseIdx, stepIdx)}
                          className="rounded border border-red-500/40 bg-red-500/10 p-1 text-red-400 hover:bg-red-500/20"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={step.detail}
                      onChange={(e) =>
                        updateStep(phaseIdx, stepIdx, { detail: e.target.value })
                      }
                      placeholder="Mô tả chi tiết kỹ thuật thực hiện..."
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs text-[var(--muted)]"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => addStep(phaseIdx)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-cyan-400/40 py-2 font-hud text-xs font-semibold text-[var(--cyan)] hover:bg-cyan-500/10"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm bước vào giai đoạn này
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Hướng dẫn tự test 5 phút & 4. FAQ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--amber)]">
              3. Hướng dẫn khách tự test 5 phút
            </span>
            <button
              type="button"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  codCheckTips: [...prev.codCheckTips, ""],
                }))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/10 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--amber)]"
            >
              <Plus className="h-3 w-3" /> Thêm gạch đầu dòng
            </button>
          </div>
          <input
            type="text"
            value={config.codCheckTitle}
            onChange={(e) => setConfig({ ...config, codCheckTitle: e.target.value })}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-bold text-[var(--text)]"
          />
          <div className="space-y-2">
            {config.codCheckTips.map((tip, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--teal)] mt-2" />
                <textarea
                  rows={2}
                  value={tip}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      codCheckTips: prev.codCheckTips.map((t, i) =>
                        i === idx ? e.target.value : t
                      ),
                    }))
                  }
                  className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs text-[var(--text)]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      codCheckTips: prev.codCheckTips.filter((_, i) => i !== idx),
                    }))
                  }
                  className="rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--cyan)]">
              4. Câu hỏi thường gặp (FAQ & SEO Schema)
            </span>
            <button
              type="button"
              onClick={() =>
                setConfig((prev) => ({
                  ...prev,
                  faqs: [...prev.faqs, { question: "", answer: "" }],
                }))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/10 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--cyan)]"
            >
              <Plus className="h-3 w-3" /> Thêm câu hỏi
            </button>
          </div>
          <input
            type="text"
            value={config.faqTitle}
            onChange={(e) => setConfig({ ...config, faqTitle: e.target.value })}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-bold text-[var(--text)]"
          />
          <div className="space-y-2.5">
            {config.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5 space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        faqs: prev.faqs.map((f, i) =>
                          i === idx ? { ...f, question: e.target.value } : f
                        ),
                      }))
                    }
                    placeholder="Câu hỏi..."
                    className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--text)]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        faqs: prev.faqs.filter((_, i) => i !== idx),
                      }))
                    }
                    className="rounded-lg border border-red-500/40 bg-red-500/10 p-1.5 text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      faqs: prev.faqs.map((f, i) =>
                        i === idx ? { ...f, answer: e.target.value } : f
                      ),
                    }))
                  }
                  placeholder="Câu trả lời..."
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs text-[var(--muted)]"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="hud-btn-gold hud-chamfer-sm inline-flex h-10 items-center justify-center gap-2 px-5 font-hud text-xs font-bold uppercase tracking-wide disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? "Đang lưu..." : "Lưu Toàn Bộ Trang Test 15 Bước"}
        </button>
      </div>
    </div>
  );
}
