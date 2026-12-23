"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale, Trash2, X } from "lucide-react";
import { useStore } from "./StoreProvider";
import { formatVnd } from "@/lib/format";

export function CompareFloatingDock() {
  const pathname = usePathname() || "/";
  const { compareItems, removeCompare, clearCompare } = useStore();

  if (
    compareItems.length === 0 ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/so-sanh")
  ) {
    return null;
  }

  const compareHref = `/so-sanh?ids=${compareItems.map((i) => i.slug).join(",")}`;

  return (
    <div className="fixed bottom-[68px] md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-2xl">
      <div className="liquid-glass-elevated hud-chamfer-sm border border-cyan-400/50 bg-[var(--surface)]/95 px-3 py-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.45)] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
          <span className="inline-flex items-center gap-1 font-hud text-[11px] font-bold text-[var(--cyan)] shrink-0">
            <Scale className="h-3.5 w-3.5" />
            So sánh ({compareItems.length}/3):
          </span>
          {compareItems.map((item) => (
            <span
              key={item.slug}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] text-[var(--text)] max-w-[170px]"
            >
              <span className="truncate font-semibold">{item.title}</span>
              <span className="hidden sm:inline text-[10px] text-[var(--amber)] shrink-0">
                {formatVnd(item.price)}
              </span>
              <button
                type="button"
                onClick={() => removeCompare(item.slug)}
                aria-label={`Bỏ ${item.title}`}
                className="text-[var(--muted)] hover:text-rose-400 shrink-0"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={clearCompare}
            title="Xóa danh sách so sánh"
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-1.5 text-[var(--muted)] hover:text-rose-400 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <Link
            href={compareHref}
            className="hud-btn-gold hud-chamfer-sm px-3 py-1.5 font-hud text-[11px] font-bold uppercase whitespace-nowrap"
          >
            So sánh ngay →
          </Link>
        </div>
      </div>
    </div>
  );
}
