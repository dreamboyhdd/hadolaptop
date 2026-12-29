"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarClock,
  ChevronDown,
  Clock,
  CreditCard,
  Heart,
  Search,
  ShoppingCart,
  Menu,
  Newspaper,
  PackageSearch,
  Repeat,
  Scale,
  ShieldCheck,
  Wand2,
  Wrench,
  X,
  Phone,
  MapPin,
  Laptop,
  Sun,
  Moon,
  User,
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
  facebookUrl?: string;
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
  categories: _categories,
  recentLaptops = [],
}: SiteHeaderProps) {
  const pathname = usePathname() || "/";
  const { totalItems, wishlistIds, theme, toggleTheme, user, openAuthModal } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [desktopDropdownOpen, setDesktopDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searching, setSearching] = useState(false);

  const desktopSearchRef = useRef<HTMLDivElement | null>(null);
  const desktopInputRef = useRef<HTMLInputElement | null>(null);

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
        className="liquid-glass-pill flex items-center gap-3 rounded-xl p-2.5"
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
        className="sticky top-0 z-40 border-b border-[var(--border)] shadow-[0_8px_28px_rgba(0,0,0,0.14)]"
      >
        {/* Backdrop blur on dedicated background layer so child popovers can blur the page behind them */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 backdrop-blur-2xl backdrop-saturate-150"
          style={{ backgroundColor: "var(--header-bg)" }}
        />
        {/* Subtle Liquid Glass top/bottom gradient rim */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-[var(--cyan)]/60 to-transparent"
        />
        <div className="mx-auto flex h-14 md:h-auto max-w-7xl items-center justify-between gap-2 md:gap-4 px-3 sm:px-6 md:pt-2.5 md:pb-2">
          {/* Left: Brand Logo */}
          <Link href="/" className="group flex items-center gap-2 md:gap-2.5 min-w-0 flex-1 md:flex-initial">
            <SmartMedia
              src={logoUrl}
              alt={setting.storeName}
              placeholderColor={logoColor}
              compact
              className="h-8 w-8 md:h-10 md:w-10 shrink-0 rounded-lg md:rounded-xl border border-cyan-400/55 shadow-[0_0_14px_rgba(37,244,238,0.22)] group-hover:border-cyan-300 transition-colors"
            />
            <div className="leading-tight min-w-0">
              <div className="font-hud text-[13.5px] sm:text-sm md:text-base font-extrabold tracking-wide text-[var(--amber)] drop-shadow-[0_0_10px_rgba(242,177,52,0.25)] truncate">
                {setting.storeName}
              </div>
              <div className="text-[11px] text-[var(--muted)] hidden md:block truncate max-w-[200px] lg:max-w-[240px]">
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
              className={`flex h-10 items-center gap-2.5 hud-chamfer-sm border bg-[var(--input-bg)] backdrop-blur-md px-3.5 transition-all duration-200 shadow-[inset_0_1px_0_var(--glass-specular)] ${
                desktopDropdownOpen
                  ? "border-[var(--cyan)] ring-2 ring-cyan-400/25 shadow-[0_0_22px_var(--neon-shadow)]"
                  : "border-[var(--cyan-border)] hover:border-[var(--cyan)]"
              }`}
            >
              <Search className="h-4 w-4 text-cyan-400 shrink-0" />
              <input
                ref={desktopInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setDesktopDropdownOpen(true)}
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
                  className="liquid-glass-elevated absolute left-0 right-0 top-full mt-2 rounded-2xl p-3 z-40"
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

          {/* Right: Clean Action Cluster (3 roomy controls on mobile so brand title never clips; full bar on md+) */}
          <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
            {/* Mobile Search Icon */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setMobileSearchOpen(true);
              }}
              className="liquid-glass-pill md:hidden flex h-10 w-10 items-center justify-center hud-chamfer-sm text-[var(--cyan)] hover:border-[var(--cyan)] transition-colors"
              aria-label="Tìm kiếm laptop"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Theme Toggle (Desktop; moved into Mobile Menu Drawer on < md) */}
            <button
              type="button"
              onClick={toggleTheme}
              className="liquid-glass-pill hidden md:flex h-9 w-9 items-center justify-center hud-chamfer-sm text-[var(--amber)]"
              aria-label={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
              title={theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Wishlist Button (Desktop; moved into Mobile Menu Drawer on < md) */}
            <Link
              href="/yeu-thich"
              onClick={() => {
                setMobileMenuOpen(false);
                setDesktopDropdownOpen(false);
              }}
              className="relative hidden md:flex h-9 w-9 items-center justify-center hud-chamfer-sm border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-rose-400/60 hover:text-rose-400 transition-colors"
              aria-label="Danh sách sản phẩm yêu thích"
              title="Sản phẩm yêu thích"
            >
              <Heart className={`h-4 w-4 ${wishlistIds.length > 0 ? "text-rose-400 fill-rose-400" : ""}`} />
              {wishlistIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9.5px] font-extrabold text-white shadow">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            {/* Cart Button */}
            <Link
              href="/thanh-toan"
              onClick={() => {
                setMobileMenuOpen(false);
                setDesktopDropdownOpen(false);
              }}
              className="group relative flex h-10 w-10 md:h-9 md:w-auto items-center justify-center gap-2 hud-chamfer-sm border border-[var(--amber)]/65 bg-[var(--amber)]/15 md:px-3.5 font-hud text-xs font-bold uppercase tracking-wide text-[var(--amber)] shadow-[0_0_16px_rgba(242,177,52,0.18)] hover:bg-[var(--amber)] hover:text-slate-950 hover:border-[var(--amber)] hover:shadow-[0_0_22px_rgba(242,177,52,0.45)] active:scale-[0.98] transition-all duration-200"
              aria-label="Mở trang giỏ hàng và thanh toán"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Giỏ hàng</span>
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 md:static flex h-4 min-w-[16px] md:h-5 md:min-w-[20px] items-center justify-center rounded-full bg-[var(--amber)] px-1 md:px-1.5 text-[9.5px] md:text-[10px] font-extrabold text-slate-950 group-hover:bg-slate-950 group-hover:text-[var(--amber)] transition-colors shadow">
                  {totalItems}
                </span>
              )}
            </Link>

            {/* Customer Account / Login (Desktop; moved into Mobile Menu Drawer on < md) */}
            {user ? (
              <Link
                href="/tai-khoan"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={`Tài khoản ${user.name}`}
                title={user.name}
                className="group hidden md:inline-flex h-9 w-auto items-center justify-start gap-2 hud-chamfer-sm border border-cyan-400/50 bg-cyan-500/10 pl-1.5 pr-3 font-hud text-xs font-bold text-[var(--text)] shadow-[0_0_14px_rgba(37,244,238,0.14)] hover:border-cyan-300 hover:bg-cyan-500/20 hover:shadow-[0_0_18px_rgba(37,244,238,0.3)] max-w-[185px] active:scale-[0.98] transition-all duration-200"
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
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAuthModal("login");
                }}
                aria-label="Đăng nhập / Đăng ký"
                title="Đăng nhập / Đăng ký"
                className="hidden md:inline-flex h-9 w-auto items-center justify-center gap-1.5 hud-chamfer-sm border border-cyan-400/60 bg-cyan-500/15 px-3.5 font-hud text-xs font-bold uppercase tracking-wide text-[var(--cyan)] shadow-[0_0_14px_rgba(37,244,238,0.16)] hover:bg-cyan-400 hover:text-slate-950 hover:border-cyan-300 hover:shadow-[0_0_20px_rgba(37,244,238,0.45)] active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <User className="h-3.5 w-3.5 shrink-0" />
                <span>Đăng nhập</span>
              </button>
            )}

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className={`relative md:hidden flex h-10 w-10 items-center justify-center hud-chamfer-sm transition-colors ${
                mobileMenuOpen
                  ? "liquid-glass-pill-active text-[var(--cyan)]"
                  : "liquid-glass-pill text-[var(--text)]"
              }`}
              aria-label={mobileMenuOpen ? "Đóng menu" : "Mở menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              {!mobileMenuOpen && wishlistIds.length > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500"
                />
              )}
            </button>
          </div>
        </div>

        {/* Desktop Service Navigation Strip (Hidden on mobile so sticky mobile header stays ultra-clean) */}
        <nav aria-label="Điều hướng nhanh dịch vụ" className="hidden md:block">
          <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-3 px-4 lg:px-6">
            <div className="flex items-center gap-3 lg:gap-4 min-w-0">
              {[
                {
                  href: "/laptop",
                  label: "Kho máy",
                  icon: Laptop,
                },
                {
                  href: "/so-sanh",
                  label: "So sánh",
                  icon: Scale,
                },
                {
                  href: "/tu-van-cau-hinh",
                  label: "Tư vấn Game/App",
                  icon: Wand2,
                },
                {
                  href: "/thu-cu-doi-moi",
                  label: "Thu cũ đổi mới",
                  icon: Repeat,
                },
                {
                  href: "/dat-lich",
                  label: "Đặt lịch",
                  icon: CalendarClock,
                },
                {
                  href: "/test",
                  label: "Test Laptop",
                  icon: Wrench,
                },
                {
                  href: "/tin-tuc",
                  label: "Blog",
                  icon: Newspaper,
                },
              ].map((nav) => {
                const Icon = nav.icon;
                const isActive =
                  pathname === nav.href ||
                  (nav.href !== "/" && pathname.startsWith(`${nav.href}/`));

                return (
                  <Link
                    key={nav.href}
                    href={nav.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative inline-flex h-9 shrink-0 items-center gap-1.5 font-hud text-[11.5px] font-semibold tracking-tight whitespace-nowrap transition-colors duration-150 ${
                      isActive
                        ? "text-[var(--cyan)]"
                        : "text-[var(--text)]/80 hover:text-[var(--cyan)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                    <span className="whitespace-nowrap">{nav.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[var(--cyan)] to-indigo-400 shadow-[0_0_8px_rgba(37,244,238,0.6)]"
                      />
                    )}
                  </Link>
                );
              })}

              {/* Dropdown: Dịch vụ & Tra cứu */}
              <div className="relative group shrink-0">
                <button
                  type="button"
                  className="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap font-hud text-[11.5px] font-semibold tracking-tight text-[var(--text)]/80 hover:text-[var(--cyan)] transition-colors cursor-pointer"
                >
                  <span className="whitespace-nowrap">Dịch vụ &amp; Tra cứu</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" />
                </button>
                <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 focus-within:visible focus-within:opacity-100 transition-all duration-150 absolute left-0 top-full pt-1 z-50 w-60">
                  <div className="liquid-glass-elevated rounded-xl p-1.5 space-y-0.5 shadow-2xl border border-[var(--border)]">
                    {[
                      { href: "/tra-cuu-don-hang", label: "Tra cứu đơn hàng", icon: PackageSearch },
                      { href: "/tra-cuu-bao-hanh", label: "Tra cứu bảo hành điện tử", icon: ShieldCheck },
                      { href: "/bang-gia-nang-cap", label: "Bảng giá nâng cấp RAM/SSD", icon: Wrench },
                      { href: "/tra-gop", label: "Ước tính trả góp", icon: CreditCard },
                      { href: "/quy-trinh-test", label: "Quy trình test 15 bước", icon: ShieldCheck },
                      { href: "/chinh-sach-bao-hanh", label: "Chính sách bảo hành 7 ngày", icon: ShieldCheck },
                    ].map((sub) => {
                      const SubIcon = sub.icon;
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text)] hover:bg-cyan-500/12 hover:text-[var(--cyan)] transition-colors"
                        >
                          <SubIcon className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)]" />
                          <span>{sub.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {setting.workingHours && (
              <div className="hidden xl:inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-[var(--muted)]">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--teal)] animate-pulse" />
                <Clock className="h-3 w-3 text-[var(--cyan)]/85" />
                <span>{setting.workingHours}</span>
              </div>
            )}
          </div>
        </nav>

        {/* Mobile Dropdown Drawer (Organized, Zero-Duplication Liquid Glass) */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="liquid-glass-elevated md:hidden overflow-hidden border-x-0 border-b-0 max-h-[calc(100dvh-56px)] overflow-y-auto"
            >
              <div className="px-3.5 py-3 space-y-3">
                {/* Account, Wishlist & Theme quick utility row (keeps mobile top bar spacious) */}
                <div className="grid grid-cols-3 gap-1.5 pb-2.5 border-b hairline-border">
                  {user ? (
                    <Link
                      href="/tai-khoan"
                      onClick={() => setMobileMenuOpen(false)}
                      className="liquid-glass-pill-active flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 font-hud text-[11px] font-bold"
                    >
                      <User className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{user.name}</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        openAuthModal("login");
                      }}
                      className="liquid-glass-pill-active flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 font-hud text-[11px] font-bold"
                    >
                      <User className="h-3.5 w-3.5 shrink-0" />
                      <span>Đăng nhập</span>
                    </button>
                  )}

                  <Link
                    href="/yeu-thich"
                    onClick={() => setMobileMenuOpen(false)}
                    className="liquid-glass-pill flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 font-hud text-[11px] font-semibold text-[var(--text)]"
                  >
                    <Heart
                      className={`h-3.5 w-3.5 shrink-0 ${
                        wishlistIds.length > 0 ? "text-rose-400 fill-rose-400" : "text-rose-400"
                      }`}
                    />
                    <span>Yêu thích{wishlistIds.length > 0 ? ` (${wishlistIds.length})` : ""}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="liquid-glass-pill flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 font-hud text-[11px] font-semibold text-[var(--amber)]"
                  >
                    {theme === "dark" ? (
                      <>
                        <Sun className="h-3.5 w-3.5 shrink-0" />
                        <span>Nền sáng</span>
                      </>
                    ) : (
                      <>
                        <Moon className="h-3.5 w-3.5 shrink-0" />
                        <span>Nền tối</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Main Services 2x3 Grid */}
                <div>
                  <div className="mb-1.5 px-0.5 font-hud text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Dịch vụ &amp; Danh mục
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      {
                        href: "/laptop",
                        label: "Kho máy tuyển chọn",
                        icon: Laptop,
                        highlight: "gold",
                      },
                      {
                        href: "/thu-cu-doi-moi",
                        label: "Thu cũ đổi mới",
                        icon: Repeat,
                        highlight: "default",
                      },
                      {
                        href: "/dat-lich",
                        label: "Đặt lịch xem máy",
                        icon: CalendarClock,
                        highlight: "default",
                      },
                      {
                        href: "/tra-cuu-don-hang",
                        label: "Tra cứu đơn hàng",
                        icon: PackageSearch,
                        highlight: "default",
                      },
                      {
                        href: "/quy-trinh-test",
                        label: "Test 15 bước",
                        icon: ShieldCheck,
                        highlight: "default",
                      },
                      {
                        href: "/test",
                        label: "Test Laptop Online",
                        icon: Wrench,
                        highlight: "gold",
                      },
                      {
                        href: "/so-sanh",
                        label: "So sánh Laptop",
                        icon: Scale,
                        highlight: "default",
                      },
                      {
                        href: "/tu-van-cau-hinh",
                        label: "Tư vấn Game/App",
                        icon: Wand2,
                        highlight: "default",
                      },
                      {
                        href: "/tra-cuu-bao-hanh",
                        label: "Tra cứu bảo hành",
                        icon: ShieldCheck,
                        highlight: "default",
                      },
                      {
                        href: "/bang-gia-nang-cap",
                        label: "Bảng giá nâng cấp",
                        icon: Wrench,
                        highlight: "default",
                      },
                      {
                        href: "/tra-gop",
                        label: "Ước tính trả góp",
                        icon: CreditCard,
                        highlight: "default",
                      },
                      {
                        href: "/tin-tuc",
                        label: "Blog & Cẩm nang",
                        icon: Newspaper,
                        highlight: "default",
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        pathname === item.href ||
                        (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-[11.5px] font-semibold transition-colors ${
                            isActive
                              ? "liquid-glass-pill-active"
                              : item.highlight === "gold"
                                ? "liquid-glass-pill-gold"
                                : "liquid-glass-pill text-[var(--text)]"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Concise Store Info & Social Links */}
                {(setting.address || setting.workingHours || setting.facebookUrl?.trim()) && (
                  <div className="space-y-2 pt-2 border-t hairline-border text-[10.5px] text-[var(--muted)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {setting.address && (
                        <span className="inline-flex items-center gap-1 truncate max-w-full">
                          <MapPin className="h-3 w-3 shrink-0 text-[var(--cyan)]" />
                          <span className="truncate">{setting.address}</span>
                        </span>
                      )}
                      {setting.workingHours && (
                        <span className="inline-flex items-center gap-1 shrink-0">
                          <Clock className="h-3 w-3 text-[var(--amber)]" />
                          <span>{setting.workingHours}</span>
                        </span>
                      )}
                    </div>
                    {setting.facebookUrl?.trim() && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={setting.facebookUrl.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileMenuOpen(false)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--fb-border)] bg-[var(--fb-bg)] px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--fb-text)] transition-colors"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          >
                            <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                          </svg>
                          <span>Facebook Shop</span>
                        </a>
                        <a
                          href={setting.googleMapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileMenuOpen(false)}
                          className="liquid-glass-pill inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 font-hud text-[11px] font-semibold text-[var(--text)]"
                        >
                          <MapPin className="h-3 w-3 text-[var(--cyan)]" />
                          <span>Google Map</span>
                        </a>
                      </div>
                    )}
                  </div>
                )}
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
              className="liquid-glass-elevated hud-chamfer w-full max-w-xl p-4"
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
