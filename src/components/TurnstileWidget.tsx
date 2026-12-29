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

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

export function isTurnstileClientEnabled(): boolean {
  return Boolean(SITE_KEY);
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
 * Tự ẩn hoàn toàn khi chưa cấu hình NEXT_PUBLIC_TURNSTILE_SITE_KEY.
 */
export function TurnstileWidget({
  action,
  onTokenChange,
  resetSignal = 0,
  compact = false,
  className = "",
}: TurnstileWidgetProps) {
  const { theme } = useStore();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<TurnstileWidgetId | null>(null);
  const callbackRef = useRef(onTokenChange);
  callbackRef.current = onTokenChange;

  const renderWidget = useCallback(() => {
    if (!SITE_KEY || !containerRef.current || !window.turnstile) return;
    if (widgetIdRef.current !== null) return;

    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: SITE_KEY,
      action,
      theme: theme === "light" ? "light" : "dark",
      size: compact ? "compact" : "normal",
      callback: (token) => callbackRef.current(token),
      "expired-callback": () => callbackRef.current(""),
      "error-callback": () => callbackRef.current(""),
    });
  }, [action, compact, theme]);

  useEffect(() => {
    if (!SITE_KEY) return;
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
  }, [renderWidget]);

  useEffect(() => {
    if (!SITE_KEY || resetSignal === 0) return;
    if (widgetIdRef.current !== null && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // ignore reset error
      }
      callbackRef.current("");
    }
  }, [resetSignal]);

  if (!SITE_KEY) return null;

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
