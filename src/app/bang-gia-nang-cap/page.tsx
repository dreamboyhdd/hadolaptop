import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarCheck,
  Cpu,
  HardDrive,
  HelpCircle,
  Phone,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { getStoreShellData } from "@/lib/store-data";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SocialShareBar } from "@/components/SocialShareBar";
import { JsonLd } from "@/components/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  resolveOgImageUrl,
  toAbsoluteUrl,
} from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import { deriveShortArea } from "@/lib/brand-defaults";
import { parseUpgradeGroupsJson } from "@/lib/upgrade-warranty-config";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { setting, slotMap } = await getStoreShellData();
  const shortArea = deriveShortArea(setting.shortArea, setting.address, setting.storeName);
  const title = `Bảng Giá Nâng Cấp RAM, SSD & Vệ Sinh Laptop Lấy Ngay ${shortArea}`;
  const description = `Dịch vụ nâng cấp RAM DDR4/DDR5, ổ cứng SSD NVMe, vệ sinh tra keo tản nhiệt PTM7950/MX-4 lấy ngay trong 15–30 phút tại ${setting.storeName} (${setting.address}).`;
  const canonicalPath = "/bang-gia-nang-cap";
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

const UPGRADE_GROUPS = [
  {
    title: "Nâng cấp RAM Laptop (Chính hãng Samsung / SK Hynix / Crucial)",
    icon: Cpu,
    items: [
      { name: "RAM DDR4 8GB Bus 2666 / 3200MHz", price: "450.000đ – 550.000đ", warranty: "BH 12 tháng", note: "Miễn phí công lắp" },
      { name: "RAM DDR4 16GB Bus 3200MHz", price: "850.000đ – 990.000đ", warranty: "BH 12 tháng", note: "Chạy Dual-Channel cực mượt" },
      { name: "RAM DDR5 8GB Bus 4800 / 5600MHz", price: "650.000đ – 790.000đ", warranty: "BH 12 tháng", note: "Cho laptop Gen 12/13/14 & Ryzen 6000+" },
      { name: "RAM DDR5 16GB Bus 4800 / 5600MHz", price: "1.150.000đ – 1.350.000đ", warranty: "BH 12 tháng", note: "Tối ưu đồ họa & đa nhiệm nặng" },
    ],
  },
  {
    title: "Nâng cấp Ổ cứng SSD M.2 NVMe Tốc Độ Cao",
    icon: HardDrive,
    items: [
      { name: "SSD NVMe 256GB Gen 3x4", price: "550.000đ – 650.000đ", warranty: "BH 12–36 tháng", note: "Hỗ trợ cài Windows & chép dữ liệu" },
      { name: "SSD NVMe 512GB Gen 3x4 / Gen 4x4", price: "950.000đ – 1.190.000đ", warranty: "BH 12–36 tháng", note: "Tốc độ đọc 3000–5000 MB/s" },
      { name: "SSD NVMe 1TB Gen 4x4", price: "1.650.000đ – 1.950.000đ", warranty: "BH 36 tháng", note: "Thoải mái cài game AAA & lưu video" },
    ],
  },
  {
    title: "Vệ sinh, Tra keo tản nhiệt & Bảo dưỡng",
    icon: Wrench,
    items: [
      { name: "Vệ sinh quạt + Tra keo tản nhiệt Arctic MX-4 / MX-6", price: "150.000đ", warranty: "Miễn phí cho máy mua tại shop", note: "Giảm 5–12°C khi full load" },
      { name: "Tra tấm tản nhiệt Honeywell PTM7950 (Laptop Gaming)", price: "250.000đ", warranty: "Bền bỉ 1–2 năm", note: "Chuyên trị dòng gaming hiệu năng cao" },
      { name: "Cài đặt Windows bản quyền số + Driver + Phần mềm cơ bản", price: "100.000đ", warranty: "Miễn phí cho khách mua máy", note: "Lấy ngay trong 20 phút" },
    ],
  },
];

