"use client";

import React from "react";
import { Trash2, X } from "lucide-react";

interface BulkSelectionBarProps {
  selectedCount: number;
  itemLabel: string;
  onClear: () => void;
  onBulkDelete: () => void;
  deleting?: boolean;
  extraActions?: React.ReactNode;
}

export function BulkSelectionBar({
  selectedCount,
  itemLabel,
  onClear,
  onBulkDelete,
  deleting = false,
  extraActions,
}: BulkSelectionBarProps) {
  if (selectedCount <= 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-500/10 px-4 py-2.5">
      <div className="flex items-center gap-2 text-xs sm:text-sm">
        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--amber)] px-2 font-hud text-xs font-extrabold text-slate-950">
          {selectedCount}
        </span>
        <span className="font-hud font-semibold text-[var(--text)]">
          Đã chọn <strong className="text-[var(--amber)]">{selectedCount}</strong>{" "}
          {itemLabel}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {extraActions}
        <button
          type="button"
          onClick={onClear}
          disabled={deleting}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-hud text-xs text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-50"
        >
          <X className="h-3.5 w-3.5" />
          Bỏ chọn
        </button>
        <button
          type="button"
          onClick={onBulkDelete}
          disabled={deleting}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/60 bg-[var(--red)]/20 px-3.5 py-1.5 font-hud text-xs font-bold text-[var(--red)] hover:bg-[var(--red)] hover:text-white transition-colors disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {deleting ? "Đang xóa..." : `Xóa đã chọn (${selectedCount})`}
        </button>
      </div>
    </div>
  );
}
