"use client";

import React, { useRef } from "react";
import Link from "next/link";
import {
  Cpu,
  Gamepad2,
  HardDrive,
  Layers,
  Monitor,
  ShieldCheck,
} from "lucide-react";
import { SmartMedia } from "./SmartMedia";
import { formatVnd } from "@/lib/format";
import {
  getShortCpu,
  getShortGpu,
  getShortRam,
  getShortScreen,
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
  const cardRef = useRef<HTMLAnchorElement | null>(null);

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
  const shortScreen = getShortScreen(laptop.screen);
  const shortGpu = getShortGpu(laptop.gpu);
  const shortRam = getShortRam(laptop.ram);
  const shortSsd = getShortSsd(laptop.ssd);

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <Link
      ref={cardRef}
      href={`/laptop/${laptop.slug}`}
      draggable={false}
      onMouseMove={handleMouseMove}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[0_6px_20px_rgba(0,0,0,0.18)] transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/80 hover:shadow-[0_14px_34px_-6px_rgba(37,244,238,0.22),0_0_0_1px_rgba(37,244,238,0.3)]"
    >
      {/* Balanced Cursor Spotlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(240px circle at var(--mx, 50%) var(--my, 28%), rgba(37, 244, 238, 0.11), transparent 72%)",
        }}
      />

      {/* Image Showcase Stage */}
      <div className="relative z-10 aspect-[16/10] w-full overflow-hidden bg-[#070f1d]">
        <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-105">
          <SmartMedia
            src={laptop.coverImageUrl}
            alt={laptop.title}
            placeholderColor={laptop.placeholderColor}
            placeholderLabel={`${laptop.brand} ${laptop.modelCode || ""}`}
            className="h-full w-full"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--surface)]/85 via-transparent to-black/15" />

        {/* Top Badges */}
        <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-1.5">
          {discountPct > 0 ? (
            <span className="rounded-md bg-rose-500 px-1.5 py-0.5 font-hud text-[10px] font-extrabold text-white shadow">
              -{discountPct}%
            </span>
          ) : (
            <span />
          )}
          {laptop.badgeText && (
            <span className="max-w-[68%] truncate rounded-md border border-white/15 bg-black/70 px-1.5 py-0.5 font-hud text-[9.5px] font-bold tracking-wide text-[var(--amber)] backdrop-blur-md">
              {laptop.badgeText}
            </span>
          )}
        </div>

        {/* Bottom Condition Tag over real photos */}
        {laptop.condition && laptop.coverImageUrl && (
          <span className="absolute bottom-1.5 left-2 max-w-[85%] truncate rounded-md bg-black/65 px-1.5 py-0.5 text-[9.5px] font-medium text-slate-100 backdrop-blur-md">
            {laptop.condition}
          </span>
        )}
      </div>

      {/* Card Body */}
      <div className="relative z-10 flex flex-1 flex-col justify-between p-2.5 sm:p-3">
        <div>
          {/* Eyebrow: Brand + Live Stock */}
          <div className="mb-1 flex items-center justify-between gap-1.5">
            <span className="truncate font-hud text-[9.5px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[var(--cyan)]">
              {laptop.brand || laptop.category.name}
            </span>
            <span
              className={`inline-flex shrink-0 items-center gap-1 font-hud text-[9px] sm:text-[9.5px] font-bold ${
                isSold ? "text-[var(--red)]" : "text-[var(--teal)]"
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

          {/* Price Block (clean, scannable, right under title) */}
          <div className="mt-2 space-y-0.5">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="font-hud text-[15px] sm:text-[17px] font-black leading-none tracking-tight text-[var(--amber)]">
                {formatVnd(laptop.price)}
              </span>
              {hasOriginalPrice && laptop.originalPrice && (
                <span className="text-[10px] sm:text-[10.5px] text-[var(--muted)] line-through">
                  {formatVnd(laptop.originalPrice)}
                </span>
              )}
            </div>
            <div className="min-h-[14px] text-[10px]">
              {savings > 0 ? (
                <span className="font-semibold text-rose-400">
                  Tiết kiệm {formatVnd(savings)}
                </span>
              ) : laptop.warranty ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                  <ShieldCheck className="h-2.5 w-2.5 shrink-0" />
                  {laptop.warranty.replace(/^Bảo hành\s*/i, "BH ")}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Compact 5-Spec Panel: Chip, Screen, Card (GPU), RAM, SSD */}
        <div className="mt-2.5 rounded-xl border hairline-border bg-[var(--surface-2)]/75 px-2 py-1.5 space-y-1 text-[10px] text-[var(--muted)] group-hover:text-[var(--text)] transition-colors">
          {/* Row 1: Chip + Màn hình */}
          <div className="grid grid-cols-2 gap-1.5 items-center">
            <div className="flex items-center gap-1 min-w-0">
              <Cpu className="h-3 w-3 shrink-0 text-[var(--cyan)]" />
              <span className="truncate font-semibold">{shortCpu}</span>
            </div>
            <div className="flex items-center gap-1 min-w-0 justify-end sm:justify-start">
              <Monitor className="h-3 w-3 shrink-0 text-[var(--cyan)]" />
              <span className="truncate font-semibold">{shortScreen}</span>
            </div>
          </div>

          {/* Row 2: Card (GPU) + RAM + Ổ cứng */}
          <div className="flex items-center justify-between gap-1 pt-1 border-t hairline-border">
            <div className="flex items-center gap-1 min-w-0 max-w-[46%]">
              <Gamepad2 className="h-3 w-3 shrink-0 text-[var(--amber)]" />
              <span className="truncate font-medium">{shortGpu}</span>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <Layers className="h-2.5 w-2.5 shrink-0 text-emerald-400" />
              <span className="font-semibold">{shortRam}</span>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <HardDrive className="h-2.5 w-2.5 shrink-0 text-purple-300" />
              <span className="font-semibold">{shortSsd}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
