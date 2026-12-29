"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { SlidersHorizontal, X, RotateCcw } from "lucide-react";

interface CatalogMobileFilterWrapperProps {
  activeFilterCount: number;
  inStockOnly: boolean;
  inStockHref: string;
  clearAllHref: string;
  onToggleInStock?: () => void;
  onClearAll?: () => void;
  children: React.ReactNode;
}

export function CatalogMobileFilterWrapper({
  activeFilterCount,
  inStockOnly,
  inStockHref,
  clearAllHref,
  onToggleInStock,
  onClearAll,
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
          className="liquid-glass-pill-active inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-hud text-xs font-bold"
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
          onClick={(e) => {
            if (onToggleInStock && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
              e.preventDefault();
              onToggleInStock();
            }
          }}
          className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 font-hud text-xs font-bold ${
            inStockOnly
              ? "border border-[var(--teal)] bg-[var(--teal)]/20 text-[var(--teal)]"
              : "liquid-glass-pill text-[var(--text)]"
          }`}
        >
          • Còn hàng
        </Link>

        {activeFilterCount > 0 && (
          <Link
            href={clearAllHref}
            onClick={(e) => {
              if (onClearAll && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                onClearAll();
              }
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-400/45 bg-rose-500/12 px-2.5 py-2 font-hud text-xs font-bold text-[var(--red)]"
          >
            <RotateCcw className="h-3 w-3" /> Xoá lọc
          </Link>
        )}
      </div>

      {/* Desktop full filters */}
      <div className="hidden md:block space-y-3">{children}</div>

      {/* Mobile Slide-Up Liquid Glass Bottom Sheet */}
      {open && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/45 backdrop-blur-sm">
          <div
            className="flex-1"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="liquid-glass-elevated max-h-[84vh] w-full rounded-t-3xl border-b-0 flex flex-col">
            <div className="mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-[var(--border)]" aria-hidden="true" />
            <div className="flex items-center justify-between border-b hairline-border px-4 py-3">
              <div className="font-hud text-sm font-bold text-[var(--cyan)] flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" />
                Bộ lọc Kho Laptop ({activeFilterCount} đang chọn)
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="liquid-glass-pill rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--text)]"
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
            <div className="border-t hairline-border p-3 flex items-center justify-between gap-2">
              {activeFilterCount > 0 ? (
                <Link
                  href={clearAllHref}
                  onClick={(e) => {
                    if (onClearAll && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                      e.preventDefault();
                      onClearAll();
                    }
                    setOpen(false);
                  }}
                  className="rounded-xl border border-rose-400/45 bg-rose-500/10 px-4 py-2 font-hud text-xs font-bold text-[var(--red)]"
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
