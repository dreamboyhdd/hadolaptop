import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export interface GeoIpResolution {
  location: string;
  country: string;
  city: string;
  isp: string;
}

export interface PublicVisitStats {
  totalViews: number;
  todayViews: number;
  uniqueVisitors: number;
  onlineNow: number;
}

const geoCache = new Map<string, { value: GeoIpResolution; expiresAt: number }>();
let ignoredIpsCache: { value: string; expiresAt: number } | null = null;

export function invalidateIgnoredIpCache() {
  ignoredIpsCache = null;
}

export function parseIgnoredIpList(raw?: string | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[\n,;]+/)) {
    const clean = normalizeClientIp(part);
    if (!clean || clean === "unknown") continue;
    if (!seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

export function isIpIgnored(ip: string, rawList?: string | null): boolean {
  const normalized = normalizeClientIp(ip);
  if (!normalized || normalized === "unknown") return false;
  const entries = parseIgnoredIpList(rawList);
  for (const entry of entries) {
    if (entry === normalized) return true;
    if (entry.endsWith("*")) {
      const prefix = entry.slice(0, -1);
      if (prefix && normalized.startsWith(prefix)) return true;
    }
  }
  return false;
}

export async function shouldIgnoreIpTracking(ip: string): Promise<boolean> {
  const normalized = normalizeClientIp(ip);
  if (!normalized || normalized === "unknown") return false;
  try {
    if (!ignoredIpsCache || ignoredIpsCache.expiresAt <= Date.now()) {
      const setting = await prisma.siteSetting.findUnique({
        where: { id: "default" },
        select: { ignoredVisitIps: true },
      });
      ignoredIpsCache = {
        value: setting?.ignoredVisitIps || "",
        expiresAt: Date.now() + 30 * 1000,
      };
    }
    return isIpIgnored(normalized, ignoredIpsCache.value);
  } catch {
    return false;
  }
}

export function normalizeClientIp(rawIp: string | null | undefined): string {
  if (!rawIp) return "unknown";
  let ip = rawIp.split(",")[0]?.trim() || "";
  if (ip.startsWith("::ffff:")) {
    ip = ip.slice(7);
  }
  return ip || "unknown";
}

export function extractClientIpFromHeaders(headersList: {
  get(name: string): string | null;
}): string {
  const candidates = [
    headersList.get("cf-connecting-ip"),
    headersList.get("x-forwarded-for"),
    headersList.get("x-real-ip"),
  ];
  for (const cand of candidates) {
    const clean = normalizeClientIp(cand);
    if (clean && clean !== "unknown") return clean;
  }
  return "127.0.0.1";
}

export function extractClientIp(req: NextRequest): string {
  return extractClientIpFromHeaders(req.headers);
}

export function isPrivateOrLocalIp(ip: string): boolean {
  if (!ip || ip === "unknown" || ip === "::1" || ip === "127.0.0.1") return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.")) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80")) return true;
  return false;
}

export function isLikelyBotUserAgent(ua: string): boolean {
  if (!ua) return false;
  return /bot|crawler|spider|slurp|headless|lighthouse|pingdom|uptime|curl|wget|python-requests/i.test(
    ua
  );
}

export function parseDeviceLabel(ua: string): string {
  if (!ua) return "Không rõ thiết bị";
  let os = "Thiết bị khác";
  if (/iphone/i.test(ua)) os = "iPhone";
  else if (/ipad/i.test(ua)) os = "iPad";
  else if (/android/i.test(ua)) os = "Android";
  else if (/windows/i.test(ua)) os = "Windows";
  else if (/macintosh|mac os/i.test(ua)) os = "macOS";
  else if (/linux/i.test(ua)) os = "Linux";

  let browser = "Trình duyệt";
  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/opr\/|opera/i.test(ua)) browser = "Opera";
  else if (/zalo/i.test(ua)) browser = "Zalo Browser";
  else if (/fbav|fban/i.test(ua)) browser = "Facebook App";
  else if (/chrome|crios/i.test(ua)) browser = "Chrome";
  else if (/safari/i.test(ua)) browser = "Safari";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";

  return `${os} • ${browser}`;
}

export async function resolveGeoFromIp(
  ip: string,
  req?: NextRequest
): Promise<GeoIpResolution> {
  if (isPrivateOrLocalIp(ip)) {
    return {
      location: "Localhost / Mạng nội bộ",
      country: "Việt Nam (Nội bộ)",
      city: "Localhost",
      isp: "Mạng cục bộ",
    };
  }

  // 1. Tận dụng header Cloudflare nếu deploy sau Cloudflare
  const cfCountry = req?.headers.get("cf-ipcountry")?.trim();
  const cfCity = req?.headers.get("cf-ipcity")?.trim();
  if (cfCountry && cfCountry !== "XX") {
    const cityLabel = cfCity ? decodeURIComponent(cfCity) : "";
    const location = [cityLabel, cfCountry].filter(Boolean).join(", ");
    return {
      location: location || cfCountry,
      country: cfCountry,
      city: cityLabel,
      isp: "",
    };
  }

  const cached = geoCache.get(ip);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  try {
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,regionName,city,isp&lang=vi`,
      { signal: AbortSignal.timeout(1500) }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        status?: string;
        country?: string;
        regionName?: string;
        city?: string;
        isp?: string;
      };
      if (data.status === "success") {
        const city = data.city || data.regionName || "";
        const country = data.country || "";
        const location = [city, country].filter(Boolean).join(", ") || "Không rõ vị trí";
        const resolved: GeoIpResolution = {
          location,
          country,
          city,
          isp: data.isp || "",
        };
        geoCache.set(ip, {
          value: resolved,
          expiresAt: Date.now() + 24 * 60 * 60 * 1000,
        });
        return resolved;
      }
    }
  } catch {
    // fallback silently
  }

  return {
    location: "Không xác định",
    country: "",
    city: "",
    isp: "",
  };
}

function getVnStartOfToday(): Date {
  const vnOffsetMs = 7 * 60 * 60 * 1000;
  const nowVn = new Date(Date.now() + vnOffsetMs);
  const startVnUtcMs =
    Date.UTC(nowVn.getUTCFullYear(), nowVn.getUTCMonth(), nowVn.getUTCDate(), 0, 0, 0, 0) -
    vnOffsetMs;
  return new Date(startVnUtcMs);
}

export async function getPublicVisitStats(): Promise<PublicVisitStats> {
  const todayStart = getVnStartOfToday();
  const onlineThreshold = new Date(Date.now() - 5 * 60 * 1000);

  const [totalViews, todayViews, uniqueGroups, onlineGroups] = await Promise.all([
    prisma.siteVisitLog.count(),
    prisma.siteVisitLog.count({
      where: { createdAt: { gte: todayStart } },
    }),
    prisma.siteVisitLog.groupBy({
      by: ["visitorId"],
    }),
    prisma.siteVisitLog.groupBy({
      by: ["visitorId"],
      where: { createdAt: { gte: onlineThreshold } },
    }),
  ]);

  return {
    totalViews,
    todayViews,
    uniqueVisitors: uniqueGroups.length,
    onlineNow: onlineGroups.length,
  };
}
