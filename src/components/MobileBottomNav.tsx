"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Laptop, Newspaper, Search, ShoppingCart } from "lucide-react";
import { useStore } from "./StoreProvider";

export function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const { totalItems, openCheckout } = useStore();

  // Hide on admin, checkout, and individual laptop detail pages (which have a sticky buy bar)
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/thanh-toan") ||
    /^\/laptop\/[^/]+/.test(pathname)
  ) {
    return null;
  }

  const navItems = [
    { href: "/", label: "Trang chủ", icon: Home, active: pathname === "/" },
    {
      href: "/laptop",
      label: "Kho máy",
      icon: Laptop,
      active: pathname === "/laptop",
    },
    {
      href: "/tin-tuc",
      label: "Tin tức",
      icon: Newspaper,
      active: pathname.startsWith("/tin-tuc"),
    },
    {
      href: "/tra-cuu-don-hang",
      label: "Tra cứu",
      icon: Search,
      active: pathname.startsWith("/tra-cuu-don-hang"),
    },
  ];

  return (
    <nav
      aria-label="Điều hướng nhanh trên di động"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-cyan-400/30 bg-[var(--surface)]/95 backdrop-blur-lg shadow-[0_-8px_28px_rgba(0,0,0,0.45)]"
    >
      <div className="grid grid-cols-5 h-15 px-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-hud font-bold transition-colors ${
                item.active
                  ? "text-[var(--cyan)]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${
                  item.active ? "text-[var(--cyan)] drop-shadow-[0_0_8px_rgba(37,244,238,0.6)]" : ""
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={openCheckout}
          className="relative flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-hud font-bold text-[var(--amber)]"
        >
          <span className="relative">
            <ShoppingCart className="h-4 w-4" />
            {totalItems > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white">
                {totalItems}
              </span>
            )}
          </span>
          <span>Giỏ hàng</span>
        </button>
      </div>
    </nav>
  );
}
