"use client";

import React, { useEffect, useState } from "react";
import Script from "next/script";
import { Bell, BellRing, Check } from "lucide-react";
import { toast } from "sonner";
import { captureSentryException } from "@/lib/sentry";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Mounts once at root layout:
 * 1. Registers PWA Service Worker (/sw.js)
 * 2. Loads Microsoft Clarity asynchronously when NEXT_PUBLIC_CLARITY_ID is set
 * 3. Captures unhandled browser errors / promise rejections to Sentry when NEXT_PUBLIC_SENTRY_DSN is set
 */
export function AnalyticsAndMonitoring() {
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID?.trim() || "";

  useEffect(() => {
    // Register PWA Service Worker
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      (window.location.protocol === "https:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1")
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    // Global client Sentry error capture
    const onError = (event: ErrorEvent) => {
      if (event.error) {
        captureSentryException(event.error, {
          tags: { source: "window.onerror" },
        });
      }
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      captureSentryException(event.reason, {
        tags: { source: "unhandledrejection" },
      });
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  if (!clarityId) return null;

  return (
    <Script
      id="microsoft-clarity"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarityId.replace(/[^a-zA-Z0-9_-]/g, "")}");`,
      }}
    />
  );
}

/**
 * Compact Web Push opt-in pill button (renders only when VAPID public key is configured).
 */
export function WebPushSubscribeButton({ className = "" }: { className?: string }) {
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || "";
  const [supported, setSupported] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!vapidPublicKey || typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    setSupported(true);

    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setSubscribed(Boolean(sub)))
      .catch(() => undefined);
  }, [vapidPublicKey]);

  if (!vapidPublicKey || !supported) return null;

  const handleToggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      if (subscribed) {
        const existing = await reg.pushManager.getSubscription();
        if (existing) {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: existing.endpoint }),
          }).catch(() => undefined);
          await existing.unsubscribe();
        }
        setSubscribed(false);
        toast.info("Đã tắt thông báo đẩy trên thiết bị này.");
      } else {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          toast.warning("Bạn cần cho phép thông báo trên trình duyệt để nhận ưu đãi.");
          return;
        }
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
        });
        const json = sub.toJSON();
        const res = await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            endpoint: json.endpoint,
            keys: json.keys,
          }),
        });
        if (!res.ok) throw new Error("Không thể lưu đăng ký thông báo.");
        setSubscribed(true);
        toast.success("Đã bật thông báo Flash Sale & hàng mới về!");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể bật thông báo đẩy.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleToggle}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-hud text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60 ${
        subscribed
          ? "badge-stock"
          : "border-[var(--cyan-border)] bg-[var(--cyan-soft)] text-[var(--cyan)] hover:brightness-110"
      } ${className}`}
    >
      {subscribed ? (
        <>
          <Check className="h-3 w-3" />
          Đã bật thông báo
        </>
      ) : busy ? (
        <>
          <BellRing className="h-3 w-3 animate-pulse" />
          Đang kích hoạt...
        </>
      ) : (
        <>
          <Bell className="h-3 w-3" />
          Nhận thông báo Flash Sale
        </>
      )}
    </button>
  );
}
