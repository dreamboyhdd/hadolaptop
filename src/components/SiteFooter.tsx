import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { HeaderCategory, HeaderSetting } from "./SiteHeader";
import { CyberReveal } from "./CyberMotion";
import { FooterVisitCounter } from "./FooterVisitCounter";
import { StoreSubscribeBox } from "./StoreSubscribeBox";
import { WebPushSubscribeButton } from "./AnalyticsAndMonitoring";
import { deriveShortArea } from "@/lib/brand-defaults";

interface SiteFooterProps {
  setting: HeaderSetting & {
    workingHours: string;
    shortArea?: string;
    footerDescription?: string;
  };
  categories: HeaderCategory[];
  recentLaptops: Array<{ id: string; title: string; slug: string; createdAt: Date | string }>;
}

export function SiteFooter({ setting, categories }: SiteFooterProps) {
  const shortArea = deriveShortArea(
    setting.shortArea,
    setting.address,
    setting.storeName
  );
  const footerDesc =
    setting.footerDescription?.trim() ||
    "Chuyên laptop văn phòng, kỹ thuật, gaming & đồ họa tuyển chọn nguyên zin, minh bạch từng linh kiện.";
  const assurances = [
    { icon: CheckCircle2, label: "Test kỹ 15 bước", color: "text-[var(--cyan)]" },
    { icon: RefreshCw, label: "Bao test 7 ngày", color: "text-emerald-400" },
    { icon: ShieldCheck, label: "Bảo hành từ 1 đến 12 tháng", color: "text-[var(--amber)]" },
    { icon: Truck, label: "Freeship nội thành 20km", color: "text-purple-300" },
  ];

  return (
    <footer className="mt-8 border-t border-[var(--border)] bg-[var(--surface)] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_var(--glass-specular)] pb-20 md:pb-4">
      <CyberReveal className="mx-auto max-w-7xl px-4 sm:px-6 pt-3 pb-3 space-y-3">
        {/* Compact Liquid Glass Trust Assurance Bar */}
        <div className="liquid-glass grid grid-cols-2 md:grid-cols-4 gap-1.5 rounded-xl px-3 py-1.5">
          {assurances.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center justify-start md:justify-center gap-1.5 px-1 py-0.5"
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${item.color}`} />
                <span className="font-hud text-[11px] font-semibold text-[var(--text)] truncate">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Main Footer Grid: 3 Compact Balanced Columns */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12 items-start">
          {/* Col 1: Brand, Store Address & Quick Actions */}
          <div className="md:col-span-4 space-y-2">
            <div className="flex items-center gap-2">
              <h3 className="font-hud text-sm sm:text-base font-extrabold text-[var(--amber)]">
                {setting.storeName}
              </h3>
              <span className="badge-stock rounded-full border px-2 py-0.5 font-hud text-[10px] font-bold">
                {shortArea}
              </span>
            </div>
            <p className="text-xs text-[var(--muted)] leading-relaxed line-clamp-2">
              {setting.tagline}. {footerDesc}
            </p>
            <div className="space-y-1 text-[11px] text-[var(--muted)]">
              <div className="flex items-start gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--cyan)]" />
                <span className="text-[var(--text)]">{setting.address}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                <span>{setting.workingHours}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <a
                href={`tel:${setting.phone}`}
                className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1 px-2.5 py-1 font-hud text-[11px] font-extrabold uppercase"
              >
                <Phone className="h-3 w-3" />
                {setting.phone}
              </a>
              <a
                href={setting.zaloUrl || `https://zalo.me/${setting.phone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
              >
                <MessageCircle className="h-3 w-3" />
                Zalo
              </a>
              {setting.facebookUrl?.trim() && (
                <a
                  href={setting.facebookUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--fb-border)] bg-[var(--fb-bg)] px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--fb-text)] hover:brightness-110 transition-all"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-3 w-3 shrink-0"
                    aria-hidden="true"
                  >
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                  Facebook
                </a>
              )}
              <a
                href={setting.googleMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--text)] hover:border-cyan-400/70 transition-colors"
              >
                <MapPin className="h-3 w-3 text-[var(--cyan)]" />
                Bản đồ
              </a>
              <WebPushSubscribeButton />
            </div>
          </div>

          {/* Col 2: Categories + Services (Compact 2-column) */}
          <div className="md:col-span-4 grid grid-cols-2 gap-3">
            <div>
              <h4 className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--text)] mb-1.5">
                Danh mục máy
              </h4>
              <ul className="space-y-1 text-[11.5px] text-[var(--muted)]">
                <li>
                  <Link href="/laptop" className="hover:text-[var(--cyan)] transition-colors">
                    Tất cả laptop
                  </Link>
                </li>
                {categories.slice(0, 6).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/laptop?category=${cat.slug}`}
                      className="inline-flex items-center gap-1 hover:text-[var(--amber)] transition-colors"
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="text-[10px] opacity-60">({cat.count})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--text)] mb-1.5">
                Dịch vụ &amp; Hỗ trợ
              </h4>
              <ul className="space-y-1 text-[11.5px] text-[var(--muted)]">
                <li>
                  <Link href="/thu-cu-doi-moi" className="hover:text-[var(--cyan)] transition-colors">
                    Thu cũ đổi mới
                  </Link>
                </li>
                <li>
                  <Link href="/dat-lich" className="hover:text-[var(--cyan)] transition-colors">
                    Đặt lịch xem máy
                  </Link>
                </li>
                <li>
                  <Link href="/tra-cuu-don-hang" className="hover:text-[var(--cyan)] transition-colors">
                    Tra cứu đơn hàng
                  </Link>
                </li>
                <li>
                  <Link href="/so-sanh" className="hover:text-[var(--cyan)] transition-colors">
                    So sánh Laptop
                  </Link>
                </li>
                <li>
                  <Link href="/test" className="hover:text-[var(--cyan)] transition-colors">
                    Test Laptop Online
                  </Link>
                </li>
                <li>
                  <Link href="/tin-tuc" className="hover:text-[var(--cyan)] transition-colors">
                    Blog &amp; Cẩm nang
                  </Link>
                </li>
                <li>
                  <Link href="/chinh-sach-bao-hanh" className="hover:text-[var(--cyan)] transition-colors">
                    Chính sách bảo hành
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Col 3: Subscribe New Laptop / Price Drop / Flash Sale */}
          <div className="md:col-span-4 space-y-2">
            <StoreSubscribeBox />
          </div>
        </div>

        {/* Collapsible SEO Brand & Niche Internal Links */}
        <details className="group border-t hairline-border pt-2 text-[10.5px]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-0.5 text-[11px] font-hud font-semibold text-[var(--muted)] hover:text-[var(--text)] select-none">
            <span>Khám phá nhanh theo thương hiệu &amp; nhu cầu (16 danh mục)</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <div className="mt-2 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-hud font-bold uppercase tracking-wider text-[var(--muted)] mr-1">
                Thương hiệu:
              </span>
              {[
                { slug: "dell", label: "Laptop Dell" },
                { slug: "lenovo", label: "Lenovo ThinkPad / Legion" },
                { slug: "asus", label: "ASUS ROG / TUF" },
                { slug: "hp", label: "Laptop HP" },
                { slug: "acer", label: "Acer Nitro" },
                { slug: "apple", label: "MacBook" },
                { slug: "msi", label: "MSI Gaming" },
                { slug: "lg", label: "LG Gram" },
              ].map((b) => (
                <Link
                  key={b.slug}
                  href={`/thuong-hieu/${b.slug}`}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface-2)]/70 px-2.5 py-0.5 text-[var(--muted)] hover:border-[var(--amber)] hover:text-[var(--amber)] transition-colors"
                >
                  {b.label}
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-hud font-bold uppercase tracking-wider text-[var(--muted)] mr-1">
                Tìm kiếm phổ biến:
              </span>
              {[
                { slug: "laptop-gaming-duoi-15-trieu", label: "Laptop Gaming < 15tr" },
                { slug: "laptop-gaming-tan-binh", label: "Laptop Gaming Tân Bình" },
                { slug: "laptop-do-hoa-rtx", label: "Laptop Đồ Họa RTX" },
                { slug: "laptop-cho-dan-it-lap-trinh", label: "Laptop Dân IT" },
                { slug: "laptop-van-phong-sinh-vien", label: "Laptop Văn Phòng" },
                { slug: "laptop-mong-nhe-duoi-1-4kg", label: "Ultrabook < 1.4kg" },
                { slug: "laptop-duoi-10-trieu", label: "Laptop < 10tr" },
                { slug: "laptop-cu-nguyen-zin-hcm", label: "Laptop Cũ TP.HCM" },
              ].map((item) => (
                <Link
                  key={item.slug}
                  href={`/mua-laptop/${item.slug}`}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface-2)]/70 px-2.5 py-0.5 text-[var(--muted)] hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </details>

        {/* Bottom Legal Line & Live Visit Counter */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-2.5 border-t hairline-border pt-3 text-[11px] text-[var(--muted)] md:pr-36">
          <p className="text-center md:text-left">
            © {new Date().getFullYear()} {setting.storeName} • Laptop tuyển chọn nguyên zin
          </p>
          <FooterVisitCounter />
        </div>
      </CyberReveal>
    </footer>
  );
}
