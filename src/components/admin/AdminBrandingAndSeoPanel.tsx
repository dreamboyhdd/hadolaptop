"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Images,
  RefreshCw,
  Sparkles,
  Upload,
} from "lucide-react";
import { SmartMedia } from "../SmartMedia";
import { DEFAULT_SLOT_IMAGE_MAP } from "@/lib/default-media";
import {
  deriveShortArea,
  resolveEffectiveSeoMeta,
  type BrandConfigFields,
} from "@/lib/brand-defaults";

export interface BrandImageSlotItem {
  id: string;
  slotKey: string;
  label: string;
  description: string;
  recommendedSize: string;
  placeholderColor: string;
  imageUrl: string | null;
}

interface AdminBrandingAndSeoPanelProps {
  setting: BrandConfigFields;
  onChangeSetting: (patch: Partial<BrandConfigFields>) => void;
  onSaveSetting: () => Promise<void>;
  saving?: boolean;
  brandSlots: BrandImageSlotItem[];
  uploadingImage: boolean;
  onUploadSlotFile: (file: File, slotKey: string) => Promise<unknown>;
  onUpdateSlot: (
    slotKey: string,
    patch: { imageUrl?: string | null; placeholderColor?: string }
  ) => Promise<void>;
  onOpenCdn: () => void;
  onPreviewImage?: (url: string, title: string) => void;
}