export default async function UpgradePricingPage() {
  const [shell, rawSetting] = await Promise.all([
    getStoreShellData(),
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { upgradePricingJson: true },
    }),
  ]);
  const upgradeGroups = parseUpgradeGroupsJson(rawSetting?.upgradePricingJson);
  const logoSlot = shell.slotMap.get("store_logo");
  const shortArea = deriveShortArea(
    shell.setting.shortArea,
    shell.setting.address,
    shell.setting.storeName
  );

  const faqs = [
    {
      question: "Nâng cấp RAM và SSD laptop mất bao lâu? Có xem trực tiếp được không?",
      answer:
        "Thời gian lắp đặt chỉ từ 10–20 phút. Khách hàng ngồi xem kỹ thuật viên thao tác trực tiếp và kiểm tra thông số trên máy trước khi thanh toán.",
    },
    {
      question: "Khách mua máy tại shop nâng cấp RAM/SSD có được ưu đãi không?",
      answer:
        `Có! Khách mua laptop tại ${shell.setting.storeName} được ưu đãi thu lại thanh RAM/SSD cũ bù chênh lệch cực tiết kiệm và miễn phí hoàn toàn công lắp đặt.`,
    },
  ];

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: "Trang chủ", path: "/" },
      { name: "Bảng giá nâng cấp RAM & SSD", path: "/bang-gia-nang-cap" },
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-6 py-6 sm:py-8 space-y-6">
        <section className="hud-frame hud-chamfer p-5 sm:p-7 space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/12 px-3 py-0.5 font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--cyan)]">
            <Wrench className="h-3.5 w-3.5" />
            DỊCH VỤ PHẦN CỨNG LẤY NGAY • {shortArea.toUpperCase()}
          </span>
          <h1 className="text-xl sm:text-3xl font-extrabold hud-gradient-text">
            Bảng Giá Nâng Cấp RAM, SSD NVMe &amp; Vệ Sinh Laptop
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed max-w-3xl">
            Nâng cấp lấy ngay trong 15–30 phút, khách ngồi xem trực tiếp kỹ thuật viên thao tác tại{" "}
            <strong className="text-[var(--text)]">{shell.setting.address}</strong>. Hỗ trợ thu cũ RAM/SSD zin theo máy bù chênh lệch tiết kiệm.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              href="/dat-lich"
              className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-4 py-2 font-hud text-xs font-bold uppercase"
            >
              <CalendarCheck className="h-4 w-4" />
              Đặt lịch nâng cấp ngay
            </Link>
            <a
              href={`tel:${shell.setting.phone}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-4 py-2 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20"
            >
              <Phone className="h-4 w-4" />
              Tư vấn tương thích: {shell.setting.phone}
            </a>
          </div>
          <SocialShareBar
            title="Bảng giá nâng cấp RAM, SSD NVMe & Vệ sinh laptop lấy ngay"
            path="/bang-gia-nang-cap"
          />
        </section>

        <div className="space-y-5">
          {upgradeGroups.map((group) => {
            const Icon =
              group.iconKey === "cpu"
                ? Cpu
                : group.iconKey === "ssd"
                ? HardDrive
                : Wrench;
            return (
              <section key={group.title} className="hud-frame hud-chamfer p-4 sm:p-5 space-y-3">
                <h2 className="font-hud text-sm sm:text-base font-bold text-[var(--amber)] flex items-center gap-2 border-b border-[var(--border)] pb-2.5">
                  <Icon className="h-4 w-4 text-[var(--cyan)]" />
                  {group.title}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b hairline-border text-[var(--muted)] font-hud text-[11px] uppercase">
                        <th className="py-2 pr-3">Hạng mục linh kiện / Dịch vụ</th>
                        <th className="py-2 px-3">Giá tham khảo</th>
                        <th className="py-2 px-3">Bảo hành</th>
                        <th className="py-2 pl-3">Ghi chú</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.items.map((item) => (
                        <tr key={item.name} className="border-b hairline-border last:border-b-0">
                          <td className="py-2.5 pr-3 font-semibold text-[var(--text)]">
                            {item.name}
                          </td>
                          <td className="py-2.5 px-3 font-hud font-bold text-[var(--amber)] whitespace-nowrap">
                            {item.price}
                          </td>
                          <td className="py-2.5 px-3 text-emerald-300 whitespace-nowrap">
                            {item.warranty}
                          </td>
                          <td className="py-2.5 pl-3 text-[var(--muted)]">{item.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>

        <section className="hud-frame hud-chamfer p-4 sm:p-6 space-y-3">
          <h2 className="font-hud text-sm sm:text-base font-bold text-[var(--cyan)] flex items-center gap-2">
            <HelpCircle className="h-4 w-4" />
            Câu hỏi thường gặp về nâng cấp phần cứng
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-3.5 space-y-1.5"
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
          <div className="pt-2 flex items-center gap-2 text-xs text-[var(--muted)]">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>
              Giá linh kiện có thể dao động nhẹ theo thời điểm thị trường — vui lòng liên hệ shop để chốt giá tốt nhất kèm ưu đãi thu cũ đổi mới.
            </span>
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
