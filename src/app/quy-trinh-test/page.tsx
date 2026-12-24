import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BatteryCharging,
  CalendarClock,
  CheckCircle2,
  Cpu,
  HardDrive,
  Laptop,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd } from "@/components/JsonLd";
import { buildBreadcrumbJsonLd, buildFaqJsonLd, buildShareMetadata } from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import {
  parseTestProcessConfig,
  TEST_PHASE_ACCENT_CLASSES,
  type TestPhaseAccentKey,
  type TestPhaseIconKey,
} from "@/lib/test-process-config";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting, slotMap } = await getStoreShellData();
  const activeSiteUrl = await resolvePublicSiteUrl(setting.siteUrl);
  return buildShareMetadata({
    title: "Quy Trình Kiểm Định Laptop 15 Bước & Cam Kết Minh Bạch",
    description: `Chi tiết 15 bước test phần cứng, màn hình, pin, SSD, stress CPU/GPU và kiểm tra Service Tag trước khi lên kệ tại ${setting.storeName}.`,
    canonicalPath: "/quy-trinh-test",
    siteUrl: activeSiteUrl,
    storeName: setting.storeName,
    defaultImageUrl:
      slotMap.get("seo_og_default")?.imageUrl || DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
  });
}

const ICON_MAP: Record<TestPhaseIconKey, React.ComponentType<{ className?: string }>> = {
  shield: ShieldCheck,
  monitor: Monitor,
  cpu: Cpu,
  battery: BatteryCharging,
  refresh: RefreshCw,
  wrench: Wrench,
};

const HIGHLIGHT_ICON_COLOR: Record<TestPhaseAccentKey, string> = {
  cyan: "text-[var(--cyan)]",
  amber: "text-[var(--amber)]",
  purple: "text-purple-300",
  teal: "text-[var(--teal)]",
};

export default async function TestProcessPage() {
  const { setting, slotMap, categories, recentLaptops } = await getStoreShellData();
  const logoSlot = slotMap.get("store_logo");
  const config = parseTestProcessConfig(setting.testProcessJson);

  const resolveStoreTokens = (text: string) =>
    text
      .replace(/\{storeName\}/gi, setting.storeName)
      .replace(/\{address\}/gi, setting.address)
      .replace(/\{phone\}/gi, setting.phone);

  const resolvedFaqs = config.faqs.map((item) => ({
    question: resolveStoreTokens(item.question),
    answer: resolveStoreTokens(item.answer),
  }));

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Quy trình Test 15 bước", path: "/quy-trinh-test" },
    ],
    setting.siteUrl
  );
  const faqJsonLd = buildFaqJsonLd(resolvedFaqs);

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={faqJsonLd} />

      <SiteHeader
        setting={setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={categories}
        recentLaptops={recentLaptops}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
        {/* Hero Banner */}
        <section className="hud-frame hud-chamfer p-5 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/45 bg-emerald-500/12 px-3 py-1 font-hud text-xs font-bold text-[var(--teal)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {resolveStoreTokens(config.heroBadge).toUpperCase()}
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight hud-gradient-text">
            {resolveStoreTokens(config.heroTitle)}
          </h1>

          <p className="max-w-3xl text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
            {resolveStoreTokens(config.heroSubtitle)}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {config.highlights.map((item, idx) => {
              const Icon = ICON_MAP[item.iconKey] || ShieldCheck;
              const iconColor = HIGHLIGHT_ICON_COLOR[item.accentKey] || "text-[var(--cyan)]";
              return (
                <div key={idx} className="liquid-glass rounded-2xl p-3.5 flex items-center gap-3">
                  <Icon className={`h-5 w-5 shrink-0 ${iconColor}`} />
                  <div>
                    <div className="font-hud text-xs font-bold text-[var(--text)]">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4 Phases x 15 Steps */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {config.phases.map((group, idx) => {
            const PhaseIcon = ICON_MAP[group.iconKey] || ShieldCheck;
            const accentClass =
              TEST_PHASE_ACCENT_CLASSES[group.accentKey] || TEST_PHASE_ACCENT_CLASSES.cyan;
            return (
              <section
                key={`${group.phase}-${idx}`}
                className="hud-frame hud-chamfer p-4 sm:p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-hud text-[11px] font-bold ${accentClass}`}
                    >
                      <PhaseIcon className="h-3.5 w-3.5" />
                      {group.phase}
                    </span>
                    <h2 className="mt-2 font-hud text-base sm:text-lg font-bold text-[var(--text)]">
                      {group.title}
                    </h2>
                  </div>
                </div>

                <div className="space-y-3">
                  {group.steps.map((step, sIdx) => (
                    <div
                      key={`${step.num}-${sIdx}`}
                      className="liquid-glass flex items-start gap-3 rounded-xl p-3"
                    >
                      <span className="liquid-glass-pill-active flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-hud text-xs font-extrabold">
                        {step.num}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-sm font-bold text-[var(--text)]">
                          {step.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--muted)] leading-relaxed">
                          {step.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Service Tag + 5-min COD Check Guide */}
        <section className="hud-frame hud-chamfer p-5 sm:p-7 space-y-4">
          <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
            <HardDrive className="h-5 w-5 text-[var(--amber)]" />
            <h2 className="font-hud text-base sm:text-lg font-bold text-[var(--text)]">
              {config.codCheckTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {config.codCheckTips.map((tip, idx) => (
              <div
                key={idx}
                className="liquid-glass flex items-start gap-2.5 rounded-xl p-3.5 text-xs sm:text-sm text-[var(--text)]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--teal)] mt-0.5" />
                <span className="leading-relaxed">{tip}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/laptop?inStock=1"
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-5 py-2.5 font-hud text-xs uppercase tracking-wider"
            >
              <Laptop className="h-4 w-4" />
              Xem Máy Đã Test Sẵn Hàng
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/test"
              className="hud-btn-cyan hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2.5 font-hud text-xs font-bold"
            >
              <Wrench className="h-4 w-4" />
              Mở Công Cụ Test Laptop Online
            </Link>
            <Link
              href="/dat-lich"
              className="liquid-glass-pill hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2.5 font-hud text-xs font-bold text-[var(--text)]"
            >
              <CalendarClock className="h-4 w-4 text-[var(--cyan)]" />
              Đặt Lịch Xem & Test Trực Tiếp
            </Link>
            <Link
              href="/thu-cu-doi-moi"
              className="liquid-glass-pill hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2.5 font-hud text-xs font-bold text-[var(--text)]"
            >
              <Sparkles className="h-4 w-4 text-[var(--amber)]" />
              Thu Cũ Đổi Mới
            </Link>
          </div>
        </section>

        {/* Mini FAQ matching FAQPage JSON-LD */}
        <section className="hud-frame hud-chamfer p-5 sm:p-6 space-y-3">
          <h2 className="font-hud text-base font-bold text-[var(--cyan)] border-b hairline-border pb-2.5">
            {config.faqTitle}
          </h2>
          <div className="space-y-3">
            {resolvedFaqs.map((item, idx) => (
              <div
                key={idx}
                className="liquid-glass rounded-xl p-3.5"
              >
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text)]">
                  {item.question}
                </h3>
                <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter
        setting={setting}
        categories={categories}
        recentLaptops={recentLaptops}
      />
    </div>
  );
}
