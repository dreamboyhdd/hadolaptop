"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Cpu,
  Gamepad2,
  Scale,
  Sparkles,
  Wand2,
} from "lucide-react";
import { formatVnd } from "@/lib/format";
import { SmartMedia } from "./SmartMedia";
import { SocialShareBar } from "./SocialShareBar";

export interface AdvisorLaptopItem {
  id: string;
  slug: string;
  title: string;
  brand: string;
  categoryName: string;
  price: number;
  cpu: string;
  ram: string;
  ssd: string;
  gpu: string;
  screen: string;
  weight: string;
  condition: string;
  warranty: string;
  coverImageUrl: string | null;
  placeholderColor: string;
}

interface WorkloadOption {
  id: string;
  label: string;
  group: "game" | "software";
  minRam: number;
  needsDedicatedGpu: boolean;
  needsHighGpu: boolean;
}

const WORKLOAD_OPTIONS: WorkloadOption[] = [
  { id: "esports", label: "Valorant / CS2 / Liên Minh / FC Online", group: "game", minRam: 8, needsDedicatedGpu: true, needsHighGpu: false },
  { id: "gtav", label: "GTA V / PUBG / Genshin Impact", group: "game", minRam: 16, needsDedicatedGpu: true, needsHighGpu: false },
  { id: "aaa", label: "Cyberpunk 2077 / Elden Ring / AAA", group: "game", minRam: 16, needsDedicatedGpu: true, needsHighGpu: true },
  { id: "office", label: "Word / Excel / Kế toán / Họp Zoom", group: "software", minRam: 8, needsDedicatedGpu: false, needsHighGpu: false },
  { id: "dev", label: "VS Code / Docker / Android Studio (IT)", group: "software", minRam: 16, needsDedicatedGpu: false, needsHighGpu: false },
  { id: "design2d", label: "Photoshop / Illustrator / Figma / CapCut", group: "software", minRam: 16, needsDedicatedGpu: false, needsHighGpu: false },
  { id: "video", label: "Premiere Pro / After Effects / DaVinci", group: "software", minRam: 16, needsDedicatedGpu: true, needsHighGpu: true },
  { id: "cad3d", label: "AutoCAD / Revit / SketchUp / Blender 3D", group: "software", minRam: 16, needsDedicatedGpu: true, needsHighGpu: true },
];

const BUDGET_OPTIONS = [
  { id: "any", label: "Tất cả tầm giá", min: 0, max: Infinity },
  { id: "under10", label: "Dưới 10 triệu", min: 0, max: 10_000_000 },
  { id: "10to15", label: "10 – 15 triệu", min: 10_000_000, max: 15_000_000 },
  { id: "15to22", label: "15 – 22 triệu", min: 15_000_000, max: 22_000_000 },
  { id: "over22", label: "Trên 22 triệu", min: 22_000_000, max: Infinity },
];

const PRIORITY_OPTIONS = [
  { id: "balanced", label: "Cân bằng hiệu năng & giá" },
  { id: "performance", label: "Ưu tiên hiệu năng tối đa" },
  { id: "lightweight", label: "Ưu tiên mỏng nhẹ < 1.5kg" },
  { id: "display", label: "Ưu tiên màn đẹp (OLED / 2K / 144Hz+)" },
];

function parseRamGb(ram: string): number {
  const m = ram.match(/(\d+)\s*gb/i);
  return m ? Number(m[1]) : 8;
}

function parseWeightKg(weight: string): number | null {
  const m = weight.replace(",", ".").match(/(\d+(?:\.\d+)?)\s*kg/i);
  return m ? Number(m[1]) : null;
}

function getGpuTier(gpu: string): number {
  const g = gpu.toUpperCase();
  if (/RTX\s*(4070|4080|4090|3070|3080|4060|3060)/.test(g)) return 3;
  if (/RTX\s*(4050|3050|2060|2050)|GTX\s*1660|QUADRO|RTX\s*A/.test(g)) return 2;
  if (/GTX|RADEON\s*RX|MX\d{3}|ARC\s*A/.test(g)) return 1;
  return 0;
}

