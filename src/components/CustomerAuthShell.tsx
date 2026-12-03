"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Laptop,
  MapPinCheck,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";

interface CustomerAuthShellProps {
  mode: "login" | "register";
  title: string;
  subtitle: string;
  error?: string;
  children: React.ReactNode;
}

const MEMBER_PERKS = [
  {
    icon: PackageCheck,
    title: "Theo dõi đơn hàng tức thì",
    desc: "Cập nhật trạng thái xác nhận, đóng gói và vận chuyển theo thời gian thực.",
  },
  {
    icon: MapPinCheck,
    title: "Đặt hàng nhanh 1 chạm",
    desc: "Tự động điền họ tên, số điện thoại và địa chỉ giao hàng mặc định.",
  },
  {
    icon: Wrench,
    title: "Hậu mãi & nâng cấp trọn đời",
    desc: "Tra cứu lịch sử bảo hành, vệ sinh tra keo miễn phí và ưu đãi RAM/SSD.",
  },
  {
    icon: ShieldCheck,
    title: "Bảo mật & đồng bộ Google",
    desc: "Hỗ trợ đăng nhập Google hoặc Email/SĐT với phiên bảo mật dài hạn.",
  },
];

export default function CustomerAuthShell({
  mode,
  title,
  subtitle,
  error,
  children,
}: CustomerAuthShellProps) {
  return (
    <div className="relative min-h-screen overflow-hidden hud-hex-bg flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      {/* Ambient HUD glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[var(--teal)]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[var(--amber)]/12 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-5xl space-y-4">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]/80 px-3 py-1.5 text-xs font-medium text-[var(--cyan)] hover:border-[var(--cyan)]/60 hover:bg-[var(--surface2)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Về trang chủ
          </Link>
          <Link
            href="/laptop"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--amber)] transition-colors"
          >
            <Laptop className="h-3.5 w-3.5" />
            Khám phá kho Laptop
          </Link>
        </div>

        {/* Split Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="hud-frame hud-chamfer overflow-hidden shadow-2xl"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Showcase Panel */}
            <div className="lg:col-span-5 relative flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[var(--border)] bg-gradient-to-br from-[var(--surface2)]/95 via-[var(--surface)]/95 to-[var(--surface)] p-6 sm:p-8">
              <div className="space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--teal)]/35 bg-[var(--teal)]/10 px-3 py-1 text-[11px] font-hud uppercase tracking-wider text-[var(--cyan)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--amber)]" />
                  TB Computer // Member Hub
                </div>

                <div>
                  <h2 className="text-2xl sm:text-[26px] font-extrabold leading-tight text-[var(--text)]">
                    Trải nghiệm mua Laptop{" "}
                    <span className="text-[var(--amber)]">chuẩn kỹ thuật</span>
                  </h2>
                  <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
                    Đăng nhập để quản lý đơn hàng, lưu thông tin nhận hàng và nhận
                    hỗ trợ kỹ thuật ưu tiên từ đội ngũ TB Computer.
                  </p>
                </div>

                {/* Perks list (compact on mobile, full on desktop) */}
                <div className="hidden sm:grid grid-cols-1 gap-3 pt-2">
                  {MEMBER_PERKS.map((perk) => {
                    const Icon = perk.icon;
                    return (
                      <div
                        key={perk.title}
                        className="flex items-start gap-3 rounded-xl border border-[var(--border)]/80 bg-[var(--bg)]/45 p-3"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--teal)]/30 bg-[var(--teal)]/12 text-[var(--cyan)]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[var(--text)]">
                            {perk.title}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-[var(--muted)]">
                            {perk.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="hidden lg:flex items-center justify-between pt-6 mt-6 border-t border-[var(--border)]/70 text-[11px] font-hud text-[var(--muted)]">
                <span>TEST KỸ 100% TRƯỚC KHI GIAO</span>
                <span className="text-[var(--teal)]">SSL SECURED</span>
              </div>
            </div>

            {/* Right Form Panel */}
            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-5 bg-[var(--surface)]/80">
              {/* Segmented Auth Mode Switcher */}
              <div className="grid grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-1">
                <Link
                  href="/tai-khoan/dang-nhap"
                  className={`rounded-lg py-2 text-center text-xs sm:text-sm font-bold transition-all ${
                    mode === "login"
                      ? "bg-[var(--amber)] text-slate-950 shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/tai-khoan/dang-ky"
                  className={`rounded-lg py-2 text-center text-xs sm:text-sm font-bold transition-all ${
                    mode === "register"
                      ? "bg-[var(--amber)] text-slate-950 shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  Đăng ký tài khoản
                </Link>
              </div>

              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text)]">
                  {title}
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
                  {subtitle}
                </p>
              </div>

              {/* Google OAuth */}
              <a
                href="/api/auth/google"
                className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm hover:bg-slate-100 active:scale-[0.99] transition-all"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                {mode === "login"
                  ? "Đăng nhập nhanh với Google"
                  : "Đăng ký nhanh với Google"}
              </a>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[var(--border)]" />
                <span className="mx-3 shrink-0 text-[11px] font-hud uppercase tracking-wider text-[var(--muted)]">
                  Hoặc dùng Email / SĐT
                </span>
                <div className="flex-grow border-t border-[var(--border)]" />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {children}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
