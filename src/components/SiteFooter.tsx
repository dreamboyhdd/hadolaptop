import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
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
    <footer className="mt-12 border-t border-[var(--border)] bg-[var(--surface)] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_var(--glass-specular)] pb-24 md:pb-8">
      <CyberReveal className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 pb-5 space-y-6">
        {/* Compact Liquid Glass Trust Assurance Bar */}
        <div className="liquid-glass grid grid-cols-2 lg:grid-cols-4 gap-2 rounded-2xl p-2.5 sm:px-4 sm:py-3">
          {assurances.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center justify-start lg:justify-center gap-2 px-1.5 py-1"
              >
                <Icon className={`h-4 w-4 shrink-0 ${item.color}`} />
                <span className="font-hud text-[11px] sm:text-xs font-semibold text-[var(--text)] truncate">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Main Footer Grid: 4 Balanced Columns */}
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-12">
          {/* Col 1: Brand & Quick Actions */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <h3 className="font-hud text-base sm:text-lg font-extrabold text-[var(--amber)]">
                {setting.storeName}
              </h3>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 font-hud text-[10px] font-bold text-emerald-300">
                {shortArea}
              </span>
            </div>
            <p className="text-xs sm:text-[13px] text-[var(--muted)] leading-relaxed max-w-sm">
              {setting.tagline}. {footerDesc}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={`tel:${setting.phone}`}
                className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3 py-1.5 font-hud text-[11px] font-extrabold uppercase"
              >
                <Phone className="h-3.5 w-3.5" />
                {setting.phone}
              </a>
              <a
                href={setting.zaloUrl || `https://zalo.me/${setting.phone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Chat Zalo
              </a>
              <a
                href={setting.googleMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 font-hud text-[11px] font-bold text-[var(--text)] hover:border-cyan-400/70 transition-colors"
              >
                <MapPin className="h-3.5 w-3.5 text-[var(--cyan)]" />
                Bản đồ
              </a>
            </div>
          </div>

          {/* Col 2 & 3: Categories + Services (2-col on mobile, split on desktop) */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-6">
            <div>
              <h4 className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--text)] mb-3">
                Danh mục máy
              </h4>
              <ul className="space-y-2 text-xs sm:text-[13px] text-[var(--muted)]">
                <li>
                  <Link href="/laptop" className="hover:text-[var(--cyan)] transition-colors">
                    Tất cả laptop
                  </Link>
                </li>
                {categories.slice(0, 5).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/laptop?category=${cat.slug}`}
                      className="inline-flex items-center gap-1.5 hover:text-[var(--amber)] transition-colors"
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="text-[10px] opacity-60">({cat.count})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--text)] mb-3">
                Dịch vụ &amp; Hỗ trợ
              </h4>
              <ul className="space-y-2 text-xs sm:text-[13px] text-[var(--muted)]">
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
                  <Link href="/tin-tuc" className="hover:text-[var(--cyan)] transition-colors">
                    Blog &amp; Cẩm nang
                  </Link>
                </li>
                <li>
                  <Link href="/quy-trinh-test" className="hover:text-[var(--cyan)] transition-colors">
                    Quy trình test 15 bước
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Col 4: Store Info */}
          <div className="md:col-span-2 lg:col-span-3 space-y-3 text-xs sm:text-[13px] text-[var(--muted)]">
            <h4 className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--text)]">
              Cửa hàng {shortArea}
            </h4>
            <div className="liquid-glass rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[var(--cyan)]" />
                <span className="leading-snug text-[var(--text)]">{setting.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-[var(--teal)]" />
                <span>{setting.workingHours}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-[var(--amber)]" />
                <a href={`tel:${setting.phone}`} className="font-semibold text-[var(--text)] hover:text-[var(--amber)]">
                  {setting.phone}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Line */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t hairline-border pt-4 text-[11px] sm:text-xs text-[var(--muted)] md:pr-36">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} {setting.storeName} • Laptop tuyển chọn nguyên zin
          </p>
          <p className="text-center sm:text-right opacity-85">
            {setting.address}
          </p>
        </div>
      </CyberReveal>
    </footer>
  );
}
