"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Laptop, MessageCircle, Newspaper, Phone } from "lucide-react";

export function MobileBottomNav({ phone = "0817762211" }: { phone?: string }) {
  const pathname = usePathname() || "/";

  // Hide on admin, checkout, and laptop detail pages (which have a dedicated sticky buy bar)
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/thanh-toan") ||
    /^\/laptop\/[^/]+/.test(pathname)
  ) {
    return null;
  }

  const openChat = () => {
    window.dispatchEvent(new CustomEvent("tb-open-chat"));
  };

  return (
    <nav
      aria-label="Điều hướng nhanh & Chat trên di động"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 select-none overflow-x-clip"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="relative h-[60px] w-full">
        {/* Single unified iOS Liquid Glass background with exact S-curve cradle */}
        <div
          aria-hidden="true"
          className="pointer-events-none ios-glass-curved-dock absolute inset-0 rounded-t-2xl"
        />

        {/* Floating Center Circular Chat Button inside Notch */}
        <button
          type="button"
          onClick={openChat}
          aria-label="Chat trực tiếp với shop"
          className="group absolute -top-[22px] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center focus:outline-none"
        >
          <span className="relative flex h-[50px] w-[50px] items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 via-teal-400 to-emerald-400 text-slate-950 shadow-[0_6px_22px_rgba(34,211,238,0.5)] ring-4 ring-cyan-400/20 group-active:scale-95 transition-transform">
            <span className="absolute -right-0.5 top-0.5 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-85" />
              <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-slate-950 bg-[var(--amber)]" />
            </span>
            <MessageCircle className="h-5 w-5 stroke-[2.4]" />
          </span>
          <span className="mt-1 rounded-full bg-[var(--surface-2)]/90 border border-cyan-400/35 px-2.5 py-0.5 font-hud text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--cyan)] backdrop-blur-md shadow-sm">
            Chat ngay
          </span>
        </button>

        {/* Side Navigation Items (2 Left + Center Spacer + 2 Right) */}
        <div className="relative z-10 grid h-full grid-cols-5 items-center px-1">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-hud font-bold transition-colors ${
              pathname === "/" ? "text-[var(--cyan)]" : "text-[var(--muted)]"
            }`}
          >
            <Home className="h-4 w-4" />
            <span>Trang chủ</span>
          </Link>

          <Link
            href="/laptop"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-hud font-bold transition-colors ${
              pathname === "/laptop" ? "text-[var(--cyan)]" : "text-[var(--muted)]"
            }`}
          >
            <Laptop className="h-4 w-4" />
            <span>Kho máy</span>
          </Link>

          <div aria-hidden="true" />

          <Link
            href="/tin-tuc"
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-hud font-bold transition-colors ${
              pathname.startsWith("/tin-tuc")
                ? "text-[var(--cyan)]"
                : "text-[var(--muted)]"
            }`}
          >
            <Newspaper className="h-4 w-4" />
            <span>Tin tức</span>
          </Link>

          <a
            href={`tel:${phone}`}
            aria-label={`Gọi ngay ${phone}`}
            title={`Gọi ${phone}`}
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-hud font-bold text-[var(--amber)] hover:brightness-110 transition-all"
          >
            <Phone className="h-4 w-4" />
            <span>Gọi ngay</span>
          </a>
        </div>
      </div>
    </nav>
  );
}
