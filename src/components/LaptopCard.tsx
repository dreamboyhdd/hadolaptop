"use client";

import React from "react";
import Link from "next/link";
import {
  Cpu,
  Gamepad2,
  HardDrive,
  Heart,
  Layers,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { SmartMedia } from "./SmartMedia";
import { useStore } from "./StoreProvider";
import { formatVnd } from "@/lib/format";
import {
  getShortCpu,
  getShortGpu,
  getShortRam,
  getShortSsd,
} from "@/lib/laptop-specs";

export interface LaptopCardData {
  id: string;
  title: string;
  slug: string;
  brand: string;
  modelCode: string;
  price: number;
  originalPrice: number | null;
  status: string;
  condition: string;
  warranty?: string;
  badgeText: string;
  cpu: string;
  ram: string;
  ssd: string;
  gpu?: string;
  screen?: string;
  coverImageUrl: string | null;
  placeholderColor: string;
  views: number;
  ordersCount: number;
  category: {
    name: string;
    slug: string;
    badgeLabel: string;
  };
}

export function LaptopCard({ laptop }: { laptop: LaptopCardData }) {
  const { wishlistIds, toggleWishlist, compareItems, toggleCompare } = useStore();
  const isWishlisted = wishlistIds.includes(laptop.id);
  const isCompared = compareItems.some((c) => c.slug === laptop.slug);
  const isSold = laptop.status === "SOLD";
  const hasOriginalPrice = Boolean(
    laptop.originalPrice && laptop.originalPrice > laptop.price
  );
  const savings =
    hasOriginalPrice && laptop.originalPrice
      ? laptop.originalPrice - laptop.price
      : 0;
  const discountPct =
    hasOriginalPrice && laptop.originalPrice
      ? Math.round((savings / laptop.originalPrice) * 100)
      : 0;

  const shortCpu = getShortCpu(laptop.cpu);
  const shortGpu = getShortGpu(laptop.gpu);
  const shortRam = getShortRam(laptop.ram);
  const shortSsd = getShortSsd(laptop.ssd);

  return (
    <Link
      href={`/laptop/${laptop.slug}`}
      draggable={false}
      className="cyber-product-card group relative flex h-full flex-col overflow-hidden rounded-2xl transition-shadow duration-200 ease-out"
    >
      {/* Cool Sapphire-Indigo Ambient Hover Sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(85% 50% at 50% 0%, rgba(56, 189, 248, 0.12), transparent 72%), radial-gradient(85% 45% at 50% 100%, rgba(99, 102, 241, 0.1), transparent 72%)",
        }}
      />

      {/* Image Showcase Stage */}
      <div className="relative z-10 aspect-[16/10] w-full overflow-hidden bg-[#070f1d]">
        <div className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]">
          <SmartMedia
            src={laptop.coverImageUrl}
            alt={laptop.title}
            placeholderColor={laptop.placeholderColor}
            placeholderLabel={`${laptop.brand} ${laptop.modelCode || ""}`}
            className="h-full w-full"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/15" />

        {/* Glowing 1px Cyberpunk HUD Laser Divider */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400/70 to-amber-400/60"
        />

        {/* Top Badges */}
        <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-1.5">
          {discountPct > 0 ? (
            <span className="rounded-md bg-gradient-to-r from-rose-600 to-amber-500 px-1.5 py-0.5 font-hud text-[10px] font-extrabold text-white shadow-[0_2px_10px_rgba(244,63,94,0.4)]">
              -{discountPct}%
            </span>
          ) : (
            <span />
          )}
          {laptop.badgeText && (
            <span className="max-w-[68%] truncate rounded-md border border-white/25 bg-black/60 px-1.5 py-0.5 font-hud text-[9.5px] font-bold tracking-wide text-[var(--amber)] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
              {laptop.badgeText}
            </span>
          )}
        </div>

        {/* Bottom Condition Tag + Quick Wishlist & Compare Actions */}
        {laptop.condition && laptop.coverImageUrl && (
          <span className="absolute bottom-2 left-2 max-w-[65%] truncate rounded-md border border-white/15 bg-black/55 px-1.5 py-0.5 text-[9.5px] font-medium text-slate-100 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
            {laptop.condition}
          </span>
        )}
        <div className="absolute bottom-2 right-2 z-20 flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleCompare({
                id: laptop.id,
                slug: laptop.slug,
                title: laptop.title,
                price: laptop.price,
              });
            }}
            title={isCompared ? "Bỏ so sánh" : "Thêm vào so sánh"}
            aria-label={isCompared ? "Bỏ so sánh" : "Thêm vào so sánh"}
            className={`flex h-6 w-6 items-center justify-center rounded-md border backdrop-blur-md transition-colors ${
              isCompared
                ? "border-cyan-300 bg-cyan-500/80 text-slate-950"
                : "border-white/20 bg-black/55 text-slate-100 hover:border-cyan-300 hover:text-cyan-300"
            }`}
          >
            <Scale className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(laptop.id, laptop.title);
            }}
            title={isWishlisted ? "Bỏ yêu thích" : "Lưu yêu thích"}
            aria-label={isWishlisted ? "Bỏ yêu thích" : "Lưu yêu thích"}
            className={`flex h-6 w-6 items-center justify-center rounded-md border backdrop-blur-md transition-colors ${
              isWishlisted
                ? "border-rose-400 bg-rose-500/85 text-white"
                : "border-white/20 bg-black/55 text-slate-100 hover:border-rose-400 hover:text-rose-300"
            }`}
          >
            <Heart className={`h-3 w-3 ${isWishlisted ? "fill-current" : ""}`} />
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="relative z-10 flex flex-1 flex-col justify-between p-2.5 sm:p-3">
        <div>
          {/* Eyebrow: Brand HUD Chip + Live Stock Telemetry */}
          <div className="mb-1.5 flex items-center justify-between gap-1.5">
            <span className="max-w-[58%] truncate rounded-md border border-[var(--cyan-border)] bg-[var(--cyan-soft)] px-1.5 py-0.5 font-hud text-[9px] sm:text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--cyan)]">
              {laptop.brand || laptop.category.name}
            </span>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 font-hud text-[8.5px] sm:text-[9px] font-bold backdrop-blur-sm ${
                isSold
                  ? "border-rose-500/35 bg-rose-500/12 text-[var(--red)]"
                  : "border-emerald-400/35 bg-emerald-500/12 text-[var(--teal)]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isSold ? "bg-[var(--red)]" : "bg-[var(--teal)] animate-pulse"
                }`}
              />
              {isSold ? "ĐÃ BÁN" : "SẴN KHO"}
            </span>
          </div>

          {/* Product Title */}
          <h3 className="text-[12.5px] sm:text-[13.5px] font-bold leading-snug tracking-[-0.01em] text-[var(--text)] group-hover:text-[var(--cyan)] transition-colors line-clamp-2 min-h-[34px] sm:min-h-[38px]">
            {laptop.title}
          </h3>

          {/* Price Block (Multi-Tone Gradient Price + Glass Micro-Pill) */}
          <div className="mt-2 space-y-1">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="cyber-price-gradient font-hud text-[15.5px] sm:text-[17.5px] font-black leading-none tracking-tight">
                {formatVnd(laptop.price)}
              </span>
              {hasOriginalPrice && laptop.originalPrice && (
                <span className="text-[10px] sm:text-[10.5px] text-[var(--muted)] line-through">
                  {formatVnd(laptop.originalPrice)}
                </span>
              )}
            </div>
            {(savings > 0 || laptop.warranty) && (
              <div className="flex items-center pt-0.5">
                {savings > 0 ? (
                  <span className="inline-flex items-center rounded-md border border-rose-400/35 bg-gradient-to-r from-rose-500/15 to-amber-500/15 px-1.5 py-0.5 font-hud text-[9.5px] font-bold text-[var(--red)]">
                    Tiết kiệm {formatVnd(savings)}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-0.5 font-hud text-[9.5px] font-semibold text-[var(--teal)]">
                    <ShieldCheck className="h-2.5 w-2.5 shrink-0" />
                    {laptop.warranty?.replace(/^Bảo hành\s*/i, "BH ")}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Compact 4-Spec Cyberpunk HUD Telemetry Cells: CPU + RAM | GPU + SSD */}
        <div className="cyber-spec-hud mt-2.5 grid grid-cols-[minmax(0,1fr)_auto] gap-1.5 rounded-xl p-1.5 text-[10.5px]">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1 top-1 h-1.5 w-1.5 border-l border-t border-cyan-400/75"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 right-1 h-1.5 w-1.5 border-b border-r border-amber-400/75"
          />
          <div className="cyber-spec-cell flex items-center gap-1.5 min-w-0 rounded-lg px-1.5 py-1">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-cyan-500/15 text-[var(--cyan)]">
              <Cpu className="h-2.5 w-2.5" />
            </span>
            <span className="truncate font-hud font-bold text-[var(--text)]">
              {shortCpu}
            </span>
          </div>
          <div className="cyber-spec-cell flex items-center gap-1 shrink-0 rounded-lg px-1.5 py-1">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-emerald-500/15 text-[var(--teal)]">
              <Layers className="h-2.5 w-2.5" />
            </span>
            <span className="font-hud font-extrabold text-[var(--teal)] whitespace-nowrap">
              {shortRam}
            </span>
          </div>
          <div className="cyber-spec-cell flex items-center gap-1.5 min-w-0 rounded-lg px-1.5 py-1">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-amber-500/15 text-[var(--amber)]">
              <Gamepad2 className="h-2.5 w-2.5" />
            </span>
            <span className="truncate font-hud font-extrabold text-[var(--amber)]">
              {shortGpu}
            </span>
          </div>
          <div className="cyber-spec-cell flex items-center gap-1 shrink-0 rounded-lg px-1.5 py-1">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-purple-500/15 text-purple-300">
              <HardDrive className="h-2.5 w-2.5" />
            </span>
            <span className="font-hud font-bold text-purple-300 whitespace-nowrap">
              {shortSsd}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
