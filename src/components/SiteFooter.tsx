import React from "react";
import Link from "next/link";
import { MapPin, Phone, Clock, MessageCircle } from "lucide-react";
import type { HeaderCategory, HeaderSetting } from "./SiteHeader";
import { CyberReveal } from "./CyberMotion";

interface SiteFooterProps {
  setting: HeaderSetting & { workingHours: string };
  categories: HeaderCategory[];
  recentLaptops: Array<{ id: string; title: string; slug: string; createdAt: Date | string }>;
}

export function SiteFooter({ setting, categories, recentLaptops }: SiteFooterProps) {
  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)] pb-20 md:pb-0">
      <CyberReveal className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Col 1: Brand & Map CTA */}
          <div className="space-y-3">
            <h3 className="font-hud text-base font-bold text-[var(--amber)]">
              {setting.storeName}
            </h3>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              {setting.tagline}. Chuyên laptop văn phòng, gaming, đồ họa tuyển chọn nguyên zin,
              bao test 7 ngày, bảo hành phần cứng 12 tháng.
            </p>
            <a
              href={setting.googleMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hud-btn-purple hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2.5 font-hud text-xs uppercase tracking-wide"
            >
              <MapPin className="h-4 w-4" />
              CHỈ ĐƯỜNG GOOGLE MAP
            </a>
          </div>

          {/* Col 2: Danh mục laptop */}
          <div>
            <h4 className="font-hud text-sm font-bold text-[var(--text)] mb-3">
              Danh mục laptop
            </h4>
            <ul className="space-y-2 text-sm text-[var(--muted)]">
              <li>
                <Link href="/laptop" className="hover:text-[var(--amber)] transition-colors">
                  Tất cả laptop đang bán
                </Link>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/laptop?category=${cat.slug}`}
                    className="hover:text-[var(--amber)] transition-colors"
                  >
                    {cat.name} ({cat.count})
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Máy mới cập nhật & Dịch vụ */}
          <div>
            <h4 className="font-hud text-sm font-bold text-[var(--text)] mb-3">
              Máy mới cập nhật
            </h4>
            <ul className="space-y-2 text-sm text-[var(--muted)]">
              {recentLaptops.slice(0, 3).map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/laptop/${item.slug}`}
                    className="line-clamp-1 hover:text-cyan-400 transition-colors"
                  >
                    • {item.title}
                  </Link>
                </li>
              ))}
            </ul>
            <h4 className="font-hud text-xs font-bold uppercase tracking-wider text-[var(--amber)] mt-4 mb-2">
              Dịch vụ & Tiện ích
            </h4>
            <ul className="space-y-1.5 text-sm text-[var(--muted)]">
              <li>
                <Link href="/thu-cu-doi-moi" className="hover:text-cyan-400 transition-colors">
                  • Thu cũ đổi mới lên đời
                </Link>
              </li>
              <li>
                <Link href="/dat-lich" className="hover:text-cyan-400 transition-colors">
                  • Đặt lịch hẹn xem máy
                </Link>
              </li>
              <li>
                <Link href="/tra-cuu-don-hang" className="hover:text-cyan-400 transition-colors">
                  • Tra cứu đơn hàng
                </Link>
              </li>
              <li>
                <Link href="/tin-tuc" className="hover:text-cyan-400 transition-colors">
                  • Cẩm nang & Đánh giá Laptop
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Thông tin cửa hàng */}
          <div className="space-y-2.5 text-sm text-[var(--muted)]">
            <h4 className="font-hud text-sm font-bold text-[var(--text)] mb-3">
              Thông tin cửa hàng
            </h4>
            <a
              href={`tel:${setting.phone}`}
              className="flex items-center gap-2 font-hud font-bold text-[var(--amber)] hover:underline"
            >
              <Phone className="h-4 w-4 shrink-0" />
              Hotline / Zalo: {setting.phone}
            </a>
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-cyan-400" />
              <span>{setting.address}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-[var(--teal)]" />
              <span>{setting.workingHours}</span>
            </div>
            <div className="pt-2 flex items-center gap-2">
              <a
                href={setting.zaloUrl || `https://zalo.me/${setting.phone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 font-hud text-xs text-cyan-300 hover:bg-cyan-500/20"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Chat Zalo
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-[var(--border)] pt-5 text-xs text-[var(--muted)]">
          <p>
            © {new Date().getFullYear()} {setting.storeName}. Địa chỉ: {setting.address}.
          </p>
          <p>Hotline hỗ trợ: {setting.phone}</p>
        </div>
      </CyberReveal>
    </footer>
  );
}