export function AdminBrandingAndSeoPanel({
  setting,
  onChangeSetting,
  onSaveSetting,
  saving = false,
  brandSlots,
  uploadingImage,
  onUploadSlotFile,
  onUpdateSlot,
  onOpenCdn,
  onPreviewImage,
}: AdminBrandingAndSeoPanelProps) {
  const [submitting, setSubmitting] = useState(false);

  const effectiveSeo = resolveEffectiveSeoMeta(setting);
  const previewDomain = (setting.siteUrl?.trim() || "https://tenmien-cua-ban.vn")
    .replace(/\/+$/, "");
  const previewHost = previewDomain.replace(/^https?:\/\//i, "");

  const ogSlot = brandSlots.find((s) => s.slotKey === "seo_og_default");
  const faviconSlot = brandSlots.find((s) => s.slotKey === "store_favicon");
  const effectiveOgUrl =
    ogSlot?.imageUrl || DEFAULT_SLOT_IMAGE_MAP.seo_og_default || null;
  const effectiveFaviconUrl =
    faviconSlot?.imageUrl || DEFAULT_SLOT_IMAGE_MAP.store_favicon || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSaveSetting();
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoGenerateSeo = () => {
    const area = deriveShortArea(
      setting.shortArea,
      setting.address,
      setting.storeName
    );
    const name = setting.storeName.trim() || "Shop Laptop";
    const tagline = setting.tagline.trim() || "Laptop Tuyển Chọn Nguyên Zin";
    const address = setting.address.trim();
    const phone = setting.phone.trim();

    onChangeSetting({
      seoTitle: `${name} | ${tagline}`,
      seoDescription: `Cửa hàng laptop văn phòng, gaming, đồ họa, MacBook nguyên zin${
        address ? ` tại ${address}` : ""
      }. Bảo hành từ 1 đến 12 tháng, bao test 7 ngày.${
        phone ? ` Hotline ${phone}.` : ""
      }`,
      seoKeywords: [
        name.toLowerCase(),
        `mua laptop ${area.toLowerCase()}`,
        `laptop uy tín ${area.toLowerCase()}`,
        "laptop văn phòng giá tốt",
        `laptop gaming ${area.toLowerCase()}`,
      ].join(", "),
    });
  };

  const isBusy = saving || submitting;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-hud text-lg font-bold text-[var(--text)] flex items-center gap-2">
            <Globe className="h-5 w-5 text-[var(--cyan)]" />
            Quản Lý Thương Hiệu &amp; Chuẩn SEO Toàn Hệ Thống
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Thay đổi tại đây sẽ tự động đồng bộ 100% lên Header, Footer, Trang chủ, Trang sản phẩm, Live Chat AI, Blog AI, Email và Google/Zalo SEO.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-2 font-hud text-xs font-bold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Xem Trang Chủ
          </Link>
          <button
            type="submit"
            disabled={isBusy}
            className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-2 px-4 py-2 font-hud text-xs uppercase disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {isBusy ? "Đang lưu..." : "Lưu Thương Hiệu & SEO"}
          </button>
        </div>
      </div>

      {/* 1. Nhận diện Thương hiệu & Liên hệ cốt lõi */}
      <div className="hud-frame hud-chamfer p-5 space-y-4">
        <div className="border-b hairline-border pb-2.5">
          <h3 className="font-hud text-sm font-bold uppercase tracking-wider text-[var(--amber)]">
            1. Nhận Diện Thương Hiệu &amp; Thông Tin Liên Hệ Cốt Lõi
          </h3>
          <p className="text-[11px] text-[var(--muted)] mt-0.5">
            Dùng chung thống nhất trên thanh Header, chân trang Footer, nút Gọi/Zalo Mobile, hóa đơn đặt hàng và câu trả lời của Trợ lý AI.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Tên thương hiệu / Cửa hàng *
            </label>
            <input
              type="text"
              required
              value={setting.storeName}
              onChange={(e) => onChangeSetting({ storeName: e.target.value })}
              placeholder="vd: Hado Laptop Gaming"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm font-semibold text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-5">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Slogan / Khẩu hiệu thương hiệu
            </label>
            <input
              type="text"
              value={setting.tagline}
              onChange={(e) => onChangeSetting({ tagline: e.target.value })}
              placeholder="vd: Máy Chất, Giá Mềm, Chiến Game Êm"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Tên khu vực ngắn (Quận/Khu vực)
            </label>
            <input
              type="text"
              value={setting.shortArea}
              onChange={(e) => onChangeSetting({ shortArea: e.target.value })}
              placeholder="vd: Tân Bình, Cầu Giấy, Quận 1"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              SĐT / Hotline chính *
            </label>
            <input
              type="text"
              required
              value={setting.phone}
              onChange={(e) => onChangeSetting({ phone: e.target.value })}
              placeholder="vd: 0817762211"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm font-hud font-bold text-[var(--amber)]"
            />
          </div>

          <div className="lg:col-span-5">
            <div className="mb-1 flex items-center justify-between">
              <label className="font-hud text-xs text-[var(--muted)]">
                Link Zalo cửa hàng
              </label>
              <button
                type="button"
                onClick={() =>
                  onChangeSetting({
                    zaloUrl: `https://zalo.me/${setting.phone.replace(/\D/g, "")}`,
                  })
                }
                className="font-hud text-[10px] font-bold text-[var(--cyan)] hover:underline"
              >
                Tự điền từ SĐT
              </button>
            </div>
            <input
              type="text"
              value={setting.zaloUrl}
              onChange={(e) => onChangeSetting({ zaloUrl: e.target.value })}
              placeholder="https://zalo.me/0817762211"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-4">
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="font-hud text-xs text-[var(--muted)]">
                Link Facebook cửa hàng
              </label>
              {setting.facebookUrl?.trim() && (
                <a
                  href={setting.facebookUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-hud text-[10px] font-bold text-[var(--cyan)] hover:underline"
                >
                  Mở kiểm tra
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              )}
            </div>
            <input
              type="url"
              value={setting.facebookUrl || ""}
              onChange={(e) => onChangeSetting({ facebookUrl: e.target.value })}
              placeholder="https://www.facebook.com/..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-4">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Email hỗ trợ (hiển thị / khôi phục MK)
            </label>
            <input
              type="email"
              value={setting.supportEmail}
              onChange={(e) => onChangeSetting({ supportEmail: e.target.value })}
              placeholder="vd: hotro@tenmien.vn (tùy chọn)"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-8">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Địa chỉ cửa hàng đầy đủ *
            </label>
            <input
              type="text"
              required
              value={setting.address}
              onChange={(e) => onChangeSetting({ address: e.target.value })}
              placeholder="vd: 30/7 Nguyễn Hiến Lê, Phường 13, Tân Bình"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Tỉnh / Thành phố (Schema SEO)
            </label>
            <input
              type="text"
              value={setting.regionName}
              onChange={(e) => onChangeSetting({ regionName: e.target.value })}
              placeholder="vd: TP. Hồ Chí Minh, Hà Nội"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Giờ mở cửa
            </label>
            <input
              type="text"
              value={setting.workingHours}
              onChange={(e) => onChangeSetting({ workingHours: e.target.value })}
              placeholder="08:30 – 21:00 (Thứ 2 – Chủ Nhật)"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-6">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Link Google Maps chỉ đường
            </label>
            <input
              type="text"
              value={setting.googleMapUrl}
              onChange={(e) => onChangeSetting({ googleMapUrl: e.target.value })}
              placeholder="https://maps.app.goo.gl/..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-6">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Thông báo nổi trên chuông Header
            </label>
            <input
              type="text"
              value={setting.announcementText}
              onChange={(e) =>
                onChangeSetting({ announcementText: e.target.value })
              }
              placeholder="Bao test 7 ngày đổi trả, bảo hành 1 - 12 tháng..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-12">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Đoạn giới thiệu ngắn thương hiệu ở Footer
            </label>
            <textarea
              rows={2}
              value={setting.footerDescription}
              onChange={(e) =>
                onChangeSetting({ footerDescription: e.target.value })
              }
              placeholder="Chuyên laptop văn phòng, kỹ thuật, gaming & đồ họa tuyển chọn nguyên zin..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>
        </div>
      </div>

      {/* 2. Bộ Ảnh Nhận Diện Thương Hiệu (Logo, Favicon, OG Image) */}
      <div className="hud-frame hud-chamfer p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline-border pb-2.5">
          <div>
            <h3 className="font-hud text-sm font-bold uppercase tracking-wider text-[var(--cyan)]">
              2. Bộ Ảnh Nhận Diện Thương Hiệu (Logo • Favicon • Ảnh Thumbnail Chia Sẻ Link)
            </h3>
            <p className="text-[11px] text-[var(--muted)] mt-0.5">
              Upload trực tiếp Logo thương hiệu, biểu tượng tab trình duyệt và ảnh đại diện khi gửi link web qua Zalo/Facebook.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCdn}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 font-hud text-xs font-semibold text-[var(--cyan)] hover:bg-cyan-500/20 transition-colors"
          >
            <Images className="h-3.5 w-3.5" />
            Thư viện CDN →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {brandSlots.map((slot) => {
            const defaultUrl = DEFAULT_SLOT_IMAGE_MAP[slot.slotKey] || null;
            const effectiveUrl = slot.imageUrl || defaultUrl;
            const isCustom = Boolean(slot.imageUrl);
            const isSquare =
              slot.slotKey === "store_logo" || slot.slotKey === "store_favicon";

            return (
              <div
                key={slot.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <h4 className="font-hud text-xs font-bold text-[var(--text)]">
                      {slot.label}
                    </h4>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-hud text-[9.5px] font-bold ${
                        isCustom
                          ? "border-cyan-400/45 bg-cyan-500/15 text-[var(--cyan)]"
                          : "border-emerald-400/40 bg-emerald-500/10 text-[var(--teal)]"
                      }`}
                    >
                      {isCustom ? "Đã tùy chỉnh" : "Mặc định"}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--muted)] leading-snug">
                    {slot.description}
                  </p>
                  <p className="font-hud text-[10.5px] text-[var(--cyan)]">
                    Chuẩn: {slot.recommendedSize}
                  </p>
                </div>

                <div
                  onClick={() => {
                    if (effectiveUrl && onPreviewImage) {
                      onPreviewImage(effectiveUrl, slot.label);
                    }
                  }}
                  title={effectiveUrl ? "Bấm để xem ảnh lớn" : undefined}
                  className={`flex items-center justify-center rounded-lg border border-[var(--border)] bg-black/25 p-2 h-32 overflow-hidden ${
                    effectiveUrl ? "cursor-zoom-in hover:border-cyan-400/60 transition-colors" : ""
                  }`}
                >
                  <SmartMedia
                    src={effectiveUrl}
                    alt={slot.label}
                    placeholderColor={slot.placeholderColor}
                    placeholderLabel={slot.label}
                    fit={isSquare ? "contain" : "cover"}
                    className={
                      isSquare
                        ? "h-24 w-24 rounded-xl"
                        : "h-full w-full rounded-lg"
                    }
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="hud-btn-gold hud-chamfer-sm cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 font-hud text-[11px]">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImage ? "Đang tải..." : "Đổi ảnh"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onUploadSlotFile(f, slot.slotKey);
                      }}
                    />
                  </label>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={slot.placeholderColor}
                      onChange={(e) =>
                        onUpdateSlot(slot.slotKey, {
                          placeholderColor: e.target.value,
                        })
                      }
                      title="Màu nền dự phòng"
                      className="h-7 w-7 cursor-pointer rounded border border-[var(--border)] bg-transparent"
                    />
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSlot(slot.slotKey, { imageUrl: null })
                        }
                        className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1 font-hud text-[10.5px] text-red-400 hover:bg-red-500/20"
                      >
                        Mặc định
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Domain & Cấu hình SEO Toàn Trang + Live Preview */}
      <div className="hud-frame hud-chamfer p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline-border pb-2.5">
          <div>
            <h3 className="font-hud text-sm font-bold uppercase tracking-wider text-[var(--teal)]">
              3. Tên Miền (Domain) &amp; Cấu Hình SEO Toàn Trang
            </h3>
            <p className="text-[11px] text-[var(--muted)] mt-0.5">
              Nhập Domain thật khi đưa lên VPS để toàn bộ thẻ Canonical, Sitemap, Schema và Thumbnail Zalo/Facebook nhận đúng tên miền thương hiệu.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAutoGenerateSeo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/45 bg-purple-500/15 px-3 py-1.5 font-hud text-xs font-bold text-purple-200 hover:bg-purple-500/25 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Tự sinh SEO từ Thương hiệu
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Tên miền chính thức (Site URL chuẩn SEO)
            </label>
            <input
              type="text"
              value={setting.siteUrl}
              onChange={(e) => onChangeSetting({ siteUrl: e.target.value })}
              placeholder="vd: https://hadolaptop.shop"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm font-hud text-[var(--cyan)]"
            />
          </div>

          <div className="lg:col-span-7">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Tiêu đề SEO Trang chủ (để trống sẽ tự ghép Tên thương hiệu + Slogan)
            </label>
            <input
              type="text"
              value={setting.seoTitle}
              onChange={(e) => onChangeSetting({ seoTitle: e.target.value })}
              placeholder={effectiveSeo.title}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-7">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Mô tả Meta Description mặc định (140–160 ký tự, để trống tự sinh theo Địa chỉ &amp; SĐT)
            </label>
            <textarea
              rows={2}
              value={setting.seoDescription}
              onChange={(e) =>
                onChangeSetting({ seoDescription: e.target.value })
              }
              placeholder={effectiveSeo.description}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)]"
            />
          </div>

          <div className="lg:col-span-5">
            <label className="mb-1 block font-hud text-xs text-[var(--muted)]">
              Bộ từ khóa SEO (phân cách bằng dấu phẩy)
            </label>
            <textarea
              rows={2}
              value={setting.seoKeywords}
              onChange={(e) => onChangeSetting({ seoKeywords: e.target.value })}
              placeholder={effectiveSeo.keywords.join(", ")}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)]"
            />
          </div>
        </div>

        {/* Live Google & Social OG Previews */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          {/* Google Search Snippet Preview */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Xem trước kết quả Google Search
              </span>
              <RefreshCw className="h-3.5 w-3.5 text-[var(--cyan)]" />
            </div>
            <div className="rounded-xl bg-white p-3.5 text-slate-900 shadow-sm space-y-1">
              <div className="flex items-center gap-2">
                {effectiveFaviconUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={effectiveFaviconUrl}
                    alt=""
                    className="h-6 w-6 rounded-full border border-slate-200 object-contain"
                  />
                ) : null}
                <div className="leading-tight min-w-0">
                  <div className="text-xs font-semibold text-slate-800 truncate">
                    {setting.storeName || "Tên thương hiệu"}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {previewDomain}
                  </div>
                </div>
              </div>
              <div className="text-sm font-bold text-[#1a0dab] line-clamp-1 pt-0.5">
                {effectiveSeo.title}
              </div>
              <div className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {effectiveSeo.description}
              </div>
            </div>
          </div>

          {/* Zalo / Facebook OG Share Preview */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-2">
            <span className="font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)] block">
              Xem trước khi gửi Link qua Zalo / Facebook
            </span>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm">
              <div className="aspect-[1200/520] max-h-36 w-full overflow-hidden bg-slate-900">
                <SmartMedia
                  src={effectiveOgUrl}
                  alt={setting.storeName}
                  placeholderColor="#0f292e"
                  placeholderLabel="OG Image 1200x630"
                  className="h-full w-full"
                />
              </div>
              <div className="p-2.5 space-y-0.5 bg-slate-50 border-t border-slate-200">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 truncate">
                  {previewHost}
                </div>
                <div className="text-xs font-bold text-slate-900 line-clamp-1">
                  {effectiveSeo.ogTitle}
                </div>
                <div className="text-[11px] text-slate-600 line-clamp-1">
                  {effectiveSeo.ogDescription}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isBusy}
          className="hud-btn-gold hud-chamfer-sm inline-flex h-10 items-center justify-center gap-2 px-5 font-hud text-xs font-bold uppercase tracking-wide disabled:opacity-60 cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          {isBusy ? "Đang lưu..." : "Lưu Toàn Bộ Thương Hiệu & SEO"}
        </button>
      </div>
    </form>
  );
}
