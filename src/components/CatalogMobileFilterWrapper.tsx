"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { SlidersHorizontal, X, RotateCcw } from "lucide-react";

interface CatalogMobileFilterWrapperProps {
  activeFilterCount: number;
  totalCount: number;
  inStockOnly: boolean;
  inStockHref: string;
  flashSaleOnly?: boolean;
  flashSaleHref?: string;
  clearAllHref: string;
  quickCategories?: Array<{ id: string; name: string; slug: string; count: number }>;
  activeCat?: string;
  onSelectCategory?: (slug: string) => void;
  onToggleInStock?: () => void;
  onToggleFlashSale?: () => void;
  onClearAll?: () => void;
  children: React.ReactNode;
}

export function CatalogMobileFilterWrapper({
  activeFilterCount,
  totalCount,
  inStockOnly,
  inStockHref,
  flashSaleOnly = false,
  flashSaleHref = "/laptop?flashSale=1",
  clearAllHref,
  quickCategories = [],
  activeCat = "",
  onSelectCategory,
  onToggleInStock,
  onToggleFlashSale,
  onClearAll,
  children,
}: CatalogMobileFilterWrapperProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      {/* Mobile compact bar (< md): Filter trigger + quick swipeable toggles */}
      <div className="md:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="liquid-glass-pill-active inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 font-hud text-xs font-bold"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Bộ lọc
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
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-3 py-2 font-hud text-xs font-bold ${
            inStockOnly
              ? "badge-stock border"
              : "liquid-glass-pill text-[var(--text)]"
          }`}
        >
          • Còn hàng
        </Link>

        <Link
          href={flashSaleHref}
          onClick={(e) => {
            if (onToggleFlashSale && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
              e.preventDefault();
              onToggleFlashSale();
            }
          }}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-3 py-2 font-hud text-xs font-bold ${
            flashSaleOnly
              ? "bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-sm"
              : "liquid-glass-pill text-[var(--text)]"
          }`}
        >
          Flash Sale
        </Link>

        {quickCategories.slice(0, 4).map((cat) => {
          const isSelected = activeCat === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory?.(isSelected ? "" : cat.slug)}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-3 py-2 font-hud text-xs font-semibold ${
                isSelected
                  ? "liquid-glass-pill-gold font-bold"
                  : "liquid-glass-pill text-[var(--muted)]"
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-[10px] opacity-80">({cat.count})</span>
            </button>
          );
        })}

        {activeFilterCount > 0 && (
          <Link
            href={clearAllHref}
            onClick={(e) => {
              if (onClearAll && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                onClearAll();
              }
            }}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-rose-400/45 bg-rose-500/12 px-2.5 py-2 font-hud text-xs font-bold text-[var(--red)]"
          >
            <RotateCcw className="h-3 w-3" /> Xoá lọc
          </Link>
        )}
      </div>

      {/* Desktop full filters */}
      <div className="hidden md:block space-y-2.5">{children}</div>

      {/* Mobile Slide-Up Liquid Glass Bottom Sheet rendered via Portal onto document.body so parent .hud-chamfer / backdrop-filter never traps fixed positioning */}
      {mounted &&
        open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Bộ lọc kho laptop"
            className="md:hidden fixed inset-0 z-[95] flex flex-col justify-end bg-black/55 backdrop-blur-sm"
          >
            <div
              className="flex-1"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div className="liquid-glass-elevated max-h-[82dvh] w-full rounded-t-3xl border-b-0 flex flex-col">
              <div className="mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-[var(--border)]" aria-hidden="true" />
              <div className="flex items-center justify-between border-b hairline-border px-4 py-3">
                <div className="font-hud text-sm font-bold text-[var(--cyan)] flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4" />
                  Bộ lọc Kho Laptop ({activeFilterCount} đang chọn)
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Đóng bộ lọc"
                  className="liquid-glass-pill flex h-10 w-10 items-center justify-center rounded-xl text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="overflow-y-auto p-4 space-y-3.5">
                {children}
              </div>
              <div
                className="border-t hairline-border p-3 flex items-center justify-between gap-2"
                style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
              >
                {activeFilterCount > 0 ? (
                  <Link
                    href={clearAllHref}
                    onClick={(e) => {
                      if (onClearAll && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                        e.preventDefault();
                        onClearAll();
                      }
                    }}
                    className="inline-flex min-h-[42px] items-center rounded-xl border border-rose-400/45 bg-rose-500/10 px-4 py-2 font-hud text-xs font-bold text-[var(--red)]"
                  >
                    Xoá hết ({activeFilterCount})
                  </Link>
                ) : (
                  <span className="text-xs text-[var(--muted)]">Chạm để chọn nhiều điều kiện</span>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="hud-btn-gold hud-chamfer-sm min-h-[42px] px-5 py-2 font-hud text-xs font-bold uppercase"
                >
                  Xem {totalCount} kết quả
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
