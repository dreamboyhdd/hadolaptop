"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarClock,
  ChevronDown,
  Clock,
  CreditCard,
  Heart,
  LayoutGrid,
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
  Sparkles,
  Sun,
  Moon,
  User,
} from "lucide-react";
import { useStore } from "./StoreProvider";
import { SmartMedia } from "./SmartMedia";
import { formatVnd } from "@/lib/format";
import {
  groupHeaderServiceItems,
  parseHeaderMenuJson,
  type HeaderIconKey,
} from "@/lib/site-tools-config";

const HEADER_ICON_MAP: Record<HeaderIconKey, React.ComponentType<{ className?: string }>> = {
  laptop: Laptop,
  scale: Scale,
  wand: Wand2,
  repeat: Repeat,
  calendar: CalendarClock,
  wrench: Wrench,
  newspaper: Newspaper,
  package: PackageSearch,
  shield: ShieldCheck,
  "credit-card": CreditCard,
  sparkles: Sparkles,
  phone: Phone,
};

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
  headerMenuJson?: string;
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
  const pathname = usePathname() || "/";
  const { totalItems, wishlistIds, compareItems, theme, toggleTheme, user, openAuthModal } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileExpandedCluster, setMobileExpandedCluster] = useState<string | null>(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [desktopDropdownOpen, setDesktopDropdownOpen] = useState(false);
  const [servicesMenuOpen, setServicesMenuOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searching, setSearching] = useState(false);

  const desktopSearchRef = useRef<HTMLDivElement | null>(null);
  const desktopInputRef = useRef<HTMLInputElement | null>(null);
  const servicesMenuRef = useRef<HTMLDivElement | null>(null);
  const servicesTriggerRef = useRef<HTMLButtonElement | null>(null);
  const servicesPanelRef = useRef<HTMLDivElement | null>(null);
  const servicesCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const categoryCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openServicesMenu = () => {
    if (servicesCloseTimerRef.current) {
      clearTimeout(servicesCloseTimerRef.current);
      servicesCloseTimerRef.current = null;
    }
    setCategoryMenuOpen(false);
    setServicesMenuOpen(true);
  };

  const scheduleCloseServicesMenu = () => {
    if (servicesCloseTimerRef.current) {
      clearTimeout(servicesCloseTimerRef.current);
    }
    servicesCloseTimerRef.current = setTimeout(() => {
      setServicesMenuOpen(false);
    }, 130);
  };

  const openCategoryMenu = () => {
    if (categoryCloseTimerRef.current) {
      clearTimeout(categoryCloseTimerRef.current);
      categoryCloseTimerRef.current = null;
    }
    setServicesMenuOpen(false);
    setCategoryMenuOpen(true);
  };

  const scheduleCloseCategoryMenu = () => {
    if (categoryCloseTimerRef.current) {
      clearTimeout(categoryCloseTimerRef.current);
    }
    categoryCloseTimerRef.current = setTimeout(() => {
      setCategoryMenuOpen(false);
    }, 130);
  };

  useEffect(() => {
    return () => {
      if (servicesCloseTimerRef.current) {
        clearTimeout(servicesCloseTimerRef.current);
      }
      if (categoryCloseTimerRef.current) {
        clearTimeout(categoryCloseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!servicesMenuOpen && !categoryMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (servicesMenuOpen) {
        const inTrigger = servicesMenuRef.current?.contains(target);
        const inPanel = servicesPanelRef.current?.contains(target);
        if (!inTrigger && !inPanel) setServicesMenuOpen(false);
      }
      if (categoryMenuOpen && !categoryMenuRef.current?.contains(target)) {
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [servicesMenuOpen, categoryMenuOpen]);

  // Close dropdowns on route change
  useEffect(() => {
    setServicesMenuOpen(false);
    setCategoryMenuOpen(false);
  }, [pathname]);

  const headerMenu = React.useMemo(
    () => parseHeaderMenuJson(setting.headerMenuJson),
    [setting.headerMenuJson]
  );
  const enabledPrimaryNav = React.useMemo(
    () => headerMenu.primary.filter((item) => item.enabled),
    [headerMenu.primary]
  );
  const enabledServiceNav = React.useMemo(
    () => headerMenu.services.filter((item) => item.enabled),
    [headerMenu.services]
  );
  const enabledUtilityNav = React.useMemo(
    () => (headerMenu.utilities || []).filter((item) => item.enabled),
    [headerMenu.utilities]
  );
  const showTopInfoBar = headerMenu.showTopInfoBar !== false;
  const showCategoriesDropdown =
    headerMenu.showCategoriesDropdown !== false && categories.length > 0;
  const categoriesDropdownLabel =
    headerMenu.categoriesDropdownLabel?.trim() || "Danh mục Laptop";
  const topBarTrustText = headerMenu.topBarTrustText?.trim() || "";
  const serviceClusters = React.useMemo(
    () => groupHeaderServiceItems(enabledServiceNav),
    [enabledServiceNav]
  );
  const isAnyServiceActive = React.useMemo(
    () =>
      enabledServiceNav.some(
        (item) =>
          pathname === item.href ||
          (item.href !== "/" && pathname.startsWith(`${item.href}/`))
      ),
    [enabledServiceNav, pathname]
  );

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
        setServicesMenuOpen(false);
        setCategoryMenuOpen(false);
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
      {/* Tier 1 (Desktop only, scrolls away cleanly): Slim Store Info & Trust Utility Bar */}
      {showTopInfoBar && (
        <div
          className={`hidden md:block text-[11px] transition-colors ${
            theme === "light"
              ? "bg-[#e7eef8] text-slate-600 border-b border-slate-900/[0.06]"
              : "bg-[#04070f] text-slate-400 border-b border-white/[0.05]"
          }`}
        >
          <div className="mx-auto flex h-7 max-w-7xl items-center justify-between gap-4 px-4 lg:px-6">
            <div className="flex items-center gap-4 min-w-0">
              {setting.address && (
                <a
                  href={setting.googleMapUrl || "#"}
                  target={setting.googleMapUrl ? "_blank" : undefined}
                  rel={setting.googleMapUrl ? "noopener noreferrer" : undefined}
                  className="hidden lg:inline-flex items-center gap-1.5 truncate hover:text-[var(--cyan)] transition-colors"
                >
                  <MapPin className="h-3 w-3 shrink-0 text-[var(--cyan)]/85" />
                  <span className="truncate">{setting.address}</span>
                </a>
              )}
              {setting.workingHours && (
                <span className="inline-flex items-center gap-1.5 shrink-0">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
                  <span>{setting.workingHours}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-4 shrink-0">
              {topBarTrustText && (
                <span className="hidden xl:inline-flex items-center gap-1.5 text-[var(--muted)]">
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                  <span>{topBarTrustText}</span>
                </span>
              )}
              {setting.phone && (
                <a
                  href={`tel:${setting.phone}`}
                  className="inline-flex items-center gap-1.5 font-hud font-bold text-[var(--amber)] hover:underline underline-offset-2"
                >
                  <Phone className="h-3 w-3 shrink-0" />
                  <span>Hotline: {setting.phone}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tier 2 + Tier 3 Sticky Header */}
      <header
        className={`sticky top-0 z-40 shadow-[0_10px_32px_rgba(0,0,0,0.22)] ${
          theme === "light"
            ? "border-b border-slate-900/[0.08]"
            : "border-b border-white/[0.06]"
        }`}
      >
        {/* Backdrop blur on dedicated background layer so child popovers can blur the page behind them */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 -z-10 backdrop-blur-2xl backdrop-saturate-150 ${
            theme === "light" ? "bg-white/[0.94]" : "bg-[#070c18]/[0.92]"
          }`}
        />
        <div className="mx-auto flex h-14 md:h-[58px] max-w-7xl items-center justify-between gap-2 md:gap-4 px-3 sm:px-6">
          {/* Left: Clean Brand Lockup */}
          <Link href="/" className="group flex items-center gap-2 md:gap-2.5 min-w-0 flex-1 md:flex-initial">
            <SmartMedia
              src={logoUrl}
              alt={setting.storeName}
              placeholderColor={logoColor}
              compact
              className="h-8 w-8 md:h-9 md:w-9 shrink-0 rounded-lg md:rounded-xl border border-cyan-400/55 shadow-[0_0_14px_rgba(37,244,238,0.22)] group-hover:border-cyan-300 transition-colors"
            />
            <div className="leading-tight min-w-0">
              <div className="font-hud text-[13.5px] sm:text-sm md:text-[15.5px] font-extrabold tracking-wide text-[var(--amber)] drop-shadow-[0_0_10px_rgba(242,177,52,0.25)] truncate">
                {setting.storeName}
              </div>
              <div className="text-[10.5px] text-[var(--muted)] hidden md:block truncate max-w-[190px] lg:max-w-[220px]">
                {setting.tagline}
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
              className="group relative flex h-10 w-10 md:h-9 md:w-9 lg:w-auto items-center justify-center gap-2 hud-chamfer-sm border border-[var(--amber)]/65 bg-[var(--amber)]/15 lg:px-3.5 font-hud text-xs font-bold uppercase tracking-wide text-[var(--amber)] shadow-[0_0_16px_rgba(242,177,52,0.18)] hover:bg-[var(--amber)] hover:text-slate-950 hover:border-[var(--amber)] hover:shadow-[0_0_22px_rgba(242,177,52,0.45)] active:scale-[0.98] transition-all duration-200"
              aria-label="Mở trang giỏ hàng và thanh toán"
              title="Giỏ hàng"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" />
              <span className="hidden lg:inline">Giỏ hàng</span>
              {totalItems > 0 && (
                <span className="absolute -right-1 -top-1 lg:static flex h-4 min-w-[16px] lg:h-5 lg:min-w-[20px] items-center justify-center rounded-full bg-[var(--amber)] px-1 lg:px-1.5 text-[9.5px] lg:text-[10px] font-extrabold text-slate-950 group-hover:bg-slate-950 group-hover:text-[var(--amber)] transition-colors shadow">
                  {totalItems}
                </span>
              )}
            </Link>

            {/* Customer Account / Login (Desktop; icon-compact on md tablet, full label on lg+) */}
            {user ? (
              <Link
                href="/tai-khoan"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={`Tài khoản ${user.name}`}
                title={user.name}
                className="group hidden md:inline-flex h-9 w-9 lg:w-auto items-center justify-center lg:justify-start gap-2 hud-chamfer-sm border border-cyan-400/50 bg-cyan-500/10 lg:pl-1.5 lg:pr-3 font-hud text-xs font-bold text-[var(--text)] shadow-[0_0_14px_rgba(37,244,238,0.14)] hover:border-cyan-300 hover:bg-cyan-500/20 hover:shadow-[0_0_18px_rgba(37,244,238,0.3)] lg:max-w-[185px] active:scale-[0.98] transition-all duration-200"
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
                <span className="hidden lg:inline truncate">{user.name}</span>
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
                className="hidden md:inline-flex h-9 w-9 lg:w-auto items-center justify-center gap-1.5 hud-chamfer-sm border border-cyan-400/60 bg-cyan-500/15 lg:px-3.5 font-hud text-xs font-bold uppercase tracking-wide text-[var(--cyan)] shadow-[0_0_14px_rgba(37,244,238,0.16)] hover:bg-cyan-400 hover:text-slate-950 hover:border-cyan-300 hover:shadow-[0_0_20px_rgba(37,244,238,0.45)] active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <User className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden lg:inline">Đăng nhập</span>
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

        {/* Tier 3: Full-Width Pro E-Commerce Navigation Bar (Categories Anchor + Main Nav + Shopping Utilities) */}
        <nav
          aria-label="Điều hướng nhanh dịch vụ"
          className={`relative hidden md:block transition-colors ${
            theme === "light"
              ? "bg-[linear-gradient(90deg,rgba(241,246,254,0.97)_0%,rgba(234,242,253,0.97)_50%,rgba(241,246,254,0.97)_100%)] shadow-[inset_0_1px_0_rgba(15,23,42,0.05)]"
              : "bg-[linear-gradient(90deg,rgba(11,18,36,0.96)_0%,rgba(15,26,52,0.96)_50%,rgba(11,18,36,0.96)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.045)]"
          }`}
        >
          {/* Subtle luminous bottom horizon */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-[1px] ${
              theme === "light"
                ? "bg-gradient-to-r from-transparent via-sky-500/20 to-transparent"
                : "bg-gradient-to-r from-transparent via-cyan-400/28 to-transparent"
            }`}
          />

          <div className="mx-auto flex h-11 max-w-7xl items-center justify-between gap-4 px-4 lg:px-6">
            {/* Left + Center-Left Continuous Navigation Flow */}
            <div className="flex h-full items-center gap-1 lg:gap-1.5 min-w-0">
              {/* Zone 1 (Left Anchor): Real Laptop Categories Mega-Trigger */}
              {showCategoriesDropdown && (
                <div
                  ref={categoryMenuRef}
                  className="relative flex h-full items-center shrink-0"
                  onMouseEnter={openCategoryMenu}
                  onMouseLeave={scheduleCloseCategoryMenu}
                >
                  <button
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={categoryMenuOpen}
                    onClick={() => {
                      setServicesMenuOpen(false);
                      setCategoryMenuOpen((v) => !v);
                    }}
                    className={`inline-flex h-8 shrink-0 items-center gap-2 rounded-lg px-3 font-hud text-[12px] font-bold tracking-wide transition-all duration-150 cursor-pointer ${
                      categoryMenuOpen
                        ? theme === "light"
                          ? "bg-sky-600 text-white shadow-sm"
                          : "bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/45 shadow-[0_0_14px_rgba(56,189,248,0.2)]"
                        : theme === "light"
                          ? "bg-white/95 text-slate-800 ring-1 ring-slate-900/[0.09] hover:bg-sky-50 hover:text-sky-700 hover:ring-sky-500/30"
                          : "bg-white/[0.06] text-slate-100 ring-1 ring-white/[0.11] hover:bg-cyan-500/14 hover:text-cyan-200 hover:ring-cyan-400/35"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)]" />
                    <span className="whitespace-nowrap">{categoriesDropdownLabel}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 opacity-75 transition-transform duration-200 ${
                        categoryMenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {/* Categories Dropdown Panel */}
                  <AnimatePresence>
                    {categoryMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 5, scale: 0.985 }}
                        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                        onMouseEnter={openCategoryMenu}
                        onMouseLeave={scheduleCloseCategoryMenu}
                        className="absolute left-0 top-full pt-2 z-50 w-72"
                      >
                        <div
                          className={`overflow-hidden rounded-2xl border p-2 backdrop-blur-3xl ${
                            theme === "light"
                              ? "border-slate-900/12 bg-white/[0.98] shadow-[0_20px_54px_rgba(15,23,42,0.16)]"
                              : "border-white/[0.11] bg-[#080e1c]/[0.97] shadow-[0_24px_70px_rgba(0,0,0,0.75),0_0_0_1px_rgba(56,189,248,0.1)]"
                          }`}
                        >
                          <div className="px-2.5 pt-1 pb-1.5 font-hud text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted)]">
                            Danh mục sẵn kho
                          </div>
                          <div className="space-y-0.5">
                            {categories.map((cat) => (
                              <Link
                                key={cat.id}
                                href={`/laptop?category=${encodeURIComponent(cat.slug)}`}
                                onClick={() => setCategoryMenuOpen(false)}
                                className={`group/cat flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors ${
                                  cat.count === 0 ? "opacity-55 hover:opacity-100" : ""
                                } ${
                                  theme === "light"
                                    ? "text-slate-700 hover:bg-sky-50 hover:text-sky-800"
                                    : "text-slate-200 hover:bg-white/[0.06] hover:text-cyan-200"
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <Laptop className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)]/80 group-hover/cat:text-[var(--cyan)]" />
                                  <span className="font-semibold truncate">
                                    {cat.name}
                                  </span>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 font-hud text-[10px] font-bold ${
                                    cat.count > 0
                                      ? theme === "light"
                                        ? "bg-sky-500/12 text-sky-700"
                                        : "bg-cyan-500/15 text-cyan-300"
                                      : theme === "light"
                                        ? "bg-slate-900/[0.05] text-slate-400"
                                        : "bg-white/[0.05] text-slate-500"
                                  }`}
                                >
                                  {cat.count}
                                </span>
                              </Link>
                            ))}
                          </div>
                          <div
                            className={`mt-2 border-t pt-2 ${
                              theme === "light"
                                ? "border-slate-900/[0.07]"
                                : "border-white/[0.07]"
                            }`}
                          >
                            <Link
                              href="/laptop"
                              onClick={() => setCategoryMenuOpen(false)}
                              className="flex items-center justify-between rounded-xl px-2.5 py-2 font-hud text-[11.5px] font-bold text-[var(--cyan)] hover:bg-cyan-500/12 transition-colors"
                            >
                              <span>Xem tất cả kho máy</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {showCategoriesDropdown && (
                <span
                  aria-hidden="true"
                  className={`mx-1.5 h-4 w-px shrink-0 ${
                    theme === "light" ? "bg-slate-900/12" : "bg-white/12"
                  }`}
                />
              )}

              {/* Zone 2: Clean Editorial Primary Nav Links */}
              {enabledPrimaryNav.map((nav) => {
                const Icon = HEADER_ICON_MAP[nav.iconKey] || Laptop;
                const isActive =
                  pathname === nav.href ||
                  (nav.href !== "/" && pathname.startsWith(`${nav.href}/`));

                return (
                  <Link
                    key={nav.id}
                    href={nav.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`group/nav relative inline-flex h-full shrink-0 items-center gap-1.5 px-2.5 lg:px-3 text-[12.5px] tracking-[-0.01em] whitespace-nowrap transition-colors duration-150 ${
                      isActive
                        ? "font-semibold text-[var(--cyan)]"
                        : theme === "light"
                          ? "font-medium text-slate-700 hover:text-sky-700"
                          : "font-medium text-slate-200/90 hover:text-white"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0.5 inset-y-1.5 rounded-lg transition-colors duration-150 ${
                        isActive
                          ? theme === "light"
                            ? "bg-sky-500/[0.09]"
                            : "bg-cyan-400/[0.1]"
                          : theme === "light"
                            ? "bg-transparent group-hover/nav:bg-slate-900/[0.045]"
                            : "bg-transparent group-hover/nav:bg-white/[0.06]"
                      }`}
                    />
                    <Icon
                      className={`relative z-10 h-3.5 w-3.5 shrink-0 transition-colors ${
                        isActive
                          ? "text-[var(--cyan)]"
                          : theme === "light"
                            ? "text-slate-400 group-hover/nav:text-sky-600"
                            : "text-cyan-300/65 group-hover/nav:text-cyan-300"
                      }`}
                    />
                    <span className="relative z-10 whitespace-nowrap">
                      {nav.label}
                    </span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-2.5 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[var(--cyan)] via-cyan-300 to-indigo-400 shadow-[0_0_10px_rgba(37,244,238,0.65)]"
                      />
                    )}
                  </Link>
                );
              })}

              {/* Mega-Dropdown Trigger: Công cụ & Dịch vụ */}
              {headerMenu.showServicesDropdown && serviceClusters.length > 0 && (
                <div
                  ref={servicesMenuRef}
                  className="flex h-full items-center shrink-0"
                  onMouseEnter={openServicesMenu}
                  onMouseLeave={scheduleCloseServicesMenu}
                >
                  <button
                    ref={servicesTriggerRef}
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={servicesMenuOpen}
                    onClick={() => {
                      setCategoryMenuOpen(false);
                      setServicesMenuOpen((v) => !v);
                    }}
                    className={`group/trigger relative inline-flex h-full shrink-0 items-center gap-1.5 px-2.5 lg:px-3 text-[12.5px] tracking-[-0.01em] whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                      servicesMenuOpen || isAnyServiceActive
                        ? "font-semibold text-[var(--cyan)]"
                        : theme === "light"
                          ? "font-medium text-slate-700 hover:text-sky-700"
                          : "font-medium text-slate-200/90 hover:text-white"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0.5 inset-y-1.5 rounded-lg transition-colors duration-150 ${
                        servicesMenuOpen || isAnyServiceActive
                          ? theme === "light"
                            ? "bg-sky-500/[0.09]"
                            : "bg-cyan-400/[0.1]"
                          : theme === "light"
                            ? "bg-transparent group-hover/trigger:bg-slate-900/[0.045]"
                            : "bg-transparent group-hover/trigger:bg-white/[0.06]"
                      }`}
                    />
                    <Sparkles
                      className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                        servicesMenuOpen || isAnyServiceActive
                          ? "text-[var(--cyan)]"
                          : "text-[var(--amber)]"
                      }`}
                    />
                    <span className="relative z-10 whitespace-nowrap">
                      {headerMenu.servicesDropdownLabel}
                    </span>
                    <ChevronDown
                      className={`relative z-10 h-3.5 w-3.5 shrink-0 opacity-75 transition-transform duration-200 ${
                        servicesMenuOpen ? "rotate-180 text-[var(--cyan)]" : ""
                      }`}
                    />
                    {(servicesMenuOpen || isAnyServiceActive) && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-2.5 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[var(--cyan)] via-cyan-300 to-indigo-400 shadow-[0_0_10px_rgba(37,244,238,0.65)]"
                      />
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Zone 3 (Right Anchor, xl+): Dynamic Buyer Utility Shortcuts (Managed in Admin → Menu Header) */}
            {enabledUtilityNav.length > 0 && (
              <div className="hidden xl:flex h-full items-center gap-1 shrink-0">
                {enabledUtilityNav.map((util, uIdx) => {
                  const UtilIcon = HEADER_ICON_MAP[util.iconKey] || PackageSearch;
                  const isActive =
                    pathname === util.href ||
                    (util.href !== "/" && pathname.startsWith(`${util.href}/`));
                  const isCompareLink = util.href === "/so-sanh";

                  return (
                    <React.Fragment key={util.id}>
                      {uIdx > 0 && (
                        <span
                          aria-hidden="true"
                          className={`h-3.5 w-px ${
                            theme === "light" ? "bg-slate-900/12" : "bg-white/12"
                          }`}
                        />
                      )}
                      <Link
                        href={util.href}
                        aria-current={isActive ? "page" : undefined}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? "bg-cyan-500/15 text-[var(--cyan)] font-semibold"
                            : theme === "light"
                              ? "text-slate-600 hover:bg-slate-900/[0.045] hover:text-sky-700"
                              : "text-slate-300/85 hover:bg-white/[0.06] hover:text-white"
                        }`}
                      >
                        <UtilIcon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            uIdx % 2 === 0
                              ? "text-[var(--cyan)]/80"
                              : "text-[var(--amber)]/85"
                          }`}
                        />
                        <span>{util.label}</span>
                        {isCompareLink && compareItems.length > 0 && (
                          <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--cyan)] px-1 text-[10px] font-extrabold text-slate-950">
                            {compareItems.length}
                          </span>
                        )}
                      </Link>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>

          {/* Viewport-Safe Centered Bento Mega-Menu Panel (Flex-centered outer wrapper so Framer Motion never overrides translateX) */}
          <AnimatePresence>
            {headerMenu.showServicesDropdown &&
              serviceClusters.length > 0 &&
              servicesMenuOpen && (
                <div className="pointer-events-none absolute inset-x-0 top-full z-50 flex justify-center px-3 sm:px-6 pt-2">
                  <motion.div
                    ref={servicesPanelRef}
                    initial={{ opacity: 0, y: 8, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 5, scale: 0.99 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    onMouseEnter={openServicesMenu}
                    onMouseLeave={scheduleCloseServicesMenu}
                    className={`pointer-events-auto w-full ${
                      serviceClusters.length >= 3
                        ? "max-w-[940px]"
                        : serviceClusters.length === 2
                          ? "max-w-[640px]"
                          : "max-w-[360px]"
                    }`}
                  >
                  <div
                    className={`relative overflow-hidden rounded-2xl border backdrop-blur-3xl ${
                      theme === "light"
                        ? "border-slate-900/12 bg-white/[0.98] shadow-[0_24px_64px_rgba(15,23,42,0.18)]"
                        : "border-white/[0.11] bg-[#080e1c]/[0.97] shadow-[0_28px_80px_rgba(0,0,0,0.78),0_0_0_1px_rgba(56,189,248,0.1)]"
                    }`}
                  >
                    {/* Subtle top accent highlight */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[var(--cyan)]/55 to-transparent"
                    />

                    {/* Responsive 2-col (md tablet) -> 3-col (lg+ desktop) Bento Grid */}
                    <div
                      className={`grid gap-3 p-3.5 ${
                        serviceClusters.length >= 3
                          ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                          : serviceClusters.length === 2
                            ? "grid-cols-1 md:grid-cols-2"
                            : "grid-cols-1"
                      }`}
                    >
                      {serviceClusters.map((cluster, cIdx) => {
                        const isOddThirdOnTablet =
                          serviceClusters.length === 3 && cIdx === 2;
                        const accent =
                          cIdx % 3 === 0
                            ? {
                                dot: "bg-[var(--cyan)]",
                                label: "text-[var(--cyan)]",
                                iconWell:
                                  theme === "light"
                                    ? "bg-sky-500/10 text-sky-700 ring-1 ring-sky-500/20 group-hover/item:bg-sky-500/18"
                                    : "bg-gradient-to-br from-cyan-400/20 to-sky-500/5 text-cyan-300 ring-1 ring-cyan-400/25 group-hover/item:from-cyan-400/30 group-hover/item:to-sky-500/12",
                              }
                            : cIdx % 3 === 1
                              ? {
                                  dot: "bg-[var(--amber)]",
                                  label: "text-[var(--amber)]",
                                  iconWell:
                                    theme === "light"
                                      ? "bg-amber-500/12 text-amber-800 ring-1 ring-amber-500/25 group-hover/item:bg-amber-500/20"
                                      : "bg-gradient-to-br from-amber-400/20 to-orange-500/5 text-amber-300 ring-1 ring-amber-400/25 group-hover/item:from-amber-400/30 group-hover/item:to-orange-500/12",
                                }
                              : {
                                  dot: "bg-[var(--teal)]",
                                  label: "text-[var(--teal)]",
                                  iconWell:
                                    theme === "light"
                                      ? "bg-emerald-500/12 text-emerald-800 ring-1 ring-emerald-500/25 group-hover/item:bg-emerald-500/20"
                                      : "bg-gradient-to-br from-emerald-400/20 to-teal-500/5 text-emerald-300 ring-1 ring-emerald-400/25 group-hover/item:from-emerald-400/30 group-hover/item:to-teal-500/12",
                                };

                        return (
                          <div
                            key={cluster.name}
                            className={`min-w-0 rounded-xl p-2.5 space-y-2 ${
                              isOddThirdOnTablet ? "md:col-span-2 lg:col-span-1" : ""
                            } ${
                              theme === "light"
                                ? "bg-slate-900/[0.028] ring-1 ring-slate-900/[0.055]"
                                : "bg-white/[0.03] ring-1 ring-white/[0.055]"
                            }`}
                          >
                            {/* Cluster Header */}
                            <div className="flex items-center justify-between px-2 pt-0.5 pb-1">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${accent.dot}`}
                                />
                                <span
                                  className={`font-hud text-[10.5px] font-bold uppercase tracking-[0.11em] truncate ${accent.label}`}
                                >
                                  {cluster.name}
                                </span>
                              </div>
                              <span className="text-[10px] font-medium text-[var(--muted)]/70 shrink-0">
                                {cluster.items.length}
                              </span>
                            </div>

                            {/* Cluster Items */}
                            <div
                              className={
                                isOddThirdOnTablet
                                  ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-1"
                                  : "space-y-1"
                              }
                            >
                              {cluster.items.map((sub) => {
                                const SubIcon =
                                  HEADER_ICON_MAP[sub.iconKey] || ShieldCheck;
                                const subActive =
                                  pathname === sub.href ||
                                  (sub.href !== "/" &&
                                    pathname.startsWith(`${sub.href}/`));

                                return (
                                  <Link
                                    key={sub.id}
                                    href={sub.href}
                                    onClick={() => setServicesMenuOpen(false)}
                                    className={`group/item min-w-0 flex items-start gap-2.5 rounded-xl p-2 transition-all duration-150 ${
                                      subActive
                                        ? theme === "light"
                                          ? "bg-sky-500/10 ring-1 ring-sky-500/25"
                                          : "bg-cyan-400/10 ring-1 ring-cyan-400/30"
                                        : theme === "light"
                                          ? "hover:bg-white hover:shadow-[0_4px_14px_rgba(15,23,42,0.06)]"
                                          : "hover:bg-white/[0.06]"
                                    }`}
                                  >
                                    <span
                                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${accent.iconWell}`}
                                    >
                                      <SubIcon className="h-4 w-4" />
                                    </span>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-1">
                                        <span
                                          className={`text-[12.5px] font-semibold leading-snug transition-colors ${
                                            subActive
                                              ? "text-[var(--cyan)]"
                                              : "text-[var(--text)] group-hover/item:text-[var(--cyan)]"
                                          }`}
                                        >
                                          {sub.label}
                                        </span>
                                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)] opacity-0 -translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0 transition-all duration-150" />
                                      </div>
                                      {sub.description && (
                                        <p className="mt-0.5 text-[11px] leading-snug text-[var(--muted)] line-clamp-2">
                                          {sub.description}
                                        </p>
                                      )}
                                    </div>
                                  </Link>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Seamless Concierge Footer */}
                    <div
                      className={`flex flex-wrap items-center justify-between gap-3 border-t px-4 py-2.5 text-[11.5px] ${
                        theme === "light"
                          ? "border-slate-900/[0.07] bg-slate-50/90"
                          : "border-white/[0.06] bg-white/[0.025]"
                      }`}
                    >
                      <div className="flex items-center gap-2 text-[var(--muted)] min-w-0">
                        <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
                        <span className="truncate">
                          Tư vấn cấu hình &amp; hỗ trợ kiểm tra máy miễn phí tại cửa hàng
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <a
                          href={`tel:${setting.phone}`}
                          className="inline-flex items-center gap-1.5 font-hud text-xs font-bold text-[var(--amber)] hover:underline underline-offset-4 transition-colors"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>{setting.phone}</span>
                        </a>
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-px bg-[var(--border)]"
                        />
                        <Link
                          href="/dat-lich"
                          onClick={() => setServicesMenuOpen(false)}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-hud text-[11px] font-bold transition-all ${
                            theme === "light"
                              ? "bg-sky-600 text-white hover:bg-sky-700"
                              : "bg-gradient-to-r from-cyan-500/22 to-indigo-500/22 text-cyan-200 ring-1 ring-cyan-400/35 hover:from-cyan-500/32 hover:to-indigo-500/32"
                          }`}
                        >
                          <span>Đặt lịch test máy</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                  </motion.div>
                </div>
              )}
          </AnimatePresence>
        </nav>

        {/* Mobile Dropdown Drawer (Compact Accordion Clusters — Fits cleanly above MobileBottomNav) */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="liquid-glass-elevated md:hidden overflow-hidden border-x-0 border-b-0 max-h-[calc(100dvh-56px)] overflow-y-auto"
            >
              <div className="px-3 pt-2.5 pb-24 space-y-2.5">
                {/* Compact Utility Row */}
                <div className="grid grid-cols-3 gap-1.5 pb-2 border-b hairline-border">
                  {user ? (
                    <Link
                      href="/tai-khoan"
                      onClick={() => setMobileMenuOpen(false)}
                      className="liquid-glass-pill-active flex h-9 items-center justify-center gap-1.5 rounded-xl px-2 font-hud text-[11px] font-bold"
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
                      className="liquid-glass-pill-active flex h-9 items-center justify-center gap-1.5 rounded-xl px-2 font-hud text-[11px] font-bold"
                    >
                      <User className="h-3.5 w-3.5 shrink-0" />
                      <span>Đăng nhập</span>
                    </button>
                  )}

                  <Link
                    href="/yeu-thich"
                    onClick={() => setMobileMenuOpen(false)}
                    className="liquid-glass-pill flex h-9 items-center justify-center gap-1.5 rounded-xl px-2 font-hud text-[11px] font-semibold text-[var(--text)]"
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
                    className="liquid-glass-pill flex h-9 items-center justify-center gap-1.5 rounded-xl px-2 font-hud text-[11px] font-semibold text-[var(--amber)]"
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

                {/* Compact 2x2 Primary Navigation */}
                <div className="grid grid-cols-2 gap-1.5">
                  {enabledPrimaryNav.map((item) => {
                    const Icon = HEADER_ICON_MAP[item.iconKey] || Laptop;
                    const isActive =
                      pathname === item.href ||
                      (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex h-9 items-center gap-2 rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                          isActive
                            ? "liquid-glass-pill-active"
                            : "liquid-glass-pill text-[var(--text)]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)] opacity-90" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>

                {/* Collapsible Accordion Service Clusters (Ultra-compact 1-screen mobile UX) */}
                {headerMenu.showServicesDropdown && serviceClusters.length > 0 && (
                  <div className="space-y-1.5">
                    {serviceClusters.map((cluster, cIdx) => {
                      const isExpanded = mobileExpandedCluster === cluster.name;
                      const dotClass =
                        cIdx % 3 === 0
                          ? "bg-[var(--cyan)]"
                          : cIdx % 3 === 1
                            ? "bg-[var(--amber)]"
                            : "bg-[var(--teal)]";
                      const iconTint =
                        cIdx % 3 === 0
                          ? "text-[var(--cyan)]"
                          : cIdx % 3 === 1
                            ? "text-[var(--amber)]"
                            : "text-[var(--teal)]";

                      return (
                        <div
                          key={cluster.name}
                          className={`overflow-hidden rounded-xl transition-colors ${
                            theme === "light"
                              ? "bg-slate-900/[0.03] ring-1 ring-slate-900/[0.06]"
                              : "bg-white/[0.035] ring-1 ring-white/[0.06]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setMobileExpandedCluster((prev) =>
                                prev === cluster.name ? null : cluster.name
                              )
                            }
                            aria-expanded={isExpanded}
                            className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`}
                              />
                              <span className="font-hud text-[11px] font-bold uppercase tracking-wider text-[var(--text)] truncate">
                                {cluster.name}
                              </span>
                              <span className="rounded-full bg-white/[0.07] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
                                {cluster.items.length}
                              </span>
                            </div>
                            <ChevronDown
                              className={`h-3.5 w-3.5 shrink-0 text-[var(--muted)] transition-transform duration-200 ${
                                isExpanded ? "rotate-180 text-[var(--cyan)]" : ""
                              }`}
                            />
                          </button>

                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                className="overflow-hidden"
                              >
                                <div className="space-y-0.5 border-t border-white/[0.06] px-2 py-1.5">
                                  {cluster.items.map((item) => {
                                    const Icon =
                                      HEADER_ICON_MAP[item.iconKey] || ShieldCheck;
                                    const isActive =
                                      pathname === item.href ||
                                      (item.href !== "/" &&
                                        pathname.startsWith(`${item.href}/`));
                                    return (
                                      <Link
                                        key={item.id}
                                        href={item.href}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className={`flex items-center gap-2.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors ${
                                          isActive
                                            ? "bg-cyan-500/15 text-[var(--cyan)] font-semibold"
                                            : "text-[var(--text)] active:bg-white/[0.06]"
                                        }`}
                                      >
                                        <Icon
                                          className={`h-3.5 w-3.5 shrink-0 ${iconTint}`}
                                        />
                                        <span className="leading-snug">{item.label}</span>
                                      </Link>
                                    );
                                  })}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Concise Store Info & Quick Links */}
                {(setting.address || setting.workingHours || setting.facebookUrl?.trim()) && (
                  <div className="space-y-1.5 pt-2 border-t hairline-border text-[10.5px] text-[var(--muted)]">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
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
                    <div className="flex flex-wrap items-center gap-1.5">
                      {setting.facebookUrl?.trim() && (
                        <a
                          href={setting.facebookUrl.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileMenuOpen(false)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--fb-border)] bg-[var(--fb-bg)] px-2.5 font-hud text-[11px] font-bold text-[var(--fb-text)] transition-colors"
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
                      )}
                      {setting.googleMapUrl && (
                        <a
                          href={setting.googleMapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileMenuOpen(false)}
                          className="liquid-glass-pill inline-flex h-8 items-center gap-1 rounded-lg px-2.5 font-hud text-[11px] font-semibold text-[var(--text)]"
                        >
                          <MapPin className="h-3 w-3 text-[var(--cyan)]" />
                          <span>Google Map</span>
                        </a>
                      )}
                    </div>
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
