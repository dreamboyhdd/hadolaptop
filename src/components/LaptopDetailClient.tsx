"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { FreeMode, Keyboard, Thumbs, Zoom } from "swiper/modules";
import type { Swiper as SwiperInstance } from "swiper";
import "swiper/css";
import "swiper/css/free-mode";
import "swiper/css/thumbs";
import "swiper/css/zoom";
import {
  Phone,
  ShoppingCart,
  Sparkles,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  MessageCircle,
  MapPin,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Gift,
  Check,
  Wrench,
  CalendarClock,
  Repeat,
  Flame,
} from "lucide-react";
import { SmartMedia } from "./SmartMedia";
import { NeonPulseBeacon } from "./CyberMotion";
import { formatVnd } from "@/lib/format";
import { useStore, type CartUpgradeItem } from "./StoreProvider";

interface FaqItem {
  question: string;
  answer: string;
}

interface LaptopDetailClientProps {
  laptop: {
    id: string;
    title: string;
    slug: string;
    brand: string;
    modelCode: string;
    price: number;
    originalPrice: number | null;
    flashSalePrice?: number | null;
    flashSaleEndsAt?: string | null;
    upgradeOptions?: CartUpgradeItem[];
    status: string;
    condition: string;
    warranty: string;
    badgeText: string;
    cpu?: string;
    ram?: string;
    ssd?: string;
    gpu?: string;
    screen?: string;
    gifts?: string | null;
    coverImageUrl: string | null;
    galleryImages: string[];
    placeholderColor: string;
    views: number;
    ordersCount: number;
    createdAtFormatted: string;
    category: { name: string; slug: string; badgeLabel: string };
    faqs: FaqItem[];
  };
  setting: {
    phone: string;
    zaloUrl: string;
    facebookUrl?: string;
    address: string;
    workingHours?: string;
    googleMapUrl: string;
  };
}

