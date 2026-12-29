import React from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Laptop, Sparkles } from "lucide-react";

import { LaptopCard, type LaptopCardData } from "./LaptopCard";
import { CyberReveal } from "./CyberMotion";

interface CategoryShelfProps {
  title: string;
  badgeLabel: string;
  count: number;
  categorySlug: string;
  viewAllHref?: string;
  laptops: LaptopCardData[];
}

export function CategoryShelf({
  title,
  badgeLabel,
  count,
  categorySlug,
  viewAllHref,
  laptops,
}: CategoryShelfProps) {
  const items = laptops.slice(0, 10);
  if (items.length === 0) return null;

  const targetHref = viewAllHref || `/laptop?category=${categorySlug}`;
  const remainingCount = Math.max(0, count - items.length);
  const desktopGridCols =
    items.length >= 5
      ? "lg:grid-cols-5"
      : items.length === 4
      ? "lg:grid-cols-4"
      : "lg:grid-cols-3";

  return (
    <CyberReveal className="mx-auto max-w-7xl px-2.5 sm:px-6 mt-6 sm:mt-10">
      <section>
        <div className="hud-frame hud-chamfer p-3 sm:p-5">
          {/* Section Header */}
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b hairline-border pb-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--cyan-border)] bg-[var(--cyan-soft)] text-[var(--cyan)] shadow-[0_0_12px_rgba(37,244,238,0.12)]">
                <Laptop className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm sm:text-lg font-extrabold tracking-tight text-[var(--text)]">
                {title}
              </h2>
              <span className="rounded-full border border-[var(--cyan-border)] bg-[var(--cyan-soft)] px-2.5 py-0.5 font-hud text-[10px] sm:text-[11px] font-bold text-[var(--cyan)]">
                {count} {badgeLabel}
              </span>
            </div>

            <Link
              href={targetHref}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[var(--cyan-border)] bg-[var(--cyan-soft)] px-3 py-1 font-hud text-[10.5px] sm:text-[11px] font-bold text-[var(--cyan)] hover:brightness-110 transition-all"
            >
              XEM ĐẦY ĐỦ <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Adaptive Grid: avoids sparse trailing columns when a category has few laptops */}
          <div className={`grid grid-cols-2 sm:grid-cols-3 ${desktopGridCols} gap-2.5 sm:gap-3.5`}>
            {items.map((laptop) => (
              <LaptopCard key={laptop.id} laptop={laptop} />
            ))}

            {items.length === 1 && (
              <Link
                href="/tu-van-cau-hinh"
                className="hidden sm:flex sm:col-span-2 flex-col justify-between rounded-2xl border border-dashed border-[var(--cyan-border)] bg-[var(--surface-2)]/65 p-5 hover:border-[var(--cyan)] transition-colors group"
              >
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cyan-border)] bg-[var(--cyan-soft)] px-2.5 py-0.5 font-hud text-[10.5px] font-bold text-[var(--cyan)]">
                    <Sparkles className="h-3 w-3" />
                    Tư vấn cấu hình miễn phí
                  </span>
                  <h3 className="text-base font-extrabold text-[var(--text)] group-hover:text-[var(--cyan)] transition-colors">
                    Cần tìm thêm {title} theo tầm giá riêng?
                  </h3>
                  <p className="text-xs text-[var(--muted)] leading-relaxed max-w-md">
                    Chọn game hoặc phần mềm bạn dùng, hệ thống lọc ngay các mẫu máy sẵn kho phù hợp nhất tại cửa hàng.
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 font-hud text-xs font-bold text-[var(--amber)]">
                  Mở tư vấn cấu hình <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            )}
          </div>

          {/* Bottom View More Button: only render when there are more laptops beyond the shelf */}
          {remainingCount > 0 && (
            <div className="mt-4 flex justify-center">
              <Link
                href={targetHref}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-5 py-2 font-hud text-xs font-bold text-[var(--cyan)] shadow-sm hover:border-[var(--cyan)] hover:shadow-[0_6px_18px_var(--neon-shadow)] transition-all"
              >
                <span>Xem thêm {remainingCount} sản phẩm {title}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>
    </CyberReveal>
  );
}
