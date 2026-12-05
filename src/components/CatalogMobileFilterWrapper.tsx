"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { SlidersHorizontal, X, RotateCcw } from "lucide-react";

interface CatalogMobileFilterWrapperProps {
  activeFilterCount: number;
  inStockOnly: boolean;
  inStockHref: string;
  clearAllHref: string;
  children: React.ReactNode;
}

export function CatalogMobileFilterWrapper({
  activeFilterCount,
  inStockOnly,
  inStockHref,
  clearAllHref,
  children,
}: CatalogMobileFilterWrapperProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      {/* Mobile compact bar (< md) */}
      <div className="md:hidden flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/12 px-3.5 py-2 font-hud text-xs font-bold text-[var(--cyan)]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Bộ lọc nâng cao
          {activeFilterCount > 0 && (
            <span className="ml-0.5 rounded-full bg-[var(--amber)] px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
              {activeFilterCount}
            </span>
          )}
        </button>

        <Link
          href={inStockHref}
          className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 font-hud text-xs font-bold ${
            inStockOnly
              ? "border-[var(--teal)] bg-[var(--teal)]/20 text-[var(--teal)]"
              : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
          }`}
        >
          • Còn hàng
        </Link>

        {activeFilterCount > 0 && (
          <Link
            href={clearAllHref}
            className="inline-flex items-center gap-1 rounded-xl border border-red-400/40 bg-red-500/10 px-2.5 py-2 font-hud text-xs font-bold text-red-300"
          >
            <RotateCcw className="h-3 w-3" /> Xoá lọc
          </Link>
        )}
      </div>

      {/* Desktop full filters */}
      <div className="hidden md:block space-y-3">{children}</div>

      {/* Mobile Slide-Up Filter Drawer */}
      {open && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/75 backdrop-blur-sm">
          <div
            className="flex-1"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="max-h-[82vh] w-full rounded-t-2xl border-t border-cyan-400/45 bg-[var(--surface)] shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <div className="font-hud text-sm font-bold text-[var(--cyan)] flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" />
                Bộ lọc Kho Laptop ({activeFilterCount} đang chọn)
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div
              className="overflow-y-auto p-4 space-y-3"
              onClick={(e) => {
                if ((e.target as HTMLElement).closest("a")) {
                  setOpen(false);
                }
              }}
            >
              {children}
            </div>
            <div className="border-t border-[var(--border)] p-3 flex items-center justify-between gap-2 bg-[var(--surface-2)]">
              {activeFilterCount > 0 ? (
                <Link
                  href={clearAllHref}
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-red-400/40 px-4 py-2 font-hud text-xs font-bold text-red-300"
                >
                  Xoá hết bộ lọc
                </Link>
              ) : (
                <span className="text-xs text-[var(--muted)]">Chọn điều kiện bên trên</span>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="hud-btn-gold hud-chamfer-sm px-5 py-2 font-hud text-xs font-bold uppercase"
              >
                Xem kết quả
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
