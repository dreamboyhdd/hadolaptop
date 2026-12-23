import { headers } from "next/headers";
import { getSiteUrl } from "./seo";

function isLocalHost(hostOrUrl: string): boolean {
  return /^(https?:\/\/)?(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(
    hostOrUrl.trim()
  );
}

/**
 * Resolves the canonical public origin for metadata, Open Graph, Sitemap & Feeds.
 * Priority:
 * 1. Explicit non-local `SiteSetting.siteUrl`
 * 2. Incoming request `x-forwarded-host` / `host` (e.g. `https://hadolaptop.shop` behind Nginx)
 * 3. `NEXT_PUBLIC_SITE_URL` / Vercel env vars / `http://localhost:3000`
 */
export async function resolvePublicSiteUrl(
  overrideSiteUrl?: string | null
): Promise<string> {
  const custom = overrideSiteUrl?.trim();
  if (custom && !isLocalHost(custom)) {
    return getSiteUrl(custom);
  }

  try {
    const hdrs = await headers();
    const rawHost = (
      hdrs.get("x-forwarded-host") ||
      hdrs.get("host") ||
      ""
    )
      .split(",")[0]
      .trim();

    if (rawHost && !isLocalHost(rawHost)) {
      const rawProto = (hdrs.get("x-forwarded-proto") || "")
        .split(",")[0]
        .trim()
        .toLowerCase();
      const proto = rawProto === "http" || rawProto === "https" ? rawProto : "https";
      return `${proto}://${rawHost}`.replace(/\/+$/, "");
    }

    const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    if (envUrl && !isLocalHost(envUrl)) {
      return getSiteUrl(envUrl);
    }

    if (rawHost) {
      const rawProto = (hdrs.get("x-forwarded-proto") || "")
        .split(",")[0]
        .trim()
        .toLowerCase();
      const proto = rawProto === "https" ? "https" : "http";
      return `${proto}://${rawHost}`.replace(/\/+$/, "");
    }
  } catch {
    // headers() unavailable during static generation
  }

  return getSiteUrl(overrideSiteUrl);
}
