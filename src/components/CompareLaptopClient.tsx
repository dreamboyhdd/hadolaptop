"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Plus,
  Scale,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatVnd } from "@/lib/format";
import { SmartMedia } from "./SmartMedia";
import { SocialShareBar } from "./SocialShareBar";

export interface CompareLaptopItem {
  id: string;
  slug: string;
  title: string;
  brand: string;
  categoryName: string;
  price: number;
  originalPrice: number | null;
  status: string;
  condition: string;
  warranty: string;
  cpu: string;
  ram: string;
  ssd: string;
  gpu: string;
  screen: string;
  battery: string;
  weight: string;
  ports: string;
  os: string;
  coverImageUrl: string | null;
  placeholderColor: string;
}

function parseRamGb(ram: string): number {
  const m = ram.match(/(\d+)\s*gb/i);
  return m ? Number(m[1]) : 0;
}

function hasDedicatedGpu(gpu: string): boolean {
  return /(RTX|GTX|Radeon\s*RX|Quadro|Arc\s*A)/i.test(gpu);
}

export function CompareLaptopClient({
  allLaptops,
  initialSlugs,
}: {
  allLaptops: CompareLaptopItem[];
  initialSlugs: string[];
}) {
  const router = useRouter();
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() => {
    const valid = initialSlugs.filter((s) => allLaptops.some((l) => l.slug === s));
    if (valid.length > 0) return valid.slice(0, 3);
    return allLaptops
      .filter((l) => l.status === "AVAILABLE")
      .slice(0, 2)
      .map((l) => l.slug);
  });
  const [search, setSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);

  const selectedLaptops = useMemo(
    () =>
      selectedSlugs
        .map((slug) => allLaptops.find((l) => l.slug === slug))
        .filter((l): l is CompareLaptopItem => Boolean(l)),
    [selectedSlugs, allLaptops]
  );

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allLaptops
      .filter((l) => !selectedSlugs.includes(l.slug))
      .filter((l) =>
        !q
          ? true
          : `${l.title} ${l.brand} ${l.cpu} ${l.gpu} ${l.ram}`
              .toLowerCase()
              .includes(q)
      )
      .slice(0, 12);
  }, [allLaptops, selectedSlugs, search]);

  const syncUrl = (nextSlugs: string[]) => {
    setSelectedSlugs(nextSlugs);
    const qs = nextSlugs.length > 0 ? `?ids=${nextSlugs.join(",")}` : "";
    router.replace(`/so-sanh${qs}`, { scroll: false });
  };

  const addLaptop = (slug: string) => {
    if (selectedSlugs.includes(slug) || selectedSlugs.length >= 3) return;
    syncUrl([...selectedSlugs, slug]);
    setSearch("");
    setPickerOpen(false);
  };

  const removeLaptop = (slug: string) => {
    syncUrl(selectedSlugs.filter((s) => s !== slug));
  };

  const copyShareLink = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => toast.success("Đã sao chép link so sánh!"))
      .catch(() => toast.error("Không thể sao chép link."));
  };

  const minPrice =
    selectedLaptops.length >= 2
      ? Math.min(...selectedLaptops.map((l) => l.price))
      : null;
  const maxRam =
    selectedLaptops.length >= 2
      ? Math.max(...selectedLaptops.map((l) => parseRamGb(l.ram)))
      : null;

  const specRows: Array<{
    key: keyof CompareLaptopItem;
    label: string;
    highlight?: (item: CompareLaptopItem) => string | null;
  }> = [
    {
      key: "price",
      label: "Giá bán",
      highlight: (item) =>
        minPrice !== null && item.price === minPrice ? "Giá tốt nhất" : null,
    },
    { key: "brand", label: "Thương hiệu" },
    { key: "categoryName", label: "Phân khúc" },
    { key: "cpu", label: "Vi xử lý (CPU)" },
    {
      key: "ram",
      label: "Bộ nhớ (RAM)",
      highlight: (item) =>
        maxRam && maxRam > 0 && parseRamGb(item.ram) === maxRam
          ? "RAM cao nhất"
          : null,
    },
    { key: "ssd", label: "Ổ cứng (SSD)" },
    {
      key: "gpu",
      label: "Card đồ họa (GPU)",
      highlight: (item) => (hasDedicatedGpu(item.gpu) ? "Card rời mạnh" : null),
    },
    { key: "screen", label: "Màn hình" },
    { key: "weight", label: "Trọng lượng" },
    { key: "battery", label: "Pin" },
    { key: "ports", label: "Cổng kết nối" },
    { key: "condition", label: "Tình trạng" },
    { key: "warranty", label: "Bảo hành" },
  ];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <section className="hud-frame hud-chamfer p-4 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/12 px-3 py-0.5 font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--cyan)]">
              <Scale className="h-3.5 w-3.5" />
              SO SÁNH CẤU HÌNH TRỰC TIẾP
            </span>
            <h1 className="text-xl sm:text-3xl font-extrabold hud-gradient-text">
              {selectedLaptops.length === 2
                ? `So sánh ${selectedLaptops[0].title} vs ${selectedLaptops[1].title}`
                : "So Sánh Cấu Hình & Giá Laptop Trực Tuyến"}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--muted)]">
              Chọn tối đa 3 mẫu laptop để đặt cạnh nhau từng thông số CPU, GPU, RAM, màn hình và giá bán.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedLaptops.length < 3 && (
              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                className="hud-btn-gold hud-chamfer-sm inline-flex h-8 items-center gap-1.5 px-3.5 font-hud text-[11.5px] font-bold uppercase cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm máy ({selectedLaptops.length}/3)
              </button>
            )}
            <SocialShareBar
              compact
              title={
                selectedLaptops.length === 2
                  ? `So sánh ${selectedLaptops[0].title} vs ${selectedLaptops[1].title}`
                  : "So sánh cấu hình & giá laptop trực tuyến"
              }
            />
          </div>
        </div>

        {pickerOpen && selectedLaptops.length < 3 && (
          <div className="mt-3 rounded-xl border border-cyan-400/40 bg-[var(--surface-2)] p-3.5 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--cyan)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nhập tên máy, hãng, CPU, RTX..."
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 py-2 text-xs sm:text-sm text-[var(--text)] outline-none focus:border-[var(--cyan)]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto">
              {filteredCandidates.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addLaptop(item.slug)}
                  className="flex items-center gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-left hover:border-[var(--cyan)] transition-colors"
                >
                  <SmartMedia
                    src={item.coverImageUrl}
                    alt={item.title}
                    placeholderColor={item.placeholderColor}
                    compact
                    className="h-10 w-14 shrink-0 rounded"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[var(--text)] line-clamp-1">
                      {item.title}
                    </div>
                    <div className="text-[11px] font-hud font-bold text-[var(--amber)]">
                      {formatVnd(item.price)}
                    </div>
                  </div>
                  <Plus className="h-4 w-4 shrink-0 text-[var(--cyan)]" />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Comparison View */}
      {selectedLaptops.length === 0 ? (
        <div className="hud-frame rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[var(--text)]">
            Chưa có máy nào trong bảng so sánh. Hãy bấm &quot;Thêm máy (0/3)&quot; ở trên.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Layout (< md): Side-by-Side 2/3-Column Stacked Spec Rows (Zero Horizontal Scroll) */}
          <div className="md:hidden space-y-3">
            <div
              className={`grid gap-2 ${
                selectedLaptops.length === 1
                  ? "grid-cols-1"
                  : selectedLaptops.length === 2
                  ? "grid-cols-2"
                  : "grid-cols-3"
              }`}
            >
              {selectedLaptops.map((item) => (
                <div
                  key={item.id}
                  className="hud-frame hud-chamfer-sm p-2.5 flex flex-col justify-between gap-2"
                >
                  <div className="space-y-2">
                    <div className="relative">
                      <SmartMedia
                        src={item.coverImageUrl}
                        alt={item.title}
                        placeholderColor={item.placeholderColor}
                        className="aspect-[16/10] w-full rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeLaptop(item.slug)}
                        aria-label={`Bỏ ${item.title}`}
                        className="absolute top-1 right-1 rounded-full bg-slate-950/85 p-1 text-slate-200 hover:bg-rose-600 transition-colors"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <Link
                      href={`/laptop/${item.slug}`}
                      className="block font-hud text-[11.5px] font-bold leading-snug text-[var(--text)] hover:text-[var(--cyan)] line-clamp-2 min-h-[32px]"
                    >
                      {item.title}
                    </Link>
                    <div className="space-y-0.5">
                      <div className="font-hud text-sm font-black text-[var(--amber)]">
                        {formatVnd(item.price)}
                      </div>
                      <div className="text-[10px] font-bold">
                        {item.status === "AVAILABLE" ? (
                          <span className="inline-flex items-center gap-0.5 text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" /> Sẵn kho
                          </span>
                        ) : (
                          <span className="text-rose-400">Đã bán</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 pt-1">
                    <Link
                      href={`/laptop/${item.slug}`}
                      className="hud-btn-gold hud-chamfer-sm inline-flex items-center justify-center gap-1 px-2 py-1.5 font-hud text-[10.5px] font-bold uppercase"
                    >
                      Xem máy
                    </Link>
                    <Link
                      href={`/dat-lich?laptopId=${item.id}`}
                      className="liquid-glass-pill-active rounded-lg px-2 py-1 text-center font-hud text-[10.5px] font-bold"
                    >
                      Đặt lịch test
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <div className="hud-frame hud-chamfer-sm overflow-hidden divide-y hairline-border">
              {specRows.map((row) => (
                <div key={`m-${row.key}`}>
                  <div className="bg-[var(--surface-2)]/75 px-3 py-1.5 font-hud text-[10px] font-bold uppercase tracking-wider text-[var(--cyan)]">
                    {row.label}
                  </div>
                  <div
                    className={`grid divide-x hairline-border ${
                      selectedLaptops.length === 1
                        ? "grid-cols-1"
                        : selectedLaptops.length === 2
                        ? "grid-cols-2"
                        : "grid-cols-3"
                    }`}
                  >
                    {selectedLaptops.map((item) => {
                      const badge = row.highlight?.(item) || null;
                      const displayVal =
                        row.key === "price"
                          ? formatVnd(item.price)
                          : String(item[row.key] || "—");
                      return (
                        <div
                          key={`m-${item.id}-${row.key}`}
                          className="p-2.5 text-[11.5px] text-[var(--text)] space-y-1 min-w-0"
                        >
                          <div className="font-medium break-words leading-snug">
                            {displayVal}
                          </div>
                          {badge && (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-400/40 bg-emerald-500/12 px-1.5 py-0.5 font-hud text-[9.5px] font-bold text-emerald-300">
                              <Sparkles className="h-2.5 w-2.5 shrink-0" />
                              {badge}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Desktop Layout (md+): Classic Side-by-Side Table */}
          <div className="hidden md:block hud-frame hud-chamfer overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-2)]/70">
                  <th className="w-40 sm:w-48 p-3.5 font-hud text-xs uppercase text-[var(--muted)] align-top">
                    Thông số
                  </th>
                  {selectedLaptops.map((item) => (
                    <th key={item.id} className="p-3.5 align-top border-l hairline-border">
                      <div className="space-y-2.5">
                        <div className="relative">
                          <SmartMedia
                            src={item.coverImageUrl}
                            alt={item.title}
                            placeholderColor={item.placeholderColor}
                            className="aspect-[16/10] w-full rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => removeLaptop(item.slug)}
                            aria-label={`Bỏ ${item.title}`}
                            className="absolute top-1.5 right-1.5 rounded-full bg-slate-950/80 p-1 text-slate-200 hover:bg-rose-600 transition-colors"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div>
                          <Link
                            href={`/laptop/${item.slug}`}
                            className="font-hud text-xs sm:text-sm font-bold text-[var(--text)] hover:text-[var(--cyan)] line-clamp-2"
                          >
                            {item.title}
                          </Link>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="font-hud text-sm sm:text-base font-extrabold text-[var(--amber)]">
                              {formatVnd(item.price)}
                            </span>
                            {item.status === "AVAILABLE" ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-400">
                                <CheckCircle2 className="h-3 w-3" /> Sẵn kho
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-rose-400">
                                Đã bán
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <Link
                            href={`/laptop/${item.slug}`}
                            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1 px-2.5 py-1 font-hud text-[11px] font-bold"
                          >
                            Xem chi tiết <ExternalLink className="h-3 w-3" />
                          </Link>
                          <Link
                            href={`/dat-lich?laptopId=${item.id}`}
                            className="rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20"
                          >
                            Đặt lịch test
                          </Link>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {specRows.map((row) => (
                  <tr
                    key={row.key}
                    className="border-b hairline-border odd:bg-[var(--surface-2)]/30"
                  >
                    <td className="p-3 font-hud text-xs font-semibold text-[var(--muted)]">
                      {row.label}
                    </td>
                    {selectedLaptops.map((item) => {
                      const badge = row.highlight?.(item) || null;
                      const displayVal =
                        row.key === "price"
                          ? formatVnd(item.price)
                          : String(item[row.key] || "—");
                      return (
                        <td
                          key={`${item.id}-${row.key}`}
                          className="p-3 border-l hairline-border text-[var(--text)]"
                        >
                          <div className="font-medium">{displayVal}</div>
                          {badge && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/12 px-2 py-0.5 font-hud text-[10px] font-bold text-emerald-300">
                              <Sparkles className="h-2.5 w-2.5" />
                              {badge}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
