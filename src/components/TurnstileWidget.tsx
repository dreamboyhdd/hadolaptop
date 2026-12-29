"use client";

import React, { useCallback, useEffect, useRef } from "react";
import Script from "next/script";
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

const BUILD_TIME_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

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
 * Widget xác minh chống bot Cloudflare Turnstile (render tường minh).
 * Đọc sitekey động từ runtime server env (hoặc build-time env); tự ẩn khi chưa cấu hình.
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

  const renderWidget = useCallback(() => {
    if (!siteKey || !containerRef.current || !window.turnstile) return;
    if (widgetIdRef.current !== null) return;

    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      action,
      theme: theme === "light" ? "light" : "dark",
      size: compact ? "compact" : "normal",
      callback: (token) => callbackRef.current(token),
      "expired-callback": () => callbackRef.current(""),
      "error-callback": () => callbackRef.current(""),
    });
  }, [action, compact, siteKey, theme]);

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
      callbackRef.current("");
    }
  }, [resetSignal, siteKey]);

  if (!siteKey) return null;

  return (
    <div className={className}>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={renderWidget}
      />
      <div ref={containerRef} />
    </div>
  );
}