export function LaptopDetailMedia({
  laptop,
}: {
  laptop: LaptopDetailClientProps["laptop"];
}) {
  const mediaList = [
    ...(laptop.coverImageUrl ? [laptop.coverImageUrl] : []),
    ...laptop.galleryImages,
  ];
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [mounted, setMounted] = useState(false);

  const mainSwiperRef = useRef<SwiperInstance | null>(null);
  const [inlineThumbs, setInlineThumbs] = useState<SwiperInstance | null>(null);

  const lightboxSwiperRef = useRef<SwiperInstance | null>(null);
  const [lightboxThumbs, setLightboxThumbs] = useState<SwiperInstance | null>(null);

  const currentUrl = mediaList[selectedIdx] || null;
  const totalCount = mediaList.length;

  useEffect(() => {
    setMounted(true);
  }, []);

  const closeLightbox = () => {
    setLightboxOpen(false);
    setZoomScale(1);
    setLightboxThumbs(null);
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxOpen]);

  const handleToggleZoom = () => {
    const sw = lightboxSwiperRef.current;
    if (!sw?.zoom) return;
    if (zoomScale > 1) {
      sw.zoom.out();
    } else {
      sw.zoom.in(2.4);
    }
  };

  return (
    <div className="hud-frame hud-chamfer flex flex-col gap-3 p-3 sm:p-4">
      {/* Main Product Viewer (Swiper) */}
      <div
        className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-2)] select-none"
        onDragStart={(e) => e.preventDefault()}
      >
        {totalCount > 0 ? (
          <Swiper
            modules={[Thumbs, Keyboard]}
            loop={totalCount > 1}
            onSwiper={(sw) => {
              mainSwiperRef.current = sw;
            }}
            thumbs={{
              swiper: inlineThumbs && !inlineThumbs.destroyed ? inlineThumbs : null,
            }}
            onSlideChange={(sw) => setSelectedIdx(sw.realIndex)}
            onClick={() => {
              if (currentUrl) {
                setZoomScale(1);
                setLightboxOpen(true);
              }
            }}
            grabCursor
            spaceBetween={12}
            speed={380}
            threshold={5}
            resistanceRatio={0.65}
            preventClicks
            preventClicksPropagation
            className="aspect-[16/10] w-full cursor-zoom-in"
          >
            {mediaList.map((url, idx) => (
              <SwiperSlide key={idx} className="h-full w-full">
                <SmartMedia
                  src={url}
                  alt={`${laptop.title} ảnh ${idx + 1}`}
                  placeholderColor={laptop.placeholderColor}
                  fit="contain"
                  priority={idx === 0}
                  className="h-full w-full"
                />
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          <div className="aspect-[16/10] w-full">
            <SmartMedia
              src={null}
              alt={laptop.title}
              placeholderColor={laptop.placeholderColor}
              placeholderLabel={`${laptop.brand} ${laptop.modelCode || ""} • Thêm ảnh trong Admin`}
              fit="contain"
              className="h-full w-full"
            />
          </div>
        )}

        {/* Top-left & Top-right Watermark Badges */}
        <span className="on-dark-bg pointer-events-none absolute left-3 top-3 z-10 hud-chamfer-sm border border-cyan-400/50 bg-[#06101f]/85 px-2.5 py-1 font-hud text-[11px] font-bold text-cyan-300">
          {laptop.category.badgeLabel}
        </span>
        <span className="pointer-events-none absolute right-3 top-3 z-10 rounded border border-[var(--amber)]/50 bg-black/75 px-2.5 py-1 font-hud text-[11px] font-bold text-[var(--amber)]">
          {laptop.badgeText}
        </span>

        {/* Prev / Next Arrows */}
        {totalCount > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                mainSwiperRef.current?.slidePrev();
              }}
              aria-label="Ảnh trước"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white hover:border-[var(--amber)] hover:text-[var(--amber)] transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                mainSwiperRef.current?.slideNext();
              }}
              aria-label="Ảnh tiếp theo"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white hover:border-[var(--amber)] hover:text-[var(--amber)] transition-colors"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Bottom Counter & Lightbox Trigger */}
        {currentUrl && (
          <>
            <span className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-md border border-white/15 bg-black/75 px-2.5 py-1 font-hud text-[11px] font-bold text-white">
              {selectedIdx + 1} / {totalCount}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setZoomScale(1);
                setLightboxOpen(true);
              }}
              className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/75 px-3 py-1.5 font-hud text-xs text-white hover:border-[var(--amber)]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Bấm xem toàn màn hình
            </button>
          </>
        )}
      </div>

      {/* Inline Thumbnail Strip (Swiper FreeMode + Thumbs) */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/55 p-2.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-hud text-[11px] font-bold uppercase text-cyan-300">
            ẢNH CHI TIẾT CỦA MÁY ({totalCount || 1})
          </span>
          {totalCount > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => mainSwiperRef.current?.slidePrev()}
                aria-label="Ảnh trước"
                className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] hover:border-cyan-400"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => mainSwiperRef.current?.slideNext()}
                aria-label="Ảnh tiếp theo"
                className="flex h-7 w-7 items-center justify-center rounded border border-[var(--border)] bg-[var(--surface-2)] hover:border-cyan-400"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {totalCount > 0 ? (
          <div onDragStart={(e) => e.preventDefault()} className="select-none">
            <Swiper
              modules={[FreeMode, Thumbs]}
              onSwiper={setInlineThumbs}
              freeMode={{ enabled: true, momentum: true, momentumRatio: 0.9, sticky: false }}
              watchSlidesProgress
              slidesPerView="auto"
              spaceBetween={8}
              threshold={5}
              grabCursor
              preventClicks
              preventClicksPropagation
              className="w-full"
            >
            {mediaList.map((url, idx) => (
              <SwiperSlide key={idx} className="!w-20 sm:!w-24">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIdx(idx);
                    if (totalCount > 1) {
                      mainSwiperRef.current?.slideToLoop(idx);
                    } else {
                      mainSwiperRef.current?.slideTo(idx);
                    }
                  }}
                  className={`block w-full aspect-video overflow-hidden rounded-lg border-2 transition-all ${
                    idx === selectedIdx
                      ? "border-[var(--amber)] shadow-[0_0_10px_rgba(242,177,52,0.4)]"
                      : "border-transparent opacity-65 hover:opacity-100"
                  }`}
                >
                  <SmartMedia
                    src={url}
                    alt={`${laptop.title} ảnh ${idx + 1}`}
                    placeholderColor={laptop.placeholderColor}
                    compact
                    className="h-full w-full pointer-events-none"
                  />
                </button>
              </SwiperSlide>
            ))}
          </Swiper>
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="aspect-video overflow-hidden rounded-lg border border-[var(--border)] opacity-70"
              >
                <SmartMedia
                  src={null}
                  alt={`${laptop.title} placeholder ${idx + 1}`}
                  placeholderColor={laptop.placeholderColor}
                  compact
                  className="h-full w-full"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full-Screen Lightbox rendered via Portal onto document.body so it escapes clip-path/transform stacking contexts */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {lightboxOpen && currentUrl && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="fixed inset-0 z-[120] flex flex-col bg-black/20 text-white backdrop-blur-[2px] select-none"
                role="dialog"
                aria-modal="true"
                aria-label="Xem ảnh phóng to"
              >
                {/* Top HUD Control Bar */}
                <div className="flex items-center justify-between gap-3 border-b border-cyan-400/20 bg-[#081326]/75 px-4 sm:px-6 py-3 backdrop-blur-md">
                  <div className="min-w-0 flex items-center gap-3">
                    <span className="shrink-0 rounded-lg border border-[var(--amber)]/50 bg-[var(--amber)]/15 px-2.5 py-1 font-hud text-xs font-extrabold text-[var(--amber)]">
                      {String(selectedIdx + 1).padStart(2, "0")} /{" "}
                      {String(totalCount).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="hidden sm:inline-block rounded border border-cyan-400/40 bg-cyan-500/15 px-1.5 py-0.5 font-hud text-[10px] font-bold uppercase text-[#67e8f9]">
                          {laptop.category.badgeLabel}
                        </span>
                        <span className="truncate font-hud text-xs sm:text-sm font-bold text-white">
                          {laptop.title}
                        </span>
                      </div>
                      {zoomScale > 1 && (
                        <div className="mt-0.5 font-hud text-[10px] font-bold text-[#67e8f9]">
                          Zoom {zoomScale.toFixed(1)}× • Kéo ảnh tự do để soi từng góc
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleToggleZoom}
                      aria-label={zoomScale > 1 ? "Thu nhỏ 1x" : "Phóng to chi tiết"}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 font-hud text-xs font-bold text-[#67e8f9] hover:border-cyan-300 hover:bg-cyan-500/25 transition-colors"
                    >
                      {zoomScale > 1 ? (
                        <ZoomOut className="h-4 w-4" />
                      ) : (
                        <ZoomIn className="h-4 w-4" />
                      )}
                      <span className="hidden sm:inline">
                        {zoomScale > 1 ? "Thu nhỏ 1x" : "Zoom 2.4x"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={closeLightbox}
                      aria-label="Đóng xem ảnh"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 font-hud text-xs font-bold text-white hover:border-[var(--amber)] hover:text-[var(--amber)] transition-colors"
                    >
                      <X className="h-4 w-4" />
                      <span className="hidden sm:inline">Đóng</span>
                    </button>
                  </div>
                </div>

                {/* Center Swiper Zoom Stage */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => {
                    const target = e.target as HTMLElement;
                    if (!target.closest("img, button, .swiper-button-next, .swiper-button-prev")) {
                      closeLightbox();
                    }
                  }}
                  className="relative flex-1 min-h-0"
                >
                  {/* Subtle Cyber Corner Reticles */}
                  <span className="pointer-events-none absolute left-4 top-4 z-10 h-5 w-5 border-l-2 border-t-2 border-cyan-400/35" />
                  <span className="pointer-events-none absolute right-4 top-4 z-10 h-5 w-5 border-r-2 border-t-2 border-cyan-400/35" />
                  <span className="pointer-events-none absolute bottom-4 left-4 z-10 h-5 w-5 border-b-2 border-l-2 border-cyan-400/35" />
                  <span className="pointer-events-none absolute bottom-4 right-4 z-10 h-5 w-5 border-b-2 border-r-2 border-cyan-400/35" />

                  <Swiper
                    modules={[Zoom, Thumbs, Keyboard]}
                    initialSlide={selectedIdx}
                    loop={totalCount > 1}
                    onSwiper={(sw) => {
                      lightboxSwiperRef.current = sw;
                    }}
                    thumbs={{
                      swiper:
                        lightboxThumbs && !lightboxThumbs.destroyed
                          ? lightboxThumbs
                          : null,
                    }}
                    zoom={{ maxRatio: 3, minRatio: 1, toggle: true }}
                    keyboard={{ enabled: true }}
                    onZoomChange={(_, scale) => setZoomScale(scale)}
                    onSlideChange={(sw) => {
                      setSelectedIdx(sw.realIndex);
                      if (totalCount > 1) {
                        mainSwiperRef.current?.slideToLoop(sw.realIndex);
                      } else {
                        mainSwiperRef.current?.slideTo(sw.realIndex);
                      }
                      setZoomScale(1);
                    }}
                    grabCursor
                    spaceBetween={20}
                    speed={380}
                    threshold={5}
                    className="h-full w-full"
                  >
                    {mediaList.map((url, idx) => (
                      <SwiperSlide
                        key={idx}
                        className="flex h-full w-full items-center justify-center p-4 sm:p-8"
                      >
                        <div
                          className="swiper-zoom-container h-full w-full flex items-center justify-center cursor-zoom-out"
                          onClick={(e) => {
                            if (!(e.target as HTMLElement).closest("img")) {
                              closeLightbox();
                            }
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={url}
                            alt={`${laptop.title} (${idx + 1}/${totalCount})`}
                            draggable={false}
                            className="max-h-full max-w-full rounded-lg object-contain shadow-[0_24px_70px_rgba(0,0,0,0.75)] cursor-default"
                          />
                        </div>
                      </SwiperSlide>
                    ))}
                  </Swiper>

                  {totalCount > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => lightboxSwiperRef.current?.slidePrev()}
                        aria-label="Ảnh trước"
                        className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-cyan-400/35 bg-[#091529]/85 text-white backdrop-blur-md hover:border-[var(--amber)] hover:text-[var(--amber)] transition-all shadow-lg"
                      >
                        <ChevronLeft className="h-6 w-6" />
                      </button>
                      <button
                        type="button"
                        onClick={() => lightboxSwiperRef.current?.slideNext()}
                        aria-label="Ảnh tiếp theo"
                        className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-cyan-400/35 bg-[#091529]/85 text-white backdrop-blur-md hover:border-[var(--amber)] hover:text-[var(--amber)] transition-all shadow-lg"
                      >
                        <ChevronRight className="h-6 w-6" />
                      </button>
                    </>
                  )}
                </motion.div>

                {/* Bottom Floating Thumbnail Dock */}
                <div className="border-t border-cyan-400/20 bg-[#081326]/75 px-3 sm:px-6 py-3 backdrop-blur-md">
                  <div
                    className="mx-auto max-w-4xl"
                    onDragStart={(e) => e.preventDefault()}
                  >
                    <Swiper
                      modules={[FreeMode, Thumbs]}
                      onSwiper={setLightboxThumbs}
                      freeMode={{
                        enabled: true,
                        momentum: true,
                        momentumRatio: 0.9,
                        sticky: false,
                      }}
                      watchSlidesProgress
                      slidesPerView="auto"
                      centerInsufficientSlides
                      spaceBetween={8}
                      threshold={5}
                      grabCursor
                      preventClicks
                      preventClicksPropagation
                    >
                      {mediaList.map((url, idx) => (
                        <SwiperSlide key={idx} className="!w-20 sm:!w-24">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedIdx(idx);
                              if (totalCount > 1) {
                                lightboxSwiperRef.current?.slideToLoop(idx);
                              } else {
                                lightboxSwiperRef.current?.slideTo(idx);
                              }
                            }}
                            className={`block h-14 w-full sm:h-16 overflow-hidden rounded-lg border-2 transition-all ${
                              idx === selectedIdx
                                ? "border-[var(--amber)] scale-[1.03] shadow-[0_0_16px_rgba(242,177,52,0.6)]"
                                : "border-white/15 opacity-55 hover:opacity-100"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={`Thumbnail ${idx + 1}`}
                              draggable={false}
                              className="h-full w-full object-cover pointer-events-none"
                            />
                          </button>
                        </SwiperSlide>
                      ))}
                    </Swiper>
                  </div>
                  <p className="mt-2 text-center font-hud text-[11px] text-slate-400">
                    {zoomScale > 1
                      ? "Kéo ảnh tự do để soi mọi góc • Nhấp đúp hoặc bấm Thu nhỏ 1x để quay lại"
                      : "Vuốt để chuyển ảnh • Nhấp đúp hoặc bấm Zoom 2.4x để soi chi tiết • Nhấn ESC để đóng"}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}

export function LaptopActionBox({
  laptop,
  setting,
}: LaptopDetailClientProps) {
  const { buyNow, addToCart, isCheckoutOpen } = useStore();
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [selectedUpgradeIds, setSelectedUpgradeIds] = useState<string[]>([]);
  const [upgradesOpen, setUpgradesOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);
  const [showDesktopStickyBar, setShowDesktopStickyBar] = useState(false);
  const actionBoxRef = useRef<HTMLDivElement | null>(null);
  const isSold = laptop.status === "SOLD";

  useEffect(() => {
    const el = actionBoxRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowDesktopStickyBar(!entry.isIntersecting && entry.boundingClientRect.bottom < 80);
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!laptop.flashSaleEndsAt) return;
    setNowMs(Date.now());
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [laptop.flashSaleEndsAt]);

  const flashSaleEndMs = laptop.flashSaleEndsAt
    ? new Date(laptop.flashSaleEndsAt).getTime()
    : 0;
  const isFlashSaleActive = Boolean(
    laptop.flashSalePrice &&
      laptop.flashSalePrice > 0 &&
      flashSaleEndMs > nowMs
  );
  const flashRemainingText = (() => {
    if (!isFlashSaleActive) return "";
    if (nowMs === 0) return "--:--:--";
    const totalSec = Math.max(0, Math.floor((flashSaleEndMs - nowMs) / 1000));
    const days = Math.floor(totalSec / 86400);
    const hrs = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, "0");
    return days > 0
      ? `${days}n ${pad(hrs)}:${pad(mins)}:${pad(secs)}`
      : `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  })();
  const effectiveBasePrice =
    isFlashSaleActive && laptop.flashSalePrice && laptop.flashSalePrice < laptop.price
      ? laptop.flashSalePrice
      : laptop.price;

  const effectiveStrikePrice =
    isFlashSaleActive && laptop.flashSalePrice && laptop.flashSalePrice < laptop.price
      ? Math.max(laptop.price, laptop.originalPrice || 0)
      : laptop.originalPrice;

  const upgradeOptions = laptop.upgradeOptions || [];
  const chosenUpgrades = upgradeOptions.filter((u) =>
    selectedUpgradeIds.includes(u.id)
  );
  const extraUpgradeCost = chosenUpgrades.reduce(
    (sum, u) => sum + (Number(u.price) || 0),
    0
  );
  const finalUnitPrice = effectiveBasePrice + extraUpgradeCost;

  const toggleUpgrade = (id: string) => {
    setSelectedUpgradeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const discountPct =
    effectiveStrikePrice && effectiveStrikePrice > effectiveBasePrice
      ? Math.round(
          ((effectiveStrikePrice - effectiveBasePrice) / effectiveStrikePrice) *
            100
        )
      : 0;

  useEffect(() => {
    fetch(`/api/laptops/${laptop.id}/view`, { method: "POST" }).catch(() => undefined);
  }, [laptop.id]);

  const handleAddToCart = () => {
    addToCart(
      {
        laptopId: laptop.id,
        title: laptop.title,
        slug: laptop.slug,
        price: effectiveBasePrice,
        placeholderColor: laptop.placeholderColor,
        coverImageUrl: laptop.coverImageUrl,
        selectedUpgrades: chosenUpgrades,
        unitExtraPrice: extraUpgradeCost,
      },
      false
    );
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1400);
  };

  const quickChips = [
    laptop.cpu ? laptop.cpu.split("(")[0].trim() : "",
    laptop.ram ? laptop.ram.split("(")[0].trim() : "",
    laptop.ssd ? laptop.ssd.split("(")[0].trim() : "",
    laptop.gpu && /(RTX|GTX|Radeon|Quadro)/i.test(laptop.gpu)
      ? laptop.gpu.split("(")[0].trim()
      : laptop.screen
      ? laptop.screen.split("(")[0].trim()
      : "",
  ].filter(Boolean);

  return (
    <>
      <div
        ref={actionBoxRef}
        className="hud-frame hud-chamfer flex h-full flex-col justify-between gap-4 p-4 sm:p-5"
      >
        {/* Top: Status, Price & Key Highlights */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
            <span className="font-hud text-xs font-bold uppercase tracking-wider text-cyan-300">
              THÔNG TIN ĐẶT MUA
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 font-hud text-[11px] font-bold ${
                isSold
                  ? "border-[var(--red)]/50 bg-[var(--red)]/10 text-[var(--red)]"
                  : "border-[var(--teal)]/50 bg-[var(--teal)]/15 text-[var(--teal)]"
              }`}
            >
              {!isSold && <NeonPulseBeacon />}
              {isSold ? "Đã bán" : "Sẵn hàng tại shop"}
            </span>
          </div>

          {/* Price & Condition (Cyber Hologram Glass Showcase) */}
          <div className="cyber-hologram-card rounded-2xl p-3.5 space-y-2">
            {isFlashSaleActive && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-rose-600/20 to-amber-500/20 border border-rose-500/45 px-2.5 py-1.5 font-hud text-[10.5px] font-extrabold uppercase text-[var(--red)]">
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 animate-pulse" />
                  FLASH SALE ĐANG DIỄN RA
                </span>
                {flashRemainingText && (
                  <span className="rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 px-2 py-0.5 text-white shadow-sm">
                    Còn lại: {flashRemainingText}
                  </span>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="font-hud text-2xl sm:text-3xl font-extrabold text-[var(--amber)]">
                {formatVnd(finalUnitPrice)}
              </div>
              <span className="liquid-glass-pill-active rounded-lg px-2.5 py-0.5 font-hud text-[11px] font-semibold">
                {laptop.condition}
              </span>
            </div>
            {Boolean(effectiveStrikePrice && effectiveStrikePrice > effectiveBasePrice) &&
              effectiveStrikePrice && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[var(--muted)] line-through">
                  {formatVnd(effectiveStrikePrice)}
                </span>
                <span className="rounded-md bg-gradient-to-r from-rose-600 to-amber-500 px-2 py-0.5 font-hud text-[11px] font-bold text-white shadow-sm">
                  -{discountPct}% • Tiết kiệm {formatVnd(effectiveStrikePrice - effectiveBasePrice)}
                </span>
              </div>
            )}
            {!isSold && (
              <div className="pt-1 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[var(--muted)]">
                  Trả góp chỉ từ{" "}
                  <strong className="text-emerald-300">
                    {formatVnd(Math.round((finalUnitPrice * 0.8) / 12 / 1000) * 1000)}/tháng
                  </strong>
                </span>
                <Link
                  href={`/tra-gop?price=${finalUnitPrice}`}
                  className="font-hud text-[11px] font-bold text-[var(--cyan)] hover:underline"
                >
                  Tính trả góp →
                </Link>
              </div>
            )}
          </div>

          {/* Hardware Upgrade Configurator (Compact collapsible Liquid Glass) */}
          {upgradeOptions.length > 0 && !isSold && (
            <div className="liquid-glass rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setUpgradesOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs hover:bg-[var(--surface-2)] transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 font-hud font-bold text-[var(--text)]">
                  <Wrench className="h-3.5 w-3.5 text-[var(--amber)]" />
                  Tùy chọn nâng cấp ({upgradeOptions.length} gói)
                  {chosenUpgrades.length > 0 && (
                    <span className="liquid-glass-pill-gold rounded px-1.5 py-0.5 text-[10px] font-bold">
                      Đã chọn {chosenUpgrades.length} (+{formatVnd(extraUpgradeCost)})
                    </span>
                  )}
                </span>
                <span className="inline-flex items-center gap-1 font-hud text-[11px] font-semibold text-[var(--cyan)]">
                  {upgradesOpen ? "Thu gọn" : "Mở nâng cấp"}
                  <ChevronRight
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      upgradesOpen ? "rotate-90" : ""
                    }`}
                  />
                </span>
              </button>

              {upgradesOpen && (
                <div className="border-t hairline-border p-2.5 grid grid-cols-1 gap-1.5">
                  {upgradeOptions.map((opt) => {
                    const active = selectedUpgradeIds.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleUpgrade(opt.id)}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs ${
                          active
                            ? "liquid-glass-pill-gold font-semibold"
                            : "liquid-glass-pill text-[var(--muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        <span className="font-medium">{opt.label}</span>
                        <span className="font-hud font-bold text-[var(--amber)]">
                          +{formatVnd(opt.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Concise Key Spec Pills */}
          {quickChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {quickChips.map((chip, idx) => (
                <span
                  key={idx}
                  className="liquid-glass-pill rounded-lg px-2.5 py-1 font-hud text-[11px] font-medium text-[var(--text)]"
                >
                  {chip}
                </span>
              ))}
            </div>
          )}

          {/* Gift Banner (Single Source of Truth) */}
          {laptop.gifts && (
            <div className="flex items-start gap-2 rounded-lg border border-dashed border-[var(--amber)]/55 bg-[var(--amber)]/10 px-3 py-2.5 text-xs">
              <Gift className="h-4 w-4 shrink-0 text-[var(--amber)] mt-0.5" />
              <div className="min-w-0 leading-relaxed">
                <span className="font-hud font-bold text-[var(--amber)]">Quà tặng kèm: </span>
                <span className="text-[var(--text)]">{laptop.gifts}</span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom: CTAs & Store Assurance */}
        <div className="space-y-3">
          <div className="space-y-2">
            {isSold ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Link
                  href={`/laptop?category=${encodeURIComponent(laptop.category.slug)}&inStock=1`}
                  className="hud-btn-gold hud-chamfer-sm flex items-center justify-center gap-2 py-3 px-4 text-xs uppercase tracking-wider"
                >
                  <Sparkles className="h-4 w-4 shrink-0" />
                  Xem Máy Tương Tự Còn Hàng
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("tb-open-chat", {
                        detail: {
                          draft: `Mình thấy mẫu ${laptop.title} đã bán, shop tư vấn giúp mình mẫu cấu hình tương tự còn hàng nhé.`,
                        },
                      })
                    )
                  }
                  className="flex items-center justify-center gap-2 rounded-lg border border-cyan-400/50 bg-cyan-500/15 py-3 px-4 font-hud text-xs font-bold uppercase tracking-wider text-cyan-300 hover:bg-cyan-500/25 transition-colors"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  Nhờ Shop Tìm Máy Này
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  buyNow({
                    laptopId: laptop.id,
                    title: laptop.title,
                    slug: laptop.slug,
                    price: effectiveBasePrice,
                    placeholderColor: laptop.placeholderColor,
                    coverImageUrl: laptop.coverImageUrl,
                    selectedUpgrades: chosenUpgrades,
                    unitExtraPrice: extraUpgradeCost,
                  })
                }
                className="hud-btn-gold hud-chamfer-sm flex w-full items-center justify-center gap-2 py-3 text-sm uppercase tracking-wider"
              >
                <Sparkles className="h-4 w-4" />
                Đặt Mua Ngay
              </button>
            )}

            <div className={`grid gap-2 ${isSold ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}`}>
              <a
                href={`tel:${setting.phone}`}
                className="hud-btn-teal hud-chamfer-sm flex items-center justify-center gap-1.5 py-2.5 font-hud text-xs"
              >
                <Phone className="h-3.5 w-3.5" />
                Gọi {setting.phone}
              </a>
              <a
                href={setting.zaloUrl || `https://zalo.me/${setting.phone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hud-btn-cyan hud-chamfer-sm flex items-center justify-center gap-1.5 py-2.5 font-hud text-xs"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Chat Zalo
              </a>
              {!isSold && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleAddToCart}
                  className={`col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-2 font-hud text-xs font-semibold ${
                    addedFeedback
                      ? "border border-[var(--teal)] bg-[var(--teal)]/15 text-[var(--teal)]"
                      : "liquid-glass-pill text-[var(--text)]"
                  }`}
                >
                  {addedFeedback ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Đã thêm giỏ
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Thêm vào giỏ
                    </>
                  )}
                </motion.button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/dat-lich?laptopId=${encodeURIComponent(laptop.id)}`}
                className="liquid-glass-pill flex items-center justify-center gap-1.5 rounded-xl py-2 font-hud text-[11px] font-bold text-[var(--text)] hover:text-[var(--cyan)]"
              >
                <CalendarClock className="h-3.5 w-3.5 text-[var(--amber)]" />
                Hẹn xem máy
              </Link>
              <Link
                href={`/thu-cu-doi-moi?target=${encodeURIComponent(laptop.id)}`}
                className="liquid-glass-pill flex items-center justify-center gap-1.5 rounded-xl py-2 font-hud text-[11px] font-bold text-[var(--text)] hover:text-[var(--teal)]"
              >
                <Repeat className="h-3.5 w-3.5 text-[var(--teal)]" />
                Thu cũ lên đời
              </Link>
            </div>
          </div>

          {/* Store Assurance & Pickup */}
          <div className="liquid-glass rounded-xl p-3 space-y-2 text-xs text-[var(--muted)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[var(--cyan)]" />
                <span>Bao test 7 ngày đổi trả</span>
              </div>
              <Link
                href="/quy-trinh-test"
                className="font-hud text-[11px] font-bold text-[var(--teal)] hover:underline"
              >
                Xem quy trình test 15 bước →
              </Link>
            </div>
            <div className="flex items-start justify-between gap-2 border-t hairline-border pt-2">
              <div className="flex items-start gap-1.5 min-w-0">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--amber)] mt-0.5" />
                <span className="leading-snug">
                  {setting.address}
                  {setting.workingHours ? ` (${setting.workingHours})` : ""}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                {setting.facebookUrl?.trim() && (
                  <a
                    href={setting.facebookUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-hud text-[11px] font-bold text-[var(--fb-text)] hover:underline"
                  >
                    Facebook →
                  </a>
                )}
                <a
                  href={setting.googleMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-hud text-[11px] font-bold text-cyan-300 hover:underline"
                >
                  Xem Map →
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Scroll-Aware Sticky Buy Mini-Bar (wrapper centers via flexbox so Framer Motion y-transform never overwrites -translate-x-1/2) */}
      <AnimatePresence>
        {!isCheckoutOpen && showDesktopStickyBar && (
          <div className="hidden md:flex fixed bottom-4 inset-x-0 z-30 pointer-events-none justify-center px-16">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto w-full max-w-[760px]"
            >
              <div className="liquid-glass-elevated flex items-center justify-between gap-3 rounded-2xl border border-[var(--cyan-border)] px-3.5 py-2.5 shadow-[0_16px_42px_rgba(2,6,18,0.6)]">
                <div className="flex items-center gap-3 min-w-0">
                  <SmartMedia
                    src={laptop.coverImageUrl}
                    alt={laptop.title}
                    placeholderColor={laptop.placeholderColor}
                    compact
                    priority
                    className="h-11 w-16 shrink-0 rounded-lg border border-[var(--border)] overflow-hidden"
                  />
                  <div className="min-w-0">
                    <div className="font-hud text-xs font-bold text-[var(--text)] truncate">
                      {laptop.title}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-hud text-base font-extrabold text-[var(--amber)]">
                        {formatVnd(finalUnitPrice)}
                      </span>
                      {chosenUpgrades.length > 0 && (
                        <span className="rounded bg-[var(--cyan-soft)] px-1.5 py-0.5 font-hud text-[10px] font-bold text-[var(--cyan)]">
                          +{chosenUpgrades.length} nâng cấp
                        </span>
                      )}
                      {isSold && (
                        <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-hud text-[10px] font-bold text-[var(--red)]">
                          Đã bán
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`tel:${setting.phone}`}
                    className="liquid-glass-pill inline-flex h-10 items-center gap-1.5 rounded-xl px-3 font-hud text-xs font-bold text-[var(--teal)] hover:border-[var(--teal)]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>Gọi ngay</span>
                  </a>
                  {!isSold && (
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-3 font-hud text-xs font-bold transition-colors ${
                        addedFeedback
                          ? "border border-[var(--teal)] bg-[var(--teal)]/15 text-[var(--teal)]"
                          : "liquid-glass-pill text-[var(--text)]"
                      }`}
                    >
                      {addedFeedback ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Đã thêm</span>
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="h-3.5 w-3.5" />
                          <span>Thêm giỏ</span>
                        </>
                      )}
                    </button>
                  )}
                  {isSold ? (
                    <Link
                      href={`/laptop?category=${encodeURIComponent(laptop.category.slug)}&inStock=1`}
                      className="hud-btn-gold hud-chamfer-sm inline-flex h-10 items-center gap-1.5 px-4 font-hud text-xs font-extrabold uppercase tracking-wide"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Xem máy tương tự</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        buyNow({
                          laptopId: laptop.id,
                          title: laptop.title,
                          slug: laptop.slug,
                          price: effectiveBasePrice,
                          placeholderColor: laptop.placeholderColor,
                          coverImageUrl: laptop.coverImageUrl,
                          selectedUpgrades: chosenUpgrades,
                          unitExtraPrice: extraUpgradeCost,
                        })
                      }
                      className="hud-btn-gold hud-chamfer-sm inline-flex h-10 items-center gap-1.5 px-4 font-hud text-xs font-extrabold uppercase tracking-wide"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Đặt Mua Ngay</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Sticky Mobile Liquid Glass Buy Bar */}
      {!isCheckoutOpen && (
        <div
          className="liquid-glass-elevated md:hidden fixed bottom-0 inset-x-0 z-30 rounded-t-2xl border-b-0 border-t border-[var(--cyan-border)] px-3 py-2.5"
          style={{ paddingBottom: "max(0.625rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-hud text-base font-extrabold text-[var(--amber)] leading-tight">
                {formatVnd(finalUnitPrice)}
              </div>
              <div className="text-[11px] text-[var(--muted)] truncate">
                {isSold
                  ? "Đã bán • Sẵn máy tương tự"
                  : chosenUpgrades.length > 0
                  ? `Gồm ${chosenUpgrades.length} nâng cấp (+${formatVnd(extraUpgradeCost)})`
                  : isFlashSaleActive
                  ? "Giá Flash Sale đang áp dụng"
                  : laptop.condition}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <a
                href={`tel:${setting.phone}`}
                aria-label="Gọi tư vấn"
                title={`Gọi ${setting.phone}`}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-teal-400/60 bg-teal-500/15 text-[var(--teal)]"
              >
                <Phone className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("tb-open-chat"))}
                aria-label="Chat với shop"
                title="Chat với shop"
                className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/55 bg-cyan-500/15 text-[var(--cyan)]"
              >
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <MessageCircle className="h-4 w-4" />
              </button>
              <a
                href={setting.zaloUrl || `https://zalo.me/${setting.phone}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat Zalo với shop"
                title="Chat Zalo"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-400/55 bg-sky-500/15 text-sky-300"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                  <path d="M9 9h6l-6 6h6" />
                </svg>
              </a>
              {isSold ? (
                <Link
                  href={`/laptop?category=${encodeURIComponent(laptop.category.slug)}&inStock=1`}
                  className="hud-btn-gold flex h-11 items-center justify-center rounded-xl px-3.5 font-hud text-[11px] uppercase tracking-wide"
                >
                  Tìm Máy Khác
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    buyNow({
                      laptopId: laptop.id,
                      title: laptop.title,
                      slug: laptop.slug,
                      price: effectiveBasePrice,
                      placeholderColor: laptop.placeholderColor,
                      coverImageUrl: laptop.coverImageUrl,
                      selectedUpgrades: chosenUpgrades,
                      unitExtraPrice: extraUpgradeCost,
                    })
                  }
                  className="hud-btn-gold h-11 rounded-xl px-4 font-hud text-xs font-extrabold uppercase tracking-wide"
                >
                  Đặt Mua
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function LaptopFaqAccordion({ faqs }: { faqs: FaqItem[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  if (faqs.length === 0) return null;

  return (
    <section className="hud-frame hud-chamfer p-5 sm:p-6 space-y-3">
      <h2 className="font-hud text-base sm:text-lg font-bold text-cyan-300 border-b border-[var(--border)] pb-3">
        ❓ Hỏi đáp khi mua laptop
      </h2>
      <div className="space-y-2.5">
        {faqs.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className={`liquid-glass rounded-xl overflow-hidden transition-all ${
                isOpen ? "border-[var(--cyan)] shadow-[0_6px_20px_var(--neon-shadow)]" : ""
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-hud text-xs font-bold text-[var(--cyan)] shrink-0">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="font-hud text-xs sm:text-sm font-semibold text-[var(--text)]">
                    {faq.question}
                  </span>
                </div>
                <span className="liquid-glass-pill-gold flex h-6 w-6 shrink-0 items-center justify-center rounded-md">
                  {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                </span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="border-t hairline-border bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--muted)] leading-relaxed">
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
