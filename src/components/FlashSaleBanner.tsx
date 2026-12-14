"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Flame } from "lucide-react";
import { LaptopCard, type LaptopCardData } from "./LaptopCard";

export interface FlashSaleItemData extends LaptopCardData {
  flashSalePrice: number;
  flashSaleEndsAt: string;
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
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    if (items.length === 0) return;
    setNowMs(Date.now());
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
  // Display strictly 1 row (2 on mobile, 3 on tablet, 5 on desktop)
  const visibleRowItems = activeItems.slice(0, 5);

  return (
    <section className="mx-auto max-w-7xl px-2.5 sm:px-6 mt-6 sm:mt-8">
      <div className="hud-frame hud-chamfer hud-focal relative overflow-hidden border border-rose-500/45 bg-gradient-to-br from-rose-500/15 via-transparent to-amber-500/15 p-3 sm:p-5 shadow-[0_14px_36px_rgba(225,29,72,0.16)]">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-rose-500/25 pb-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-rose-500 to-amber-500 text-white shadow-[0_4px_14px_rgba(244,63,94,0.4)]">
              <Flame className="h-4 w-4 animate-pulse" />
            </span>
            <div>
              <h2 className="font-hud text-sm sm:text-lg font-extrabold uppercase tracking-wider bg-gradient-to-r from-rose-500 via-orange-400 to-amber-400 bg-clip-text text-transparent">
                FLASH SALE GIÁ SỐC ({activeItems.length})
              </h2>
              <p className="text-[11px] sm:text-xs text-[var(--muted)]">
                Số lượng có hạn — Áp dụng tự động khi đặt mua
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 px-3.5 py-1.5 font-hud text-xs font-extrabold text-white shadow-[0_4px_16px_rgba(244,63,94,0.35)]">
            <Clock className="h-3.5 w-3.5" />
            <span>
              Kết thúc sau:{" "}
              {nowMs > 0 ? formatCountdown(soonestEnd - nowMs) : "--:--:--"}
            </span>
          </div>
        </div>

        {/* Strictly 1 Row: 2 cols Mobile, 3 cols Tablet, 5 cols Desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
          {visibleRowItems.map((item, idx) => (
            <div
              key={item.id}
              className={
                idx >= 3
                  ? "hidden lg:block"
                  : idx >= 2
                  ? "hidden sm:block"
                  : undefined
              }
            >
              <LaptopCard
                laptop={{
                  ...item,
                  price: item.flashSalePrice,
                  originalPrice: Math.max(item.price, item.originalPrice || 0),
                  badgeText: item.badgeText || "FLASH SALE",
                }}
              />
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-center">
          <Link
            href="/laptop?flashSale=1"
            className="inline-flex items-center gap-2 rounded-full border border-red-400/50 bg-red-500/15 px-5 py-2 font-hud text-xs font-bold text-red-300 hover:bg-red-500/25 transition-all"
          >
            <span>Xem thêm tất cả máy Flash Sale ({activeItems.length})</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
