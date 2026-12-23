import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  HelpCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd } from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  resolveOgImageUrl,
  toAbsoluteUrl,
} from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import { parseWarrantyPolicyJson } from "@/lib/upgrade-warranty-config";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting, slotMap } = await getStoreShellData();
  const title = "Chính Sách Bảo Hành & Bao Test Đổi Trả 7 Ngày";
  const description = `Minh bạch chính sách bao test 7 ngày đổi trả miễn phí, bảo hành phần cứng 1–12 tháng và hỗ trợ cài đặt trọn đời tại ${setting.storeName} (${setting.address}).`;
  const canonicalPath = "/chinh-sach-bao-hanh";
  const activeSiteUrl = await resolvePublicSiteUrl(setting.siteUrl);
  const ogImage = resolveOgImageUrl(
    slotMap.get("seo_og_default")?.imageUrl,
    DEFAULT_SLOT_IMAGE_MAP.seo_og_default,
    activeSiteUrl
  );

  return {
    title,
    description,
    alternates: { canonical: toAbsoluteUrl(canonicalPath, activeSiteUrl) },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "vi_VN",
      siteName: setting.storeName,
      url: toAbsoluteUrl(canonicalPath, activeSiteUrl),
      images: ogImage ? [{ url: ogImage, width: 1200, height: 630, alt: title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function WarrantyPolicyPage() {
  const [shell, rawSetting] = await Promise.all([
    getStoreShellData(),
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { warrantyPolicyJson: true },
    }),
  ]);
  const policy = parseWarrantyPolicyJson(rawSetting?.warrantyPolicyJson);
  const logoSlot = shell.slotMap.get("store_logo");

  const faqs = policy.faqs;

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Chính sách bảo hành & Đổi trả", path: "/chinh-sach-bao-hanh" },
    ],
    shell.setting.siteUrl
  );
  const faqJsonLd = buildFaqJsonLd(faqs);

  return (
    <div className="min-h-screen flex flex-col hud-hex-bg">
      <JsonLd data={breadcrumbJsonLd} />
      {faqJsonLd && <JsonLd data={faqJsonLd} />}

      <SiteHeader
        setting={shell.setting}
        logoUrl={logoSlot?.imageUrl || null}
        logoColor={logoSlot?.placeholderColor || "#142747"}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 sm:px-6 py-6 sm:py-8 space-y-6">
        <section className="hud-frame hud-chamfer p-5 sm:p-7 space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/12 px-3 py-0.5 font-hud text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            CAM KẾT MINH BẠCH TẠI {shell.setting.storeName.toUpperCase()}
          </span>
          <h1 className="text-xl sm:text-3xl font-extrabold hud-gradient-text">
            Chính Sách Bảo Hành &amp; Bao Test Đổi Trả 7 Ngày
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
            {policy.intro}
          </p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="hud-frame hud-chamfer p-5 space-y-2.5">
            <RefreshCw className="h-6 w-6 text-emerald-400" />
            <h2 className="font-hud text-sm sm:text-base font-bold text-[var(--text)]">
              {policy.testDaysTitle}
            </h2>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              {policy.testDaysDesc}
            </p>
          </div>

          <div className="hud-frame hud-chamfer p-5 space-y-2.5">
            <ShieldCheck className="h-6 w-6 text-[var(--amber)]" />
            <h2 className="font-hud text-sm sm:text-base font-bold text-[var(--text)]">
              {policy.hardwareTitle}
            </h2>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              {policy.hardwareDesc}
            </p>
          </div>

          <div className="hud-frame hud-chamfer p-5 space-y-2.5">
            <Wrench className="h-6 w-6 text-[var(--cyan)]" />
            <h2 className="font-hud text-sm sm:text-base font-bold text-[var(--text)]">
              {policy.softwareTitle}
            </h2>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              {policy.softwareDesc}
            </p>
          </div>
        </div>

        <section className="hud-frame hud-chamfer p-5 sm:p-6 space-y-3 text-xs sm:text-sm text-[var(--text)]">
          <h2 className="font-hud text-sm sm:text-base font-bold text-[var(--amber)] border-b border-[var(--border)] pb-2">
            Điều kiện tiếp nhận bảo hành
          </h2>
          <ul className="space-y-2 text-[var(--muted)]">
            {policy.conditions.map((cond) => (
              <li key={cond} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{cond}</span>
              </li>
            ))}
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>Địa chỉ tiếp nhận: <strong className="text-[var(--text)]">{shell.setting.address}</strong> ({shell.setting.workingHours}).</span>
            </li>
          </ul>
          <div className="flex flex-wrap gap-2.5 pt-2">
            <a
              href={`tel:${shell.setting.phone}`}
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold uppercase"
            >
              <Phone className="h-3.5 w-3.5" />
              Hotline bảo hành: {shell.setting.phone}
            </a>
            <Link
              href="/quy-trinh-test"
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-4 py-2 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20"
            >
              Xem quy trình test 15 bước
            </Link>
          </div>
        </section>

        <section className="hud-frame hud-chamfer p-5 sm:p-6 space-y-3">
          <h2 className="font-hud text-sm sm:text-base font-bold text-[var(--cyan)] flex items-center gap-2">
            <HelpCircle className="h-4 w-4" />
            Câu hỏi thường gặp về bảo hành
          </h2>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3.5 space-y-1"
              >
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text)]">
                  {faq.question}
                </h3>
                <p className="text-xs text-[var(--muted)] leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter
        setting={shell.setting}
        categories={shell.categories}
        recentLaptops={shell.recentLaptops}
      />
    </div>
  );
}
