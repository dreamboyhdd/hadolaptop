"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Search,
  ShoppingCart,
  Menu,
  X,
  Phone,
  MapPin,
  Laptop,
  Sun,
  Moon,
  User,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { useStore } from "./StoreProvider";
import { SmartMedia } from "./SmartMedia";
import { formatVnd } from "@/lib/format";

export interface HeaderCategory {
  id: string;
  name: string;
  slug: string;
  badgeLabel: string;
  count: number;
}

export interface HeaderSetting {
  storeName: string;
  tagline: string;
  phone: string;
  zaloUrl: string;
  address: string;
  googleMapUrl: string;
  announcementText: string;
  workingHours?: string;
}

interface SearchResultItem {
  id: string;
  title: string;
  slug: string;
  price: number;
  brand: string;
  cpu: string;
  coverImageUrl: string | null;
  placeholderColor: string;
}

interface SiteHeaderProps {
  setting: HeaderSetting;
  logoUrl: string | null;
  logoColor: string;
  categories: HeaderCategory[];
  recentLaptops?: Array<{ id: string; title: string; slug: string; price: number }>;
}

export function SiteHeader({
  setting,
  logoUrl,
  logoColor,
  categories,
  recentLaptops = [],
}: SiteHeaderProps) {
  const { totalItems, theme, toggleTheme, user } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifSeen, setNotifSeen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [desktopDropdownOpen, setDesktopDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searching, setSearching] = useState(false);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const desktopSearchRef = useRef<HTMLDivElement | null>(null);
  const desktopInputRef = useRef<HTMLInputElement | null>(null);

  // Close notification popover on outside click or Escape
  useEffect(() => {
    if (!notifOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [notifOpen]);

  // Close desktop search dropdown on outside click
  useEffect(() => {
    if (!desktopDropdownOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        desktopSearchRef.current &&
        !desktopSearchRef.current.contains(e.target as Node)
      ) {
        setDesktopDropdownOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [desktopDropdownOpen]);

  // Global Cmd/Ctrl+K to focus search and Escape to close overlays
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setNotifOpen(false);
        if (window.innerWidth >= 768 && desktopInputRef.current) {
          desktopInputRef.current.focus();
          setDesktopDropdownOpen(true);
        } else {
          setMobileSearchOpen((prev) => !prev);
        }
      } else if (e.key === "Escape") {
        setDesktopDropdownOpen(false);
        desktopInputRef.current?.blur();
        setMobileSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const isSearchActive = desktopDropdownOpen || mobileSearchOpen;

  useEffect(() => {
    if (!isSearchActive) return;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/laptops?q=${encodeURIComponent(searchQuery)}&limit=8`
        );
        const data = await res.json();
        setSearchResults(data.laptops || []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, isSearchActive]);

  const notifCount = Math.max(recentLaptops.length, 1);

  const renderSearchResults = (onSelect: () => void) => {
    if (searching) {
      return <p className="py-6 text-center text-xs text-[var(--muted)]">Đang tìm kiếm...</p>;
    }
    if (searchResults.length === 0) {
      return (
        <p className="py-6 text-center text-xs text-[var(--muted)]">
          Không tìm thấy laptop phù hợp từ khóa.
        </p>
      );
    }
    return searchResults.map((item) => (
      <Link
        key={item.id}
        href={`/laptop/${item.slug}`}
        onClick={onSelect}
        className="flex items-center gap-3 rounded-xl border border-transparent bg-[var(--surface-2)]/80 p-2.5 hover:border-cyan-400/60 transition-colors"
      >
        <SmartMedia
          src={item.coverImageUrl}
          alt={item.title}
          placeholderColor={item.placeholderColor}
          compact
          className="h-11 w-16 shrink-0 rounded-lg"
        />
        <div className="min-w-0 flex-1">
          <div className="font-hud text-xs font-bold text-[var(--text)] line-clamp-1">
            {item.title}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--muted)]">
            <span className="font-hud font-bold text-[var(--amber)]">
              {formatVnd(item.price)}
            </span>
            <span className="truncate">• {item.cpu}</span>
          </div>
        </div>
      </Link>
    ));
  };

  return (
    <>
      <header
        className="sticky top-0 z-30 border-b border-cyan-400/35 backdrop-blur-xl shadow-[0_4px_26px_rgba(37,244,238,0.09)] relative"
        style={{ backgroundColor: "var(--header-bg)" }}
      >
        {/* Subtle static neon bottom hairline */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/75 to-transparent"
        />
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-3 sm:px-6 py-2.5">
          {/* Left: Brand Logo */}
          <Link href="/" className="group flex items-center gap-2.5 min-w-0 shrink-0">
            <SmartMedia
              src={logoUrl}
              alt={setting.storeName}
              placeholderColor={logoColor}
              compact
              className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-xl border border-cyan-400/55 shadow-[0_0_14px_rgba(37,244,238,0.22)] group-hover:border-cyan-300 transition-colors"
            />
            <div className="leading-tight min-w-0">
              <div className="font-hud text-sm sm:text-base font-extrabold tracking-wide text-[var(--amber)] drop-shadow-[0_0_10px_rgba(242,177,52,0.25)] truncate">
                {setting.storeName}
              </div>
              <div className="text-[11px] text-[var(--muted)] hidden sm:block truncate max-w-[200px] lg:max-w-[240px]">
                {setting.address}
              </div>
            </div>
          </Link>

          {/* Center (Desktop md+): Cyberpunk Neon Live Search Bar */}
          <div
            ref={desktopSearchRef}
            className="relative hidden md:block flex-1 max-w-md lg:max-w-lg mx-auto"
          >
            <div
              className={`flex h-10 items-center gap-2.5 hud-chamfer-sm border bg-[var(--surface-2)]/90 px-3.5 transition-all duration-200 ${
                desktopDropdownOpen
                  ? "border-cyan-400 ring-2 ring-cyan-400/25 shadow-[0_0_20px_rgba(37,244,238,0.22)]"
                  : "border-cyan-400/35 shadow-[inset_0_0_12px_rgba(34,211,238,0.06)] hover:border-cyan-400/70"
              }`}
            >
              <Search className="h-4 w-4 text-cyan-400 shrink-0" />
              <input
                ref={desktopInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => {
                  setNotifOpen(false);
                  setDesktopDropdownOpen(true);
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDesktopDropdownOpen(true);
                }}
                placeholder="Tìm laptop theo tên, hãng, CPU, GPU..."
                aria-label="Tìm kiếm laptop"
                className="w-full bg-transparent text-xs sm:text-sm text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    desktopInputRef.current?.focus();
                  }}
                  aria-label="Xóa từ khóa"
                  className="flex h-5 w-5 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="hidden lg:inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-hud text-[10px] text-[var(--muted)] shrink-0">
                  Ctrl K
                </kbd>
              )}
            </div>

            <AnimatePresence>
              {desktopDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute left-0 right-0 top-full mt-2 rounded-2xl border border-cyan-400/40 bg-[var(--surface)] p-3 shadow-2xl z-40"
                >
                  <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-[var(--muted)]">
                    <span>
                      {searchQuery.trim()
                        ? `Kết quả cho "${searchQuery.trim()}"`
                        : "Gợi ý laptop nổi bật"}
                    </span>
                    <Link
                      href={
                        searchQuery.trim()
                          ? `/laptop?q=${encodeURIComponent(searchQuery.trim())}`
                          : "/laptop"
                      }
                      onClick={() => setDesktopDropdownOpen(false)}
                      className="font-hud font-semibold text-cyan-300 hover:underline"
                    >
                      Xem tất cả →
                    </Link>
                  </div>
                  <div className="max-h-80 overflow-y-auto space-y-1.5 pr-0.5">
                    {renderSearchResults(() => setDesktopDropdownOpen(false))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Clean Action Cluster */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Mobile Search Icon */}
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setMobileSearchOpen(true);
              }}
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-cyan-400 hover:border-cyan-400 transition-colors"
              aria-label="Tìm kiếm laptop"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Notifications (Click outside or ESC closes) */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setDesktopDropdownOpen(false);
                  setNotifOpen((v) => !v);
                  setNotifSeen(true);
                }}
                className={`relative flex h-9 w-9 items-center justify-center hud-chamfer-sm border transition-all duration-200 ${
                  notifOpen
                    ? "border-cyan-400 bg-cyan-500/20 text-[var(--amber)] shadow-[0_0_14px_var(--neon-shadow)]"
                    : "border-cyan-400/35 bg-[var(--surface-2)]/90 text-[var(--amber)] hover:border-cyan-400 hover:bg-cyan-500/12 hover:shadow-[0_0_14px_var(--neon-shadow)]"
                }`}
                aria-label="Thông báo máy mới"
                aria-expanded={notifOpen}
              >
                <Bell className="h-4 w-4" />
                {!notifSeen && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#ff2d2d] px-1 text-[10px] font-bold text-white shadow">
                    {notifCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    role="dialog"
                    aria-label="Thông báo cửa hàng"
                    className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-96 rounded-2xl border border-cyan-400/40 bg-[var(--surface)] p-3.5 shadow-2xl z-40"
                  >
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-[var(--amber)]" />
                        <span className="font-hud text-xs font-bold uppercase tracking-wide text-[var(--text)]">
                          Thông báo & Máy mới về
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label="Đóng thông báo"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {setting.announcementText && (
                      <div className="mt-2.5 rounded-xl border border-cyan-400/25 bg-cyan-500/10 px-3 py-2 text-xs text-[var(--text)] leading-relaxed">
                        {setting.announcementText}
                      </div>
                    )}

                    {recentLaptops.length > 0 && (
                      <div className="mt-3 space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                        {recentLaptops.slice(0, 5).map((item) => (
                          <Link
                            key={item.id}
                            href={`/laptop/${item.slug}`}
                            onClick={() => setNotifOpen(false)}
                            className="flex items-center justify-between gap-2 rounded-xl border border-transparent bg-[var(--surface-2)]/80 px-3 py-2 text-xs hover:border-cyan-400/50 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="font-hud font-semibold text-[var(--text)] line-clamp-1">
                                {item.title}
                              </div>
                              <div className="mt-0.5 font-hud text-[11px] font-bold text-[var(--amber)]">
                                {formatVnd(item.price)}
                              </div>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                          </Link>
                        ))}
                      </div>
                    )}

                    <div className="mt-3 border-t border-[var(--border)] pt-2.5 text-center">
                      <Link
                        href="/laptop"
                        onClick={() => setNotifOpen(false)}
                        className="inline-flex items-center gap-1 font-hud text-[11px] font-bold text-cyan-300 hover:underline"
                      >
                        Xem tất cả laptop mới về →
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Theme Toggle (Desktop) */}
            <button
              type="button"
              onClick={toggleTheme}
              className="hidden md:flex h-9 w-9 items-center justify-center hud-chamfer-sm border border-cyan-400/35 bg-[var(--surface-2)]/90 text-[var(--amber)] hover:border-cyan-400 hover:bg-cyan-500/12 hover:shadow-[0_0_14px_var(--neon-shadow)] transition-all duration-200"
              aria-label={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
              title={theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Cart Button */}
            <Link
              href="/thanh-toan"
              onClick={() => {
                setNotifOpen(false);
                setDesktopDropdownOpen(false);
              }}
              className="group relative flex h-9 items-center justify-center gap-2 hud-chamfer-sm border border-[var(--amber)]/65 bg-[var(--amber)]/15 px-3 sm:px-3.5 font-hud text-xs font-bold uppercase tracking-wide text-[var(--amber)] shadow-[0_0_16px_rgba(242,177,52,0.18)] hover:bg-[var(--amber)] hover:text-slate-950 hover:border-[var(--amber)] hover:shadow-[0_0_22px_rgba(242,177,52,0.45)] active:scale-[0.98] transition-all duration-200"
              aria-label="Mở trang giỏ hàng và thanh toán"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Giỏ hàng</span>
              {totalItems > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--amber)] px-1.5 text-[10px] font-extrabold text-slate-950 group-hover:bg-slate-950 group-hover:text-[var(--amber)] transition-colors">
                  {totalItems}
                </span>
              )}
            </Link>

            {/* Desktop Customer Account / Login */}
            {user ? (
              <Link
                href="/tai-khoan"
                className="group hidden md:inline-flex h-9 items-center gap-2 hud-chamfer-sm border border-cyan-400/50 bg-cyan-500/10 pl-1.5 pr-3 font-hud text-xs font-bold text-[var(--text)] shadow-[0_0_14px_rgba(37,244,238,0.14)] hover:border-cyan-300 hover:bg-cyan-500/20 hover:shadow-[0_0_18px_rgba(37,244,238,0.3)] max-w-[185px] active:scale-[0.98] transition-all duration-200"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-6 w-6 shrink-0 rounded-full object-cover border border-cyan-400/70"
                  />
                ) : (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-cyan-400/50 bg-cyan-500/20 text-[11px] font-extrabold text-[var(--cyan)]">
                    {(user.name || "U").trim().charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="truncate">{user.name}</span>
              </Link>
            ) : (
              <Link
                href="/tai-khoan/dang-nhap"
                className="hidden md:inline-flex h-9 items-center gap-1.5 hud-chamfer-sm border border-cyan-400/60 bg-cyan-500/15 px-3.5 font-hud text-xs font-bold uppercase tracking-wide text-[var(--cyan)] shadow-[0_0_14px_rgba(37,244,238,0.16)] hover:bg-cyan-400 hover:text-slate-950 hover:border-cyan-300 hover:shadow-[0_0_20px_rgba(37,244,238,0.45)] active:scale-[0.98] transition-all duration-200"
              >
                <User className="h-3.5 w-3.5 shrink-0" />
                <span>Đăng nhập</span>
              </Link>
            )}

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setMobileMenuOpen((v) => !v);
              }}
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
              aria-label="Mở menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Desktop Secondary Service Navigation Strip */}
        <nav
          aria-label="Điều hướng nhanh dịch vụ"
          className="hidden md:block border-t border-[var(--border)]/50 bg-[var(--surface)]/75"
        >
          <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4 sm:px-6 text-xs">
            <div className="flex items-center gap-5">
              <Link
                href="/laptop"
                className="font-hud font-semibold text-[var(--text)] hover:text-cyan-400 transition-colors"
              >
                Kho máy tuyển chọn
              </Link>
              <Link
                href="/thu-cu-doi-moi"
                className="font-hud font-semibold text-[var(--amber)] hover:text-cyan-300 transition-colors"
              >
                Thu cũ đổi mới
              </Link>
              <Link
                href="/dat-lich"
                className="font-hud font-medium text-[var(--muted)] hover:text-cyan-400 transition-colors"
              >
                Đặt lịch xem máy
              </Link>
              <Link
                href="/tra-cuu-don-hang"
                className="font-hud font-medium text-[var(--muted)] hover:text-cyan-400 transition-colors"
              >
                Tra cứu đơn hàng
              </Link>
              <Link
                href="/quy-trinh-test"
                className="font-hud font-medium text-[var(--teal)] hover:text-cyan-300 transition-colors"
              >
                Test 15 bước
              </Link>
              <Link
                href="/tin-tuc"
                className="font-hud font-medium text-[var(--muted)] hover:text-cyan-400 transition-colors"
              >
                Blog & Cẩm nang
              </Link>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-[11px] font-mono text-[var(--muted)]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--teal)] animate-pulse" />
              <span>{setting.workingHours}</span>
            </div>
          </div>
        </nav>

        {/* Mobile Quick-Service Strip (high-intent links visible without opening drawer) */}
        <nav
          aria-label="Dịch vụ nhanh trên điện thoại"
          className="md:hidden border-t border-[var(--border)]/50 bg-[var(--surface)]/80"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3 py-1.5 text-[11px]">
            <Link
              href="/laptop"
              className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 font-hud font-semibold text-[var(--text)]"
            >
              Kho máy
            </Link>
            <Link
              href="/thu-cu-doi-moi"
              className="shrink-0 rounded-full border border-amber-400/45 bg-amber-500/12 px-2.5 py-1 font-hud font-bold text-[var(--amber)]"
            >
              Thu cũ đổi mới
            </Link>
            <Link
              href="/dat-lich"
              className="shrink-0 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1 font-hud font-semibold text-[var(--cyan)]"
            >
              Đặt lịch xem máy
            </Link>
            <Link
              href="/quy-trinh-test"
              className="shrink-0 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-1 font-hud font-semibold text-[var(--teal)]"
            >
              Test 15 bước
            </Link>
            <Link
              href="/tra-cuu-don-hang"
              className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 font-hud text-[var(--muted)]"
            >
              Tra cứu đơn
            </Link>
            <Link
              href="/tin-tuc"
              className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 font-hud text-[var(--muted)]"
            >
              Cẩm nang
            </Link>
          </div>
        </nav>

        {/* Mobile Dropdown Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden overflow-hidden border-t border-[var(--border)] bg-[var(--surface)]"
            >
              <div className="px-4 py-3 space-y-2">
                <Link
                  href="/laptop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl bg-[var(--surface-2)] px-3 py-2.5 font-hud text-xs font-bold text-[var(--amber)]"
                >
                  <span className="flex items-center gap-2">
                    <Laptop className="h-4 w-4" /> Tất cả laptop đang bán
                  </span>
                  <span>→</span>
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/laptop?category=${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-[var(--text)] hover:bg-[var(--surface-2)]"
                  >
                    <span>{cat.name}</span>
                    <span className="font-hud text-xs text-[var(--muted)]">{cat.count} máy</span>
                  </Link>
                ))}
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <Link
                    href="/thu-cu-doi-moi"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-center font-hud text-xs font-bold text-[var(--amber)]"
                  >
                    Thu cũ đổi mới
                  </Link>
                  <Link
                    href="/dat-lich"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3 py-2 text-center font-hud text-xs font-bold text-cyan-300"
                  >
                    Đặt lịch xem máy
                  </Link>
                  <Link
                    href="/tra-cuu-don-hang"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-center font-hud text-xs text-[var(--text)]"
                  >
                    Tra cứu đơn
                  </Link>
                  <Link
                    href="/tin-tuc"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-center font-hud text-xs text-[var(--text)]"
                  >
                    Blog & Cẩm nang
                  </Link>
                  <Link
                    href="/quy-trinh-test"
                    onClick={() => setMobileMenuOpen(false)}
                    className="col-span-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-center font-hud text-xs font-semibold text-[var(--teal)]"
                  >
                    Quy trình kiểm định 15 bước
                  </Link>
                </div>
                <div className="my-2 border-t border-[var(--border)] pt-2 flex flex-col gap-2">
                  <a
                    href={`tel:${setting.phone}`}
                    className="flex items-center gap-2 rounded-xl bg-[var(--teal)]/15 px-3 py-2 font-hud text-xs font-bold text-[var(--teal)]"
                  >
                    <Phone className="h-4 w-4" /> Gọi tư vấn: {setting.phone}
                  </a>
                  <a
                    href={setting.googleMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-xs text-cyan-400"
                  >
                    <MapPin className="h-4 w-4" /> Chỉ đường Google Map ({setting.address})
                  </a>
                  <Link
                    href={user ? "/tai-khoan" : "/tai-khoan/dang-nhap"}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300"
                  >
                    <span className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      {user ? `Tài khoản: ${user.name}` : "Đăng nhập / Đăng ký"}
                    </span>
                    <span>→</span>
                  </Link>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="flex items-center justify-between rounded-xl bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)]"
                  >
                    <span className="flex items-center gap-2">
                      {theme === "dark" ? (
                        <Sun className="h-4 w-4 text-[var(--amber)]" />
                      ) : (
                        <Moon className="h-4 w-4 text-cyan-400" />
                      )}
                      {theme === "dark" ? "Chuyển giao diện Sáng" : "Chuyển giao diện Tối"}
                    </span>
                    <span className="font-hud text-[10px] text-[var(--muted)]">
                      {theme === "dark" ? "DARK" : "LIGHT"}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Search Modal Overlay */}
      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[90] flex items-start justify-center bg-black/75 p-4 pt-16 backdrop-blur-sm md:hidden"
            onClick={() => setMobileSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-xl hud-frame hud-chamfer p-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
                <Search className="h-5 w-5 text-cyan-400 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên máy, hãng, CPU, RAM..."
                  className="w-full bg-transparent text-sm text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
                />
                <button
                  type="button"
                  onClick={() => setMobileSearchOpen(false)}
                  className="rounded px-2 py-1 text-xs text-[var(--muted)] hover:text-[var(--text)]"
                >
                  Đóng
                </button>
              </div>

              <div className="mt-3 max-h-[60vh] overflow-y-auto space-y-2">
                {renderSearchResults(() => setMobileSearchOpen(false))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
