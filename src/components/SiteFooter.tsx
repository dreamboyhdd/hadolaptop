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

interface SiteFooterProps {
  setting: HeaderSetting & { workingHours: string };
  categories: HeaderCategory[];
  recentLaptops: Array<{ id: string; title: string; slug: string; createdAt: Date | string }>;
}

export function SiteFooter({ setting, categories, recentLaptops }: SiteFooterProps) {
  const assurances = [
    { icon: CheckCircle2, label: "Test kỹ 15 bước", color: "text-[var(--cyan)]" },
    { icon: RefreshCw, label: "Bao test 7 ngày", color: "text-emerald-400" },
    { icon: ShieldCheck, label: "Bảo hành đến 12 tháng", color: "text-[var(--amber)]" },
    { icon: Truck, label: "Freeship nội thành 20km", color: "text-purple-300" },
  ];

  return (
    <footer className="mt-14 border-t border-[var(--border)] bg-gradient-to-b from-[var(--surface)] to-[var(--bg)] pb-24 md:pb-14">
      <CyberReveal className="mx-auto max-w-7xl px-3.5 sm:px-6 pt-8 pb-6 space-y-8">
        {/* Top Trust Assurance Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {assurances.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 py-2.5"
              >
                <Icon className={`h-4 w-4 shrink-0 ${item.color}`} />
                <span className="font-hud text-[11px] sm:text-xs font-bold text-[var(--text)]">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Main Footer Columns: Brand + 2-col Mobile Links + Store Info */}
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-hud text-base sm:text-lg font-extrabold text-[var(--amber)]">
                {setting.storeName}
              </h3>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 font-hud text-[10px] font-bold text-emerald-300">
                Uy tín • Tân Bình
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
              {setting.tagline}. Chuyên laptop văn phòng, kỹ thuật, gaming &amp; đồ họa
              tuyển chọn nguyên zin, minh bạch từng linh kiện.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={`tel:${setting.phone}`}
                className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3.5 py-2 font-hud text-xs font-extrabold uppercase"
              >
                <Phone className="h-3.5 w-3.5" />
                Gọi {setting.phone}
              </a>
              <a
                href={setting.googleMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 font-hud text-xs font-bold text-[var(--cyan)] hover:border-cyan-400/70 transition-colors"
              >
                <MapPin className="h-3.5 w-3.5" />
                Google Map
              </a>
            </div>
          </div>

          {/* Mobile 2-Column Links: Categories + Services */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-5">
            <div>
              <h4 className="font-hud text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text)] mb-3">
                Danh mục máy
              </h4>
              <ul className="space-y-2 text-xs sm:text-sm text-[var(--muted)]">
                <li>
                  <Link href="/laptop" className="hover:text-[var(--cyan)] transition-colors">
                    Tất cả laptop
                  </Link>
                </li>
                {categories.slice(0, 6).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/laptop?category=${cat.slug}`}
                      className="flex items-center justify-between gap-1 hover:text-[var(--amber)] transition-colors"
                    >
                      <span className="truncate">{cat.name}</span>
                      <span className="text-[11px] opacity-65">({cat.count})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-hud text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text)] mb-3">
                Dịch vụ &amp; Hỗ trợ
              </h4>
              <ul className="space-y-2 text-xs sm:text-sm text-[var(--muted)]">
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

          {/* Store Address & Recent Updates */}
          <div className="lg:col-span-3 space-y-3 text-xs sm:text-sm text-[var(--muted)]">
            <h4 className="font-hud text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text)]">
              Liên hệ trực tiếp
            </h4>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/55 p-3 space-y-2">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-[var(--cyan)]" />
                <span className="leading-snug text-[var(--text)]">{setting.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-[var(--teal)]" />
                <span>{setting.workingHours}</span>
              </div>
              <div className="pt-1 flex flex-wrap items-center gap-2">
                <a
                  href={setting.zaloUrl || `https://zalo.me/${setting.phone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> Chat Zalo ngay
                </a>
              </div>
            </div>

            {recentLaptops.length > 0 && (
              <div className="hidden lg:block pt-1 space-y-1">
                <div className="font-hud text-[10px] uppercase tracking-wider text-[var(--amber)]">
                  Mới cập nhật
                </div>
                {recentLaptops.slice(0, 2).map((item) => (
                  <Link
                    key={item.id}
                    href={`/laptop/${item.slug}`}
                    className="block truncate text-xs hover:text-[var(--cyan)] transition-colors"
                  >
                    • {item.title}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Legal Line */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t hairline-border pt-4 text-[11px] sm:text-xs text-[var(--muted)] md:pr-36">
          <p className="text-center sm:text-left">
            © 2026 {setting.storeName} • {setting.address}
          </p>
          <p className="font-hud text-[var(--cyan)]">Hotline hỗ trợ: {setting.phone}</p>
        </div>
      </CyberReveal>
    </footer>
  );
}
