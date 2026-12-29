/**
 * Lightweight zero-dependency Sentry Envelope reporter (works in both Browser & Node.js).
 * Sends standard Sentry v7 exception envelopes to Sentry.io or self-hosted GlitchTip
 * without adding ~80KB of @sentry/nextjs webpack overhead to the storefront bundle.
 */

interface ParsedDsn {
  envelopeUrl: string;
  publicKey: string;
}

function parseSentryDsn(dsn?: string | null): ParsedDsn | null {
  if (!dsn?.trim()) return null;
  try {
    const url = new URL(dsn.trim());
    const publicKey = url.username;
    const projectId = url.pathname.replace(/^\/+/, "").split("/")[0];
    if (!publicKey || !projectId) return null;
    const base = `${url.protocol}//${url.host}`;
    return {
      envelopeUrl: `${base}/api/${projectId}/envelope/?sentry_key=${encodeURIComponent(publicKey)}&sentry_version=7`,
      publicKey,
    };
  } catch {
    return null;
  }
}

function randomHex32(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return Array.from({ length: 32 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join("");
}

export function captureSentryException(
  err: unknown,
  context?: {
    tags?: Record<string, string>;
    extra?: Record<string, unknown>;
    url?: string;
    level?: "error" | "warning" | "fatal";
  }
): void {
  const isBrowser = typeof window !== "undefined";
  const dsn = isBrowser
    ? process.env.NEXT_PUBLIC_SENTRY_DSN
    : process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

  const parsed = parseSentryDsn(dsn);
  if (!parsed) return;

  const errorObj = err instanceof Error ? err : new Error(String(err || "Unknown error"));
  const eventId = randomHex32();
  const timestamp = Date.now() / 1000;

  const envelopeHeader = JSON.stringify({
    event_id: eventId,
    sent_at: new Date().toISOString(),
  });
  const itemHeader = JSON.stringify({ type: "event" });
  const eventBody = JSON.stringify({
    event_id: eventId,
    timestamp,
    platform: isBrowser ? "javascript" : "node",
    level: context?.level || "error",
    environment: process.env.NODE_ENV || "production",
    tags: {
      runtime: isBrowser ? "browser" : "server",
      ...(context?.tags || {}),
    },
    extra: {
      stack: errorObj.stack || "",
      ...(context?.extra || {}),
    },
    request: isBrowser
      ? {
          url: context?.url || window.location.href,
          headers: { "User-Agent": navigator.userAgent },
        }
      : context?.url
      ? { url: context.url }
      : undefined,
    exception: {
      values: [
        {
          type: errorObj.name || "Error",
          value: errorObj.message || "Unhandled exception",
        },
      ],
    },
  });

  const body = `${envelopeHeader}\n${itemHeader}\n${eventBody}`;

  try {
    if (isBrowser && typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon(
        parsed.envelopeUrl,
        new Blob([body], { type: "application/x-sentry-envelope" })
      );
      return;
    }
    void fetch(parsed.envelopeUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-sentry-envelope" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // never throw from error telemetry
  }
}
