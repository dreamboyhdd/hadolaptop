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

  const isLaptopDetail = /^\/laptop\/[^/]+/.test(pathname);
  const isCheckout = pathname.startsWith("/thanh-toan");
  // MobileBottomNav is 60px tall + 22px protruding center Call button (= 82px).
  // Keep CompareFloatingDock cleanly above it (92px) on pages with MobileBottomNav,
  // and above the sticky buy bar (~76px) on laptop detail pages.
  const mobileBottomClass = isCheckout
    ? "bottom-[calc(16px+env(safe-area-inset-bottom))]"
    : isLaptopDetail
    ? "bottom-[calc(82px+env(safe-area-inset-bottom))]"
    : "bottom-[calc(92px+env(safe-area-inset-bottom))]";

  return (
    <div
      className={`fixed ${mobileBottomClass} md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-20px)] max-w-md md:max-w-2xl`}
    >
      <div className="liquid-glass-elevated rounded-2xl border border-[var(--cyan-border)] px-3 py-2 md:px-3.5 md:py-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.45)] flex items-center justify-between gap-2">
        {/* Mobile: compact single-line summary so it never wraps or covers cards */}
        <div className="flex md:hidden items-center gap-2 min-w-0 flex-1">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--cyan-border)] bg-[var(--cyan-soft)] text-[var(--cyan)]">
            <Scale className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="font-hud text-[11px] font-extrabold text-[var(--cyan)]">
              So sánh ({compareItems.length}/3)
            </div>
            <div className="truncate text-[10.5px] text-[var(--muted)]">
              {compareItems.map((i) => i.title).join(" • ")}
            </div>
          </div>
        </div>

        {/* Desktop: full interactive chips */}
        <div className="hidden md:flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
          <span className="inline-flex items-center gap-1 font-hud text-[11px] font-bold text-[var(--cyan)] shrink-0">
            <Scale className="h-3.5 w-3.5" />
            So sánh ({compareItems.length}/3):
          </span>
          {compareItems.map((item) => (
            <span
              key={item.slug}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] text-[var(--text)] max-w-[180px]"
            >
              <span className="truncate font-semibold">{item.title}</span>
              <span className="text-[10px] font-hud font-bold text-[var(--amber)] shrink-0">
                {formatVnd(item.price)}
              </span>
              <button
                type="button"
                onClick={() => removeCompare(item.slug)}
                aria-label={`Bỏ ${item.title}`}
                className="text-[var(--muted)] hover:text-[var(--red)] shrink-0"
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
            aria-label="Xóa danh sách so sánh"
            title="Xóa danh sách so sánh"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--red)] transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <Link
            href={compareHref}
            className="hud-btn-gold hud-chamfer-sm inline-flex h-8 items-center px-3 font-hud text-[11px] font-extrabold uppercase whitespace-nowrap"
          >
            So sánh →
          </Link>
        </div>
      </div>
    </div>
  );
}
