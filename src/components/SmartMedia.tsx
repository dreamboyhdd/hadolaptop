"use client";

import React, { useEffect, useRef, useState } from "react";
import { ImageIcon } from "lucide-react";

interface SmartMediaProps {
  src?: string | null;
  alt: string;
  placeholderColor?: string;
  placeholderLabel?: string;
  className?: string;
  compact?: boolean;
  fit?: "cover" | "contain";
  priority?: boolean;
}

// In-memory set of image URLs already loaded in this browser session so Back/Forward renders instantly without skeleton flash
const loadedImageUrlCache = new Set<string>();
const failedVariantUrlCache = new Set<string>();

const CF_IMAGE_RESIZING_ENABLED =
  process.env.NEXT_PUBLIC_CF_IMAGE_RESIZING === "1";

function buildCfOptimizedSrc(src: string, width: number): string {
  if (!CF_IMAGE_RESIZING_ENABLED) return src;
  if (!src || src.startsWith("data:") || src.endsWith(".svg") || src.endsWith(".gif")) {
    return src;
  }
  if (src.startsWith("/cdn-cgi/image/")) return src;
  if (src.startsWith("/")) {
    return `/cdn-cgi/image/width=${width},quality=82,format=auto${src}`;
  }
  return src;
}

/**
 * Suy ra các biến thể -480w.webp, -960w.webp và .avif cho ảnh đã upload/migrate lên Cloudflare R2.
 */
function resolveR2ResponsiveVariants(
  src: string
): { smWebp: string; mdWebp: string; avif: string } | null {
  if (!src || failedVariantUrlCache.has(src)) return null;
  // Chỉ bật cho ảnh chuẩn multi-size do uploadBufferToCdn sinh trên R2 (laptops/YYYY-MM/<name>.webp)
  if (!/^https?:\/\/.+\/laptops\/\d{4}-\d{2}\/[^/?#]+\.webp$/i.test(src)) {
    return null;
  }
  if (/-480w\.webp$|-960w\.webp$/i.test(src)) return null;
  const base = src.replace(/\.webp$/i, "");
  return {
    smWebp: `${base}-480w.webp`,
    mdWebp: `${base}-960w.webp`,
    avif: `${base}.avif`,
  };
}

/**
 * Hiển thị ảnh từ CDN kèm hiệu ứng Skeleton Shimmer mượt khi đang tải.
 * Nếu chưa có ảnh hoặc tải lỗi, hiển thị khối Cyberpunk placeholder.
 */
export function SmartMedia({
  src,
  alt,
  placeholderColor = "#112847",
  placeholderLabel = "Khu vực ảnh • Cập nhật trong Admin",
  className = "",
  compact = false,
  fit = "cover",
  priority = false,
}: SmartMediaProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(() =>
    src && loadedImageUrlCache.has(src) ? src : null
  );
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [bypassVariantsSrc, setBypassVariantsSrc] = useState<string | null>(null);

  const isLoaded = Boolean(
    src && (loadedSrc === src || loadedImageUrlCache.has(src))
  );
  const isFailed = Boolean(src && failedSrc === src);
  const r2Variants =
    src && bypassVariantsSrc !== src ? resolveR2ResponsiveVariants(src) : null;

  useEffect(() => {
    if (!src) return;
    if (loadedImageUrlCache.has(src)) {
      setLoadedSrc(src);
      return;
    }
    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth > 0) {
        loadedImageUrlCache.add(src);
        setLoadedSrc(src);
      } else {
        setFailedSrc(src);
      }
    }
  }, [src]);

  if (src && !isFailed) {
    return (
      <div className={`relative overflow-hidden bg-[var(--surface-2)] ${className}`}>
        {/* Skeleton Shimmer shown immediately until image finishes decoding */}
        {!isLoaded && (
          <div
            aria-hidden="true"
            className="cyber-skeleton absolute inset-0 z-10 flex items-center justify-center"
          >
            <ImageIcon
              className={`text-cyan-400/35 ${compact ? "h-4 w-4" : "h-7 w-7"}`}
            />
          </div>
        )}

        {r2Variants ? (
          <picture className="block h-full w-full">
            {!compact && <source type="image/avif" srcSet={r2Variants.avif} />}
            <source
              type="image/webp"
              srcSet={`${r2Variants.smWebp} 480w, ${r2Variants.mdWebp} 960w, ${src} 1600w`}
              sizes={
                compact
                  ? "120px"
                  : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              }
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={src}
              alt={alt}
              draggable={false}
              loading={priority ? "eager" : "lazy"}
              decoding={priority ? "sync" : "async"}
              fetchPriority={priority ? "high" : "auto"}
              onLoad={() => {
                loadedImageUrlCache.add(src);
                setLoadedSrc(src);
              }}
              onError={() => {
                failedVariantUrlCache.add(src);
                setBypassVariantsSrc(src);
              }}
              className={`h-full w-full transition-all duration-200 select-none ${
                isLoaded ? "opacity-100 scale-100" : "opacity-0 scale-[1.01]"
              } ${
                fit === "contain"
                  ? "object-contain p-1 sm:p-2"
                  : "object-cover group-hover:scale-105"
              }`}
            />
          </picture>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            ref={imgRef}
            src={buildCfOptimizedSrc(src, compact ? 320 : 960)}
            alt={alt}
            draggable={false}
            loading={priority ? "eager" : "lazy"}
            decoding={priority ? "sync" : "async"}
            fetchPriority={priority ? "high" : "auto"}
            onLoad={() => {
              loadedImageUrlCache.add(src);
              setLoadedSrc(src);
            }}
            onError={() => setFailedSrc(src)}
            className={`h-full w-full transition-all duration-200 select-none ${
              isLoaded ? "opacity-100 scale-100" : "opacity-0 scale-[1.01]"
            } ${
              fit === "contain"
                ? "object-contain p-1 sm:p-2"
                : "object-cover group-hover:scale-105"
            }`}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center select-none ${className}`}
      style={{
        backgroundColor: placeholderColor,
        backgroundImage: `radial-gradient(circle at 25% 25%, rgba(37, 244, 238, 0.16), transparent 55%), linear-gradient(135deg, ${placeholderColor} 0%, rgba(6, 16, 31, 0.85) 100%)`,
      }}
      role="img"
      aria-label={alt}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(rgba(37,244,238,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(37,244,238,0.18) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <div className="relative z-10 flex flex-col items-center gap-1.5 px-3 text-center">
        <div
          className={`on-dark-bg flex items-center justify-center rounded-lg border border-cyan-400/30 bg-black/25 text-cyan-300/80 ${
            compact ? "h-8 w-8" : "h-11 w-11"
          }`}
        >
          <ImageIcon className={compact ? "h-4 w-4" : "h-5 w-5"} />
        </div>
        {!compact && (
          <span className="font-hud text-[11px] font-medium tracking-wide text-slate-200/75 line-clamp-2 max-w-[220px]">
            {placeholderLabel}
          </span>
        )}
      </div>
    </div>
  );
}
