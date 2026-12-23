"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Laptop, Loader2, Trash2 } from "lucide-react";
import { useStore } from "./StoreProvider";
import { LaptopCard } from "./LaptopCard";

type LaptopCardItem = React.ComponentProps<typeof LaptopCard>["laptop"];

export function WishlistGridClient({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { wishlistIds, clearWishlist } = useStore();
  const [laptops, setLaptops] = useState<LaptopCardItem[]>([]);
  const laptopsRef = React.useRef<LaptopCardItem[]>([]);
  laptopsRef.current = laptops;
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (wishlistIds.length === 0) {
        laptopsRef.current = [];
        setLaptops([]);
        setLoading(false);
        return;
      }

      const currentMap = new Map(laptopsRef.current.map((item) => [item.id, item]));
      const missingIds = wishlistIds.filter((id) => !currentMap.has(id));
      const kept = wishlistIds
        .map((id) => currentMap.get(id))
        .filter((item): item is LaptopCardItem => Boolean(item));

      if (kept.length !== laptopsRef.current.length || missingIds.length === 0) {
        laptopsRef.current = kept;
        setLaptops(kept);
      }

      if (missingIds.length === 0) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(
          `/api/wishlist?ids=${encodeURIComponent(wishlistIds.join(","))}`,
          { cache: "no-store" }
        );
        const data = await res.json().catch(() => ({}));
        if (active && Array.isArray(data.laptops)) {
          laptopsRef.current = data.laptops;
          setLaptops(data.laptops);
        }
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [wishlistIds]);

  const handleClearAll = () => {
    clearWishlist();
  };

  if (loading) {
    return (
      <div className="hud-frame p-10 flex items-center justify-center gap-2 text-sm text-[var(--muted)]">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--cyan)]" />
        Đang tải danh sách yêu thích...
      </div>
    );
  }

  if (laptops.length === 0) {
    return (
      <div className="hud-frame p-8 sm:p-10 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/35 bg-rose-500/10 text-rose-400">
          <Heart className="h-6 w-6" />
        </div>
        <h3 className="font-hud text-base font-bold text-[var(--text)]">
          Chưa có sản phẩm yêu thích nào
        </h3>
        <p className="text-xs sm:text-sm text-[var(--muted)] max-w-md mx-auto">
          Hãy bấm biểu tượng trái tim trên các mẫu laptop bạn quan tâm để lưu lại và dễ dàng so sánh sau này.
        </p>
        <div className="pt-1">
          <Link
            href="/laptop"
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2 font-hud text-xs font-extrabold uppercase"
          >
            <Laptop className="h-4 w-4" />
            Khám phá kho laptop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs sm:text-sm text-[var(--muted)]">
          Đang lưu <strong className="text-[var(--text)]">{laptops.length}</strong> mẫu laptop yêu thích
        </p>
        <button
          type="button"
          onClick={handleClearAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Xóa tất cả
        </button>
      </div>

      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          compact ? "lg:grid-cols-3" : "lg:grid-cols-4"
        } gap-4`}
      >
        {laptops.map((laptop) => (
          <LaptopCard key={laptop.id} laptop={laptop} />
        ))}
      </div>
    </div>
  );
}
