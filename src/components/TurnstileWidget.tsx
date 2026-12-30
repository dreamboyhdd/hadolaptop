"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { useStore } from "./StoreProvider";

type TurnstileWidgetId = string;

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      theme?: "light" | "dark" | "auto";
      size?: "normal" | "compact" | "flexible";
      language?: string;
      appearance?: "always" | "execute" | "interaction-only";
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    }
  ) => TurnstileWidgetId;
  reset: (widgetId: TurnstileWidgetId) => void;
  remove?: (widgetId: TurnstileWidgetId) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const BUILD_TIME_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

export function useTurnstileEnabled(): boolean {
  const { brand } = useStore();
  return Boolean(brand.turnstileSiteKey?.trim() || BUILD_TIME_SITE_KEY);
}

export function isTurnstileClientEnabled(): boolean {
  return Boolean(BUILD_TIME_SITE_KEY);
}

interface TurnstileWidgetProps {
  action: "order" | "appointment" | "trade_in" | "review" | "stock_alert";
  onTokenChange: (token: string) => void;
  resetSignal?: number;
  compact?: boolean;
  className?: string;
}

/**
 * Widget xác minh chống bot Cloudflare Turnstile đồng bộ UI Liquid Glass HUD:
 * - Dùng size="flexible" (thanh ngang mảnh 65px full-width thay vì ô vuông 150x140px lệch khung)
 * - Tự đồng bộ tiếng Việt (language: "vi") và tự render lại khi chuyển Dark/Light Mode
 * - Hiển thị trạng thái xác minh trực quan đồng bộ bảng màu website
 */
export function TurnstileWidget({
  action,
  onTokenChange,
  resetSignal = 0,
  compact = false,
  className = "",
}: TurnstileWidgetProps) {
  const { theme, brand } = useStore();
  const siteKey = brand.turnstileSiteKey?.trim() || BUILD_TIME_SITE_KEY;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<TurnstileWidgetId | null>(null);
  const callbackRef = useRef(onTokenChange);
  callbackRef.current = onTokenChange;

  const [status, setStatus] = useState<"loading" | "verified" | "expired">(
    "loading"
  );

  const renderWidget = useCallback(() => {
    if (!siteKey || !containerRef.current || !window.turnstile) return;
    if (widgetIdRef.current !== null) return;

    setStatus("loading");
    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      action,
      theme: theme === "light" ? "light" : "dark",
      size: "flexible",
      language: "vi",
      callback: (token) => {
        setStatus("verified");
        callbackRef.current(token);
      },
      "expired-callback": () => {
        setStatus("expired");
        callbackRef.current("");
      },
      "error-callback": () => {
        setStatus("expired");
        callbackRef.current("");
      },
    });
  }, [action, siteKey, theme]);

  // Re-render cleanly when theme or siteKey changes
  useEffect(() => {
    if (!siteKey) return;
    if (window.turnstile) {
      renderWidget();
    }
    return () => {
      if (widgetIdRef.current !== null && window.turnstile?.remove) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore cleanup errors
        }
        widgetIdRef.current = null;
      }
    };
  }, [renderWidget, siteKey]);

  useEffect(() => {
    if (!siteKey || resetSignal === 0) return;
    if (widgetIdRef.current !== null && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // ignore reset error
      }
      setStatus("loading");
      callbackRef.current("");
    }
  }, [resetSignal, siteKey]);

  if (!siteKey) return null;

  const isVerified = status === "verified";
  const isLight = theme === "light";

  return (
    <div
      className={`w-full rounded-xl border transition-all duration-200 ${
        isVerified
          ? "border-emerald-400/45 bg-emerald-500/8 shadow-[0_0_16px_rgba(16,185,129,0.12)]"
          : "border-[var(--cyan-border)]/55 bg-[var(--surface-2)]/75"
      } ${compact ? "p-2 space-y-1.5" : "p-2.5 space-y-2"} ${className}`}
    >
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={renderWidget}
      />

      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="inline-flex items-center gap-1.5 font-hud text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
          <ShieldCheck
            className={`h-3.5 w-3.5 shrink-0 ${
              isVerified ? "text-[var(--teal)]" : "text-[var(--cyan)]"
            }`}
          />
          <span>Bảo mật chống spam</span>
        </span>

        {isVerified ? (
          <span className="badge-stock inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-hud text-[10px] font-bold">
            <CheckCircle2 className="h-3 w-3 shrink-0" />
            Đã xác minh
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-hud text-[10px] font-semibold text-[var(--muted)]">
            <Loader2 className="h-2.5 w-2.5 animate-spin text-[var(--cyan)]" />
            {status === "expired" ? "Cần xác minh lại" : "Đang kiểm tra"}
          </span>
        )}
      </div>

      {/* Rounded iframe shell matching Cloudflare dark (#222) / light (#fafafa) background with zero corner seam */}
      <div
        className={`w-full overflow-hidden rounded-lg border ${
          isLight
            ? "border-slate-300/80 bg-[#fafafa]"
            : "border-white/10 bg-[#222222]"
        }`}
      >
        <div
          ref={containerRef}
          className="w-full min-h-[65px] [&_iframe]:!block [&_iframe]:!w-full"
        />
      </div>
    </div>
  );
}
