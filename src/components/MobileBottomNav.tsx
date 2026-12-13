"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Laptop, MessageCircle, Phone } from "lucide-react";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";

function ZaloIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      <path d="M9 9h6l-6 6h6" />
    </svg>
  );
}

export function MobileBottomNav({
  phone = DEFAULT_BRAND.phone,
  zaloUrl,
}: {
  phone?: string;
  zaloUrl?: string;
}) {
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

  const resolvedZaloUrl = zaloUrl?.trim() || `https://zalo.me/${phone}`;

  return (
    <nav
      aria-label="Điều hướng nhanh & Liên hệ trên di động"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 select-none overflow-x-clip"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="relative h-[60px] w-full">
        {/* Single unified iOS Liquid Glass background with exact S-curve cradle */}
        <div
          aria-hidden="true"
          className="pointer-events-none ios-glass-curved-dock absolute inset-0 rounded-t-2xl"
        />

        {/* Floating Center Circular Call Button inside Notch */}
        <a
          href={`tel:${phone}`}
          aria-label={`Gọi ngay ${phone}`}
          title={`Gọi ${phone}`}
          className="group absolute -top-[22px] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center focus:outline-none"
        >
          <span className="relative flex h-[50px] w-[50px] items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 via-teal-400 to-emerald-400 text-slate-950 shadow-[0_6px_22px_rgba(34,211,238,0.5)] ring-4 ring-cyan-400/20 group-active:scale-95 transition-transform">
            <span className="absolute -right-0.5 top-0.5 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-85" />
              <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-slate-950 bg-[var(--amber)]" />
            </span>
            <Phone className="h-5 w-5 stroke-[2.4]" />
          </span>
          <span className="mt-1 rounded-full bg-[var(--surface-2)] border border-cyan-400/35 px-2.5 py-0.5 font-hud text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--cyan)] backdrop-blur-md shadow-sm">
            Gọi ngay
          </span>
        </a>

        {/* Navigation Items: Trang chủ - Kho máy - [Gọi ngay] - Chat ngay - Zalo */}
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

          <button
            type="button"
            onClick={openChat}
            aria-label="Chat trực tiếp với shop"
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-hud font-bold text-[var(--muted)] hover:text-[var(--cyan)] active:text-[var(--cyan)] transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Chat ngay</span>
          </button>

          <a
            href={resolvedZaloUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat Zalo với shop"
            title="Chat Zalo với shop"
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-hud font-bold text-[var(--muted)] hover:text-[var(--cyan)] active:text-[var(--cyan)] transition-colors"
          >
            <ZaloIcon className="h-4 w-4" />
            <span>Zalo</span>
          </a>
        </div>
      </div>
    </nav>
  );
}
