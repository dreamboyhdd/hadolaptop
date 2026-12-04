"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Flame } from "lucide-react";
import { SmartMedia } from "./SmartMedia";
import { formatVnd } from "@/lib/format";

export interface FlashSaleItemData {
  id: string;
  title: string;
  slug: string;
  price: number;
  flashSalePrice: number;
  flashSaleEndsAt: string;
  cpu: string;
  ram: string;
  ssd: string;
  coverImageUrl: string | null;
  placeholderColor: string;
}

function formatCountdown(msRemaining: number) {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return days > 0
    ? `${days}n ${pad(hrs)}:${pad(mins)}:${pad(secs)}`
    : `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function FlashSaleBanner({ items }: { items: FlashSaleItemData[] }) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (items.length === 0) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [items.length]);

  const activeItems = items.filter(
    (item) => new Date(item.flashSaleEndsAt).getTime() > nowMs
  );
  if (activeItems.length === 0) return null;

  const soonestEnd = Math.min(
    ...activeItems.map((i) => new Date(i.flashSaleEndsAt).getTime())
  );

  return (
    <section className="mx-auto max-w-7xl px-3 sm:px-6 mt-8">
      <div className="hud-frame hud-chamfer hud-focal relative overflow-hidden border border-red-500/45 bg-gradient-to-br from-red-500/10 via-[var(--surface)] to-[var(--surface-2)] p-4 sm:p-6 shadow-[0_0_30px_rgba(230,83,60,0.12)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-red-500/25 pb-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/20 text-red-400 border border-red-500/40">
              <Flame className="h-4 w-4 animate-pulse" />
            </span>
            <div>
              <h2 className="font-hud text-base sm:text-lg font-extrabold uppercase tracking-wider text-red-400">
                FLASH SALE GIÁ SỐC
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Số lượng có hạn — Áp dụng tự động khi đặt mua ngay
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-red-500/50 bg-red-500/15 px-3.5 py-1.5 font-hud text-xs font-extrabold text-red-300">
            <Clock className="h-3.5 w-3.5" />
            <span>Kết thúc sau: {formatCountdown(soonestEnd - nowMs)}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeItems.map((item) => {
            const pct = Math.max(
              1,
              Math.round(((item.price - item.flashSalePrice) / item.price) * 100)
            );
            return (
              <Link
                key={item.id}
                href={`/laptop/${item.slug}`}
                className="group flex gap-3 hud-chamfer-sm border border-[var(--border)] bg-[var(--surface)]/95 p-3 hover:border-red-400/70 transition-all"
              >
                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-black/40">
                  <SmartMedia
                    src={item.coverImageUrl}
                    alt={item.title}
                    placeholderColor={item.placeholderColor}
                    compact
                    className="h-full w-full"
                  />
                  <span className="absolute left-1 top-1 rounded bg-red-600 px-1.5 py-0.5 font-hud text-[9px] font-extrabold text-white">
                    -{pct}%
                  </span>
                </div>

                <div className="min-w-0 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--text)] line-clamp-2 group-hover:text-red-400 transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[var(--muted)] truncate">
                      {item.cpu?.split("(")[0]} • {item.ram?.split("(")[0]}
                    </p>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 pt-1">
                    <div>
                      <span className="font-hud text-sm sm:text-base font-extrabold text-[var(--amber)]">
                        {formatVnd(item.flashSalePrice)}
                      </span>
                      <span className="ml-1.5 text-[11px] text-[var(--muted)] line-through">
                        {formatVnd(item.price)}
                      </span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-red-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
