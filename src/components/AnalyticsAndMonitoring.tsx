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
      if (subscribed) {
        const reg =
          (await navigator.serviceWorker.getRegistration("/")) ||
          (await navigator.serviceWorker.ready);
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
        return;
      }

      if (typeof Notification === "undefined") {
        toast.error("Trình duyệt này không hỗ trợ thông báo đẩy (hãy mở bằng Chrome/Edge).");
        return;
      }

      if (Notification.permission === "denied") {
        toast.warning(
          "Trình duyệt đang chặn thông báo cho hadolaptop.shop. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ → Thông báo → Cho phép rồi bấm lại."
        );
        return;
      }

      // Request permission IMMEDIATELY inside click gesture (before awaiting SW ready)
      const perm =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();

      if (perm !== "granted") {
        toast.warning(
          "Chưa cấp quyền thông báo. Nếu bạn đang dùng chế độ Ẩn danh hoặc trình duyệt tích hợp, hãy mở bằng Chrome/Edge thường nhé."
        );
        return;
      }

      const reg =
        (await navigator.serviceWorker.getRegistration("/")) ||
        (await navigator.serviceWorker.register("/sw.js"));

      if (!reg.active) {
        await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Service Worker khởi động quá lâu, hãy F5 và thử lại.")), 6000)
          ),
        ]);
      }

      const activeReg = await navigator.serviceWorker.ready;
      const existingSub = await activeReg.pushManager.getSubscription();
      const sub =
        existingSub ||
        (await activeReg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
        }));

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
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (/push service not available|AbortError/i.test(msg)) {
        toast.warning(
          "Trình duyệt này chưa bật dịch vụ thông báo đẩy (thường gặp trên trình duyệt nhúng/Brave/Zalo). Hãy mở hadolaptop.shop bằng Chrome, Edge hoặc Safari ngoài máy nhé."
        );
      } else {
        toast.error(msg || "Không thể bật thông báo đẩy.");
      }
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
