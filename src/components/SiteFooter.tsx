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
import { FooterVisitCounter } from "./FooterVisitCounter";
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
      <CyberReveal className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 pb-3 space-y-4">
        {/* Compact Liquid Glass Trust Assurance Bar */}
        <div className="liquid-glass grid grid-cols-2 md:grid-cols-4 gap-1.5 rounded-xl px-3 py-2">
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

        {/* Main Footer Grid: 3 Compact Balanced Columns from md+ */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12 items-start">
          {/* Col 1: Brand & Quick Actions */}
          <div className="md:col-span-4 space-y-2">
            <div className="flex items-center gap-2">
              <h3 className="font-hud text-sm sm:text-base font-extrabold text-[var(--amber)]">
                {setting.storeName}
              </h3>
              <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2 py-0.5 font-hud text-[10px] font-bold text-emerald-300">
                {shortArea}
              </span>
            </div>
            <p className="text-xs text-[var(--muted)] leading-relaxed line-clamp-2">
              {setting.tagline}. {footerDesc}
            </p>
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
              <a
                href={setting.googleMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--text)] hover:border-cyan-400/70 transition-colors"
              >
                <MapPin className="h-3 w-3 text-[var(--cyan)]" />
                Bản đồ
              </a>
            </div>
          </div>

          {/* Col 2: Categories + Services */}
          <div className="md:col-span-4 grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--text)] mb-2">
                Danh mục máy
              </h4>
              <ul className="space-y-1 text-xs text-[var(--muted)]">
                <li>
                  <Link href="/laptop" className="hover:text-[var(--cyan)] transition-colors">
                    Tất cả laptop
                  </Link>
                </li>
                {categories.slice(0, 8).map((cat) => (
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
              <h4 className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--text)] mb-2">
                Dịch vụ &amp; Hỗ trợ
              </h4>
              <ul className="space-y-1 text-xs text-[var(--muted)]">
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
                <li>
                  <Link href="/test" className="hover:text-[var(--cyan)] transition-colors">
                    Test Laptop Online
                  </Link>
                </li>
                <li>
                  <Link href="/so-sanh" className="hover:text-[var(--cyan)] transition-colors">
                    So sánh Laptop
                  </Link>
                </li>
                <li>
                  <Link href="/tu-van-cau-hinh" className="hover:text-[var(--cyan)] transition-colors">
                    Tư vấn theo Game/App
                  </Link>
                </li>
                <li>
                  <Link href="/bang-gia-nang-cap" className="hover:text-[var(--cyan)] transition-colors">
                    Bảng giá nâng cấp RAM/SSD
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

          {/* Col 3: Store Info */}
          <div className="md:col-span-4 space-y-2 text-xs text-[var(--muted)]">
            <h4 className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--text)]">
              Cửa hàng {shortArea}
            </h4>
            <div className="liquid-glass rounded-xl p-3 space-y-1.5">
              <div className="flex items-start gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--cyan)]" />
                <span className="leading-snug text-[var(--text)]">{setting.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                <span>{setting.workingHours}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--amber)]" />
                <a href={`tel:${setting.phone}`} className="font-semibold text-[var(--text)] hover:text-[var(--amber)]">
                  {setting.phone}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* SEO Brand & Niche Internal Links Strip */}
        <div className="space-y-2 border-t hairline-border pt-3 text-[11px]">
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
