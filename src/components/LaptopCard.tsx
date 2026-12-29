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
    <article className="cyber-product-card laptop-card-container group relative isolate flex h-full flex-col overflow-hidden rounded-2xl transition-shadow duration-200 ease-out">
      {/* Cool Sapphire-Indigo Ambient Hover Sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(85% 50% at 50% 0%, rgba(56, 189, 248, 0.12), transparent 72%), radial-gradient(85% 45% at 50% 100%, rgba(99, 102, 241, 0.1), transparent 72%)",
        }}
      />

      {/* Clean Image Showcase Stage (no z-index here so child z-20 controls stay above stretched link) */}
      <div className="laptop-card-media-stage aspect-[16/10] w-auto">
        <div className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]">
          <SmartMedia
            src={laptop.coverImageUrl}
            alt={laptop.title}
            placeholderColor={laptop.placeholderColor}
            placeholderLabel={`${laptop.brand} ${laptop.modelCode || ""}`}
            className="h-full w-full"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />

        {/* Subtle 1px HUD Laser Divider */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400/65 to-amber-400/55"
        />

        {/* Top-Left: Discount Badge Only (keeps image clean) */}
        {discountPct > 0 && (
          <span className="pointer-events-none absolute left-2 top-2 z-[2] rounded-md bg-gradient-to-r from-rose-600 to-amber-500 px-1.5 py-0.5 font-hud text-[10px] font-extrabold text-white shadow-[0_2px_10px_rgba(244,63,94,0.4)]">
            -{discountPct}%
          </span>
        )}

        {/* Top-Right: Quick Compare & Wishlist Controls (elevated above stretched link, quiet until hover/active) */}
        <div
          className={`absolute right-2 top-2 z-20 flex items-center gap-1 transition-opacity duration-150 ${
            isCompared || isWishlisted
              ? "opacity-100"
              : "opacity-85 sm:opacity-65 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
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
            aria-pressed={isCompared}
            className={`flex h-7 w-7 items-center justify-center rounded-lg border backdrop-blur-md transition-colors cursor-pointer ${
              isCompared
                ? "border-cyan-300 bg-cyan-400 text-slate-950 shadow-sm"
                : "border-white/25 bg-slate-950/65 text-slate-100 hover:border-cyan-300 hover:text-cyan-300"
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(laptop.id, laptop.title);
            }}
            title={isWishlisted ? "Bỏ yêu thích" : "Lưu yêu thích"}
            aria-label={isWishlisted ? "Bỏ yêu thích" : "Lưu yêu thích"}
            aria-pressed={isWishlisted}
            className={`flex h-7 w-7 items-center justify-center rounded-lg border backdrop-blur-md transition-colors cursor-pointer ${
              isWishlisted
                ? "border-rose-300 bg-rose-600 text-white shadow-sm"
                : "border-white/25 bg-slate-950/65 text-slate-100 hover:border-rose-300 hover:text-rose-300"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isWishlisted ? "fill-current" : ""}`} />
          </button>
        </div>
      </div>

      {/* Card Body (static positioning so stretched link covers entire article) */}
      <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-3">
        <div>
          {/* Eyebrow: Clean Brand Chip + High-Contrast Stock Pill */}
          <div className="mb-1.5 flex items-center justify-between gap-1.5">
            <span className="badge-brand max-w-[58%] truncate rounded-md border px-1.5 py-0.5 font-hud text-[9.5px] font-extrabold uppercase tracking-wider">
              {laptop.brand || laptop.category.name}
            </span>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 font-hud text-[9px] font-bold ${
                isSold ? "badge-sold" : "badge-stock"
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

          {/* Product Title (Primary Stretched Link) */}
          <h3 className="text-[12.5px] sm:text-[13.5px] font-bold leading-snug tracking-[-0.01em] text-[var(--text)] group-hover:text-[var(--cyan)] transition-colors line-clamp-2 min-h-[34px] sm:min-h-[38px]">
            <Link
              href={`/laptop/${laptop.slug}`}
              draggable={false}
              className="laptop-card-link"
            >
              {laptop.title}
            </Link>
          </h3>

          {/* Price Block */}
          <div className="mt-2 space-y-1">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="cyber-price-gradient font-hud text-[15.5px] sm:text-[17.5px] font-black leading-none tracking-tight">
                {formatVnd(laptop.price)}
              </span>
              {hasOriginalPrice && laptop.originalPrice && (
                <span className="text-[10.5px] text-[var(--muted)] line-through">
                  {formatVnd(laptop.originalPrice)}
                </span>
              )}
            </div>
            {(savings > 0 || laptop.warranty) && (
              <div className="flex items-center pt-0.5">
                {savings > 0 ? (
                  <span className="badge-save inline-flex items-center rounded-md border px-1.5 py-0.5 font-hud text-[9.5px] font-bold">
                    Tiết kiệm {formatVnd(savings)}
                  </span>
                ) : (
                  <span className="badge-stock inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-hud text-[9.5px] font-semibold">
                    <ShieldCheck className="h-2.5 w-2.5 shrink-0" />
                    {laptop.warranty?.replace(/^Bảo hành\s*/i, "BH ")}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Unified 2-Row Spec Strip: CPU · RAM / GPU · SSD (adapts via @container so mobile never clips) */}
        <dl className="cyber-spec-hud mt-2.5 rounded-xl px-2 py-1.5 sm:px-2.5 sm:py-2 text-[10.5px] leading-tight">
          <div className="cyber-spec-row flex items-center justify-between gap-1.5 pb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <dt className="sr-only">CPU</dt>
              <Cpu className="cyber-spec-icon h-3 w-3 text-[var(--cyan)]" aria-hidden="true" />
              <dd className="truncate font-hud font-bold text-[var(--spec-cpu)]">
                {shortCpu}
              </dd>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <dt className="sr-only">RAM</dt>
              <Layers className="cyber-spec-icon h-3 w-3 text-[var(--spec-ram)]" aria-hidden="true" />
              <dd className="font-hud font-extrabold text-[var(--spec-ram)] whitespace-nowrap">
                {shortRam}
              </dd>
            </div>
          </div>
          <div className="cyber-spec-row flex items-center justify-between gap-1.5 pt-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <dt className="sr-only">GPU</dt>
              <Gamepad2 className="cyber-spec-icon h-3 w-3 text-[var(--spec-gpu)]" aria-hidden="true" />
              <dd className="truncate font-hud font-extrabold text-[var(--spec-gpu)]">
                {shortGpu}
              </dd>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <dt className="sr-only">SSD</dt>
              <HardDrive className="cyber-spec-icon h-3 w-3 text-[var(--spec-ssd)]" aria-hidden="true" />
              <dd className="font-hud font-bold text-[var(--spec-ssd)] whitespace-nowrap">
                {shortSsd}
              </dd>
            </div>
          </div>
        </dl>
      </div>
    </article>
  );
}
