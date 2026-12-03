"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Cpu,
  HardDrive,
  Layers,
  Monitor,
  ShoppingCart,
} from "lucide-react";
import { SmartMedia } from "./SmartMedia";
import { NeonPulseBeacon } from "./CyberMotion";
import { formatVnd } from "@/lib/format";
import { useStore } from "./StoreProvider";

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

function getShortCpu(cpu: string): string {
  const clean = cpu.split("(")[0].trim();
  return clean
    .replace(/^Intel\s+/i, "")
    .replace(/^AMD\s+/i, "")
    .replace(/\s+CPU$/i, "")
    .slice(0, 18);
}

function getShortRam(ram: string): string {
  const m = ram.match(/(\d+\s*GB)/i);
  return m ? `${m[1].replace(/\s+/g, "")} RAM` : ram.split(" ")[0];
}

function getShortSsd(ssd: string): string {
  const m = ssd.match(/(\d+\s*(?:GB|TB))/i);
  return m ? `${m[1].replace(/\s+/g, "")} SSD` : ssd.split(" ")[0];
}

function getShortDisplayOrGpu(gpu?: string, screen?: string): string {
  if (gpu && /(RTX|GTX|Radeon\s+RX|Quadro)/i.test(gpu)) {
    const m = gpu.match(/((?:RTX|GTX)\s*\d{3,4}(?:\s*Ti)?)/i);
    if (m) return m[1].toUpperCase();
  }
  if (screen) {
    const sizeMatch = screen.match(/(\d+(?:\.\d+)?)\s*(?:inch|")/i);
    const resTag = /4K|UHD/i.test(screen)
      ? "4K"
      : /2K|WQHD|QHD/i.test(screen)
      ? "2K"
      : /Retina/i.test(screen)
      ? "Retina"
      : "FHD";
    const hzMatch = screen.match(/(\d{3}Hz)/i);
    if (sizeMatch) {
      return `${sizeMatch[1]}" ${resTag}${hzMatch ? ` ${hzMatch[1]}` : ""}`;
    }
  }
  return "FHD IPS";
}

export function LaptopCard({ laptop }: { laptop: LaptopCardData }) {
  const { addToCart, buyNow } = useStore();
  const cardRef = useRef<HTMLElement | null>(null);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const isSold = laptop.status === "SOLD";
  const hasOriginalPrice = Boolean(
    laptop.originalPrice && laptop.originalPrice > laptop.price
  );
  const discountPct =
    hasOriginalPrice && laptop.originalPrice
      ? Math.round(
          ((laptop.originalPrice - laptop.price) / laptop.originalPrice) * 100
        )
      : 0;

  const specRows = [
    { icon: Cpu, value: getShortCpu(laptop.cpu) },
    { icon: Layers, value: getShortRam(laptop.ram) },
    { icon: HardDrive, value: getShortSsd(laptop.ssd) },
    { icon: Monitor, value: getShortDisplayOrGpu(laptop.gpu, laptop.screen) },
  ].filter((s) => Boolean(s.value));

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  const handleAdd = () => {
    addToCart({
      laptopId: laptop.id,
      title: laptop.title,
      slug: laptop.slug,
      price: laptop.price,
      placeholderColor: laptop.placeholderColor,
      coverImageUrl: laptop.coverImageUrl,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1200);
  };

  return (
    <motion.article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="group hud-card hud-chamfer-sm relative flex h-full flex-col overflow-hidden border border-cyan-500/25 bg-[var(--surface)]/95 transition-all duration-300 hover:border-cyan-400/75 hover:shadow-[0_14px_36px_rgba(37,244,238,0.16)]"
    >
      {/* Top Cyberpunk Tri-Neon Laser Hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-[var(--amber)] opacity-35 transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* Cursor-Tracking Cyber Spotlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(250px circle at var(--mx, 50%) var(--my, 20%), rgba(34, 211, 238, 0.12), rgba(192, 38, 211, 0.05) 45%, transparent 72%)",
        }}
      />

      {/* Top 16:10 Media with Cyber Scanline & Corner Reticles */}
      <Link
        href={`/laptop/${laptop.slug}`}
        draggable={false}
        className="hud-scanline relative z-10 block aspect-[16/10] w-full overflow-hidden bg-black/35"
      >
        <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.06]">
          <SmartMedia
            src={laptop.coverImageUrl}
            alt={laptop.title}
            placeholderColor={laptop.placeholderColor}
            placeholderLabel={`${laptop.brand} ${laptop.modelCode || ""}`}
            className="h-full w-full"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06101f]/85 via-transparent to-transparent" />

        {/* 4-Corner Cyberpunk HUD Reticles */}
        <span className="pointer-events-none absolute left-2 top-2 h-3 w-3 border-l-2 border-t-2 border-cyan-400/40 transition-all duration-300 group-hover:border-cyan-300" />
        <span className="pointer-events-none absolute right-2 top-2 h-3 w-3 border-r-2 border-t-2 border-cyan-400/40 transition-all duration-300 group-hover:border-cyan-300" />
        <span className="pointer-events-none absolute left-2 bottom-2 h-2.5 w-2.5 border-l-2 border-b-2 border-fuchsia-400/0 transition-all duration-300 group-hover:border-fuchsia-400/80" />
        <span className="pointer-events-none absolute right-2 bottom-2 h-2.5 w-2.5 border-r-2 border-b-2 border-[var(--amber)]/0 transition-all duration-300 group-hover:border-[var(--amber)]/90" />

        {/* Minimal Media Badges */}
        <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
          {discountPct > 0 ? (
            <span className="hud-chamfer-sm bg-[var(--red)] px-2 py-0.5 font-hud text-[10px] font-extrabold text-white shadow-[0_0_12px_rgba(230,83,60,0.5)]">
              -{discountPct}%
            </span>
          ) : (
            <span />
          )}
          {laptop.badgeText && (
            <span className="hud-chamfer-sm border border-cyan-400/45 bg-black/75 px-2 py-0.5 font-hud text-[10px] font-bold tracking-wide text-[var(--amber)] backdrop-blur-md">
              {laptop.badgeText}
            </span>
          )}
        </div>

        {/* Bottom Condition + Hover Quick View Hint */}
        <div className="absolute bottom-2 inset-x-3 flex items-center justify-between gap-2 text-[11px]">
          {laptop.condition ? (
            <span className="truncate rounded border border-white/15 bg-black/65 px-2 py-0.5 text-slate-100 backdrop-blur-md">
              {laptop.condition}
            </span>
          ) : (
            <span />
          )}
          <span className="hidden sm:inline-flex items-center gap-1 rounded border border-cyan-400/50 bg-black/80 px-2 py-0.5 font-hud text-[10px] font-bold text-cyan-300 opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 backdrop-blur-md">
            XEM MÁY <ArrowRight className="h-2.5 w-2.5" />
          </span>
        </div>
      </Link>

      {/* Body */}
      <div className="relative z-10 flex flex-1 flex-col justify-between p-4">
        <div>
          {/* Cyber Eyebrow: // BRAND + Live Status */}
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-hud text-[10px] font-extrabold uppercase tracking-widest text-[var(--cyan)]">
              <span className="text-fuchsia-400">//</span>
              {laptop.brand || laptop.category.name}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-hud text-[10px] font-bold ${
                isSold ? "text-[var(--red)]" : "text-[var(--teal)]"
              }`}
            >
              {!isSold && <NeonPulseBeacon />}
              {isSold ? "ĐÃ BÁN" : "SẴN KHO"}
            </span>
          </div>

          <Link href={`/laptop/${laptop.slug}`} draggable={false}>
            <h3 className="text-[15px] font-bold leading-snug text-[var(--text)] group-hover:text-[var(--cyan)] transition-colors line-clamp-2 min-h-[42px]">
              {laptop.title}
            </h3>
          </Link>

          {/* Cyber 2x2 Spec Matrix */}
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {specRows.map((spec, idx) => {
              const Icon = spec.icon;
              return (
                <div
                  key={idx}
                  className="hud-chamfer-sm flex items-center gap-1.5 border border-[var(--border)]/75 bg-[var(--surface-2)]/65 px-2 py-1 font-hud text-[10.5px] text-[var(--muted)] group-hover:border-cyan-400/35 group-hover:text-[var(--text)] transition-colors min-w-0"
                >
                  <Icon className="h-3 w-3 shrink-0 text-[var(--cyan)]" />
                  <span className="truncate">{spec.value}</span>
                </div>
              );
            })}
          </div>

          {/* Cyberpunk Left-Accented Price Module */}
          <div className="mt-3.5 border-l-2 border-[var(--amber)] pl-2.5">
            <div className="font-hud text-[9px] uppercase tracking-widest text-[var(--muted)]">
              Giá bán
            </div>
            <div className="flex items-baseline gap-2">
              <div className="font-hud text-xl font-extrabold tracking-tight text-[var(--amber)] drop-shadow-[0_0_10px_rgba(242,177,52,0.28)]">
                {formatVnd(laptop.price)}
              </div>
              {hasOriginalPrice && laptop.originalPrice && (
                <div className="font-hud text-[11px] text-[var(--muted)] line-through">
                  {formatVnd(laptop.originalPrice)}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Minimalist Cyberpunk Action Bar */}
        <div className="mt-3.5 pt-3 border-t border-cyan-500/15 flex items-center gap-2">
          {!isSold && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={handleAdd}
              title="Thêm vào giỏ hàng"
              aria-label="Thêm vào giỏ hàng"
              className={`hud-chamfer-sm flex h-9 w-10 shrink-0 items-center justify-center border transition-all duration-200 ${
                addedFeedback
                  ? "border-[var(--teal)] bg-[var(--teal)]/20 text-[var(--teal)] shadow-[0_0_12px_rgba(47,168,143,0.4)]"
                  : "border-cyan-400/35 bg-[var(--surface-2)]/70 text-[var(--cyan)] hover:border-cyan-400 hover:bg-cyan-500/15 hover:shadow-[0_0_12px_var(--neon-shadow)]"
              }`}
            >
              {addedFeedback ? (
                <Check className="h-4 w-4" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
            </motion.button>
          )}

          <button
            type="button"
            onClick={() =>
              isSold
                ? (window.location.href = `/laptop/${laptop.slug}`)
                : buyNow({
                    laptopId: laptop.id,
                    title: laptop.title,
                    slug: laptop.slug,
                    price: laptop.price,
                    placeholderColor: laptop.placeholderColor,
                    coverImageUrl: laptop.coverImageUrl,
                  })
            }
            className={`group/btn hud-chamfer-sm flex-1 h-9 border font-hud text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-all duration-200 ${
              isSold
                ? "border-[var(--border)] bg-[var(--surface-2)]/70 text-[var(--muted)] hover:border-cyan-400/60 hover:text-[var(--cyan)]"
                : "border-[var(--amber)]/75 bg-[var(--amber)]/15 text-[var(--amber)] shadow-[0_0_14px_rgba(242,177,52,0.14)] hover:bg-[var(--amber)] hover:text-slate-950 hover:border-[var(--amber)] hover:shadow-[0_0_20px_rgba(242,177,52,0.4)]"
            }`}
          >
            <span>{isSold ? "Xem chi tiết" : "Mua ngay"}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