export function ConfigAdvisorClient({
  laptops,
}: {
  laptops: AdvisorLaptopItem[];
}) {
  const [selectedWorkloads, setSelectedWorkloads] = useState<string[]>(["esports"]);
  const [budgetId, setBudgetId] = useState<string>("any");
  const [priority, setPriority] = useState<string>("balanced");

  const toggleWorkload = (id: string) => {
    setSelectedWorkloads((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const budget =
    BUDGET_OPTIONS.find((b) => b.id === budgetId) || BUDGET_OPTIONS[0];

  const recommendations = useMemo(() => {
    const activeWorkloads = WORKLOAD_OPTIONS.filter((w) =>
      selectedWorkloads.includes(w.id)
    );
    const reqRam = activeWorkloads.reduce((max, w) => Math.max(max, w.minRam), 8);
    const needsDedicated = activeWorkloads.some((w) => w.needsDedicatedGpu);
    const needsHighGpu = activeWorkloads.some((w) => w.needsHighGpu);

    return laptops
      .map((l) => {
        let score = 50;
        const reasons: string[] = [];
        const ramGb = parseRamGb(l.ram);
        const gpuTier = getGpuTier(l.gpu);
        const weightKg = parseWeightKg(l.weight);
        const isHighScreen = /(OLED|2K|2\.5K|2\.8K|3K|4K|144Hz|165Hz|240Hz|100% sRGB)/i.test(
          l.screen
        );
        const isHighCpu = /(i7|i9|Ryzen\s*7|Ryzen\s*9|Ultra\s*7|Ultra\s*9|M2|M3|H\b|HX\b)/i.test(
          l.cpu
        );

        // Budget check
        if (l.price >= budget.min && l.price <= budget.max) {
          score += 18;
          if (budget.id !== "any") reasons.push("Đúng tầm ngân sách");
        } else {
          score -= 30;
        }

        // RAM check
        if (ramGb >= reqRam) {
          score += 12;
          if (ramGb >= 16) reasons.push(`RAM ${ramGb}GB đa nhiệm mượt`);
        } else {
          score -= 12;
        }

        // GPU check
        if (needsHighGpu) {
          if (gpuTier >= 2) {
            score += 20;
            reasons.push(`GPU rời ${l.gpu.split("(")[0].trim()} đáp ứng tốt đồ họa/game nặng`);
          } else {
            score -= 22;
          }
        } else if (needsDedicated) {
          if (gpuTier >= 1) {
            score += 18;
            reasons.push(`Có card rời ${l.gpu.split("(")[0].trim()}`);
          } else {
            score -= 18;
          }
        } else {
          if (gpuTier === 0 && weightKg && weightKg <= 1.5) {
            score += 8;
            reasons.push("Chạy mát, tiết kiệm pin");
          }
        }

        // Priority bonus
        if (priority === "lightweight") {
          if (weightKg !== null && weightKg <= 1.5) {
            score += 15;
            reasons.push(`Mỏng nhẹ ${l.weight}`);
          } else if (weightKg !== null && weightKg >= 2.1) {
            score -= 10;
          }
        } else if (priority === "performance") {
          if (isHighCpu) {
            score += 10;
            reasons.push("CPU hiệu năng cao");
          }
          if (gpuTier >= 2) score += 8;
        } else if (priority === "display") {
          if (isHighScreen) {
            score += 15;
            reasons.push("Màn hình sắc nét / tần số quét cao");
          }
        } else if (isHighCpu) {
          score += 5;
        }

        const clamped = Math.max(15, Math.min(99, score));
        return {
          laptop: l,
          score: clamped,
          reasons: reasons.slice(0, 3),
        };
      })
      .sort((a, b) => b.score - a.score || a.laptop.price - b.laptop.price)
      .slice(0, 8);
  }, [laptops, selectedWorkloads, budget, priority]);

  return (
    <div className="space-y-6">
      <section className="hud-frame hud-chamfer p-4 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/12 px-3 py-0.5 font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--amber)]">
            <Wand2 className="h-3.5 w-3.5" />
            TƯ VẤN CẤU HÌNH THÔNG MINH
          </span>
          <h1 className="text-xl sm:text-3xl font-extrabold hud-gradient-text">
            Chọn Laptop Chuẩn Theo Game &amp; Phần Mềm Bạn Dùng
          </h1>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm text-[var(--muted)]">
              Tick chọn các tựa game hoặc phần mềm công việc bên dưới — hệ thống sẽ tự chấm điểm và gợi ý những mẫu laptop đang sẵn kho phù hợp nhất.
            </p>
            <SocialShareBar
              compact
              title="Công cụ tư vấn chọn laptop theo game & phần mềm"
              path="/tu-van-cau-hinh"
            />
          </div>
        </div>

        {/* Step 1: Workloads */}
        <div className="space-y-2.5">
          <div className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--cyan)] flex items-center gap-1.5">
            <Gamepad2 className="h-4 w-4" />
            1. Bạn dùng laptop để chơi game / chạy phần mềm nào? (chọn nhiều)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {WORKLOAD_OPTIONS.map((w) => {
              const active = selectedWorkloads.includes(w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => toggleWorkload(w.id)}
                  className={`rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-all border ${
                    active
                      ? "border-[var(--cyan)] bg-cyan-500/15 text-[var(--text)] shadow-[0_0_12px_rgba(34,211,238,0.18)]"
                      : "border-[var(--border)] bg-[var(--surface-2)]/70 text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span>{w.label}</span>
                    {active && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2 & 3: Budget & Priority */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2">
            <div className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--amber)]">
              2. Ngân sách dự kiến
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BUDGET_OPTIONS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBudgetId(b.id)}
                  className={`rounded-full px-3 py-1.5 font-hud text-xs font-bold transition-colors ${
                    budgetId === b.id
                      ? "liquid-glass-pill-gold"
                      : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--teal)]">
              3. Tiêu chí ưu tiên
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRIORITY_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPriority(p.id)}
                  className={`rounded-full px-3 py-1.5 font-hud text-xs font-bold transition-colors ${
                    priority === p.id
                      ? "liquid-glass-pill-active"
                      : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Recommendations */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-hud text-base sm:text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--amber)]" />
            TOP {recommendations.length} LAPTOP PHÙ HỢP NHẤT ĐANG SẴN KHO
          </h2>
          {recommendations.length >= 2 && (
            <Link
              href={`/so-sanh?ids=${recommendations
                .slice(0, 3)
                .map((r) => r.laptop.slug)
                .join(",")}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20"
            >
              <Scale className="h-3.5 w-3.5" />
              So sánh Top 3 máy này
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map(({ laptop, score, reasons }, idx) => (
            <div
              key={laptop.id}
              className="hud-frame hud-chamfer p-3.5 sm:p-4 flex flex-col sm:flex-row gap-3.5 items-start"
            >
              <Link
                href={`/laptop/${laptop.slug}`}
                className="w-full sm:w-40 shrink-0 overflow-hidden rounded-lg border border-[var(--border)]"
              >
                <SmartMedia
                  src={laptop.coverImageUrl}
                  alt={laptop.title}
                  placeholderColor={laptop.placeholderColor}
                  className="aspect-[16/10] w-full"
                />
              </Link>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/laptop/${laptop.slug}`}
                    className="font-hud text-xs sm:text-sm font-bold text-[var(--text)] hover:text-[var(--cyan)] line-clamp-2"
                  >
                    #{idx + 1} {laptop.title}
                  </Link>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-hud text-[11px] font-extrabold ${
                      score >= 80
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                        : score >= 60
                        ? "bg-cyan-500/20 text-[var(--cyan)] border border-cyan-400/40"
                        : "bg-amber-500/20 text-[var(--amber)] border border-amber-400/40"
                    }`}
                  >
                    Khớp {score}%
                  </span>
                </div>

                <div className="font-hud text-sm sm:text-base font-extrabold text-[var(--amber)]">
                  {formatVnd(laptop.price)}
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px] text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--surface-2)] px-2 py-0.5">
                    <Cpu className="h-3 w-3 text-[var(--cyan)]" />
                    {laptop.cpu.split("(")[0].trim()}
                  </span>
                  <span className="rounded bg-[var(--surface-2)] px-2 py-0.5">
                    {laptop.ram.split("(")[0].trim()}
                  </span>
                  <span className="rounded bg-[var(--surface-2)] px-2 py-0.5">
                    {laptop.gpu.split("(")[0].trim()}
                  </span>
                </div>

                {reasons.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {reasons.map((r) => (
                      <span
                        key={r}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10.5px] text-emerald-300"
                      >
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        {r}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href={`/laptop/${laptop.slug}`}
                    className="hud-btn-gold hud-chamfer-sm px-3 py-1 font-hud text-[11px] font-bold uppercase"
                  >
                    Xem chi tiết
                  </Link>
                  <Link
                    href={`/dat-lich?laptopId=${laptop.id}`}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-hud text-[11px] font-bold text-[var(--text)] hover:border-[var(--cyan)]"
                  >
                    Đặt lịch test máy
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
