"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BatteryCharging,
  Camera,
  CheckCircle2,
  Circle,
  Cpu,
  Keyboard,
  LayoutGrid,
  Mic,
  Monitor,
  Volume2,
  Wifi,
  XCircle,
} from "lucide-react";
import {
  DIAGNOSTIC_TOOLS,
  loadChecklist,
  updateChecklistItem,
  type DiagnosticChecklistMap,
  type DiagnosticToolId,
  type TestStatus,
} from "@/lib/diagnostics";

const TOOL_ICONS: Record<DiagnosticToolId, React.ComponentType<{ className?: string }>> = {
  "ban-phim": Keyboard,
  "man-hinh": Monitor,
  camera: Camera,
  micro: Mic,
  loa: Volume2,
  pin: BatteryCharging,
  "hieu-nang": Cpu,
  "ket-noi": Wifi,
};

interface DiagnosticShellProps {
  toolId: DiagnosticToolId;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function DiagnosticShell({
  toolId,
  title,
  subtitle,
  children,
}: DiagnosticShellProps) {
  const [checklist, setChecklist] = useState<DiagnosticChecklistMap>({});
  const [note, setNote] = useState("");

  useEffect(() => {
    const sync = () => {
      const data = loadChecklist();
      setChecklist(data);
      setNote(data[toolId]?.note || "");
    };
    sync();
    window.addEventListener("diagnostics:checklist-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("diagnostics:checklist-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, [toolId]);

  const currentStatus: TestStatus = checklist[toolId]?.status || "untested";

  const handleSetStatus = (status: TestStatus) => {
    const updated = updateChecklistItem(toolId, status, note);
    setChecklist(updated);
  };

  const handleNoteChange = (val: string) => {
    setNote(val);
    const updated = updateChecklistItem(toolId, currentStatus, val);
    setChecklist(updated);
  };

  return (
    <div className="space-y-5">
      {/* Quick Tool Switcher Strip */}
      <nav
        aria-label="Chuyển nhanh công cụ kiểm tra laptop"
        className="hud-frame hud-chamfer-sm p-2 flex items-center gap-1.5 overflow-x-auto"
      >
        <Link
          href="/test"
          className="liquid-glass-pill shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-hud text-xs font-bold text-[var(--text)] hover:text-[var(--cyan)] transition-colors"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span>Tổng quan</span>
        </Link>

        <div className="h-5 w-px bg-[var(--border)] shrink-0 mx-0.5" />

        {DIAGNOSTIC_TOOLS.map((tool) => {
          const Icon = TOOL_ICONS[tool.id];
          const isActive = tool.id === toolId;
          const st = checklist[tool.id]?.status || "untested";

          return (
            <Link
              key={tool.id}
              href={tool.href}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-hud text-xs font-semibold transition-all ${
                isActive
                  ? "liquid-glass-pill-active text-[var(--cyan)]"
                  : "liquid-glass-pill text-[var(--text)]/85 hover:text-[var(--cyan)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{tool.shortTitle}</span>
              {st === "pass" && (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              )}
              {st === "fail" && (
                <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Tool Header + Pass/Fail Marking Bar */}
      <section className="hud-frame hud-chamfer p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <Link
              href="/test"
              className="inline-flex items-center gap-1 hover:text-[var(--cyan)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Trung tâm Test Laptop
            </Link>
            <span>/</span>
            <span className="text-[var(--cyan)] font-hud">{title}</span>
          </div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold hud-gradient-text">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] max-w-2xl">
            {subtitle}
          </p>
        </div>

        {/* Checklist Result Control */}
        <div className="liquid-glass rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
          <span className="font-hud text-[11px] uppercase tracking-wider text-[var(--muted)] whitespace-nowrap">
            Kết quả mục này:
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSetStatus("pass")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-hud text-xs font-bold transition-all cursor-pointer ${
                currentStatus === "pass"
                  ? "bg-emerald-500/25 border border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.28)]"
                  : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-emerald-300"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Đạt
            </button>
            <button
              type="button"
              onClick={() => handleSetStatus("fail")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-hud text-xs font-bold transition-all cursor-pointer ${
                currentStatus === "fail"
                  ? "bg-rose-500/25 border border-rose-400 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.28)]"
                  : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-rose-300"
              }`}
            >
              <XCircle className="h-3.5 w-3.5" />
              Có lỗi
            </button>
            {currentStatus !== "untested" && (
              <button
                type="button"
                onClick={() => handleSetStatus("untested")}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] px-2.5 py-1.5 font-hud text-[11px] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                title="Đặt lại trạng thái chưa test"
              >
                <Circle className="h-3 w-3" />
                Xóa
              </button>
            )}
          </div>
          <input
            type="text"
            value={note}
            onChange={(e) => handleNoteChange(e.target.value)}
            placeholder="Ghi chú nhanh (VD: liệt phím F4)..."
            className="w-full sm:w-48 rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-2.5 py-1.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] outline-none focus:border-[var(--cyan)]"
          />
        </div>
      </section>

      {/* Main Tool Workspace */}
      <div>{children}</div>
    </div>
  );
}
