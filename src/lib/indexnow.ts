import crypto from "crypto";
import { getSiteUrl, toAbsoluteUrl } from "./seo";

export function getIndexNowKey(): string {
  const envKey = process.env.INDEXNOW_KEY?.trim();
  if (envKey && /^[a-zA-Z0-9-]{8,128}$/.test(envKey)) {
    return envKey;
  }
  const seed = process.env.AUTH_SECRET || "laptop-tan-binh-indexnow-key-v1";
  return crypto.createHash("sha256").update(seed).digest("hex").slice(0, 32);
}

export interface IndexNowPingResult {
  ok: boolean;
  status?: number;
  skipped?: string;
  count: number;
  error?: string;
}

export async function pingIndexNow(
  pathsOrUrls: string[],
  overrideSiteUrl?: string | null
): Promise<IndexNowPingResult> {
  const siteUrl = getSiteUrl(overrideSiteUrl);
  let host = "";
  try {
    host = new URL(siteUrl).hostname;
  } catch {
    return { ok: false, count: 0, error: "URL website không hợp lệ." };
  }

  if (!host || host === "localhost" || host === "127.0.0.1") {
    return {
      ok: true,
      skipped: "localhost",
      count: pathsOrUrls.length,
    };
  }

  const urlList = Array.from(
    new Set(
      pathsOrUrls
        .map((p) => toAbsoluteUrl(p, siteUrl))
        .filter((u): u is string => Boolean(u))
    )
  ).slice(0, 1000);

  if (urlList.length === 0) {
    return { ok: true, count: 0 };
  }

  const key = getIndexNowKey();
  const keyLocation = `${siteUrl}/indexnow.txt`;

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key,
        keyLocation,
        urlList,
      }),
      signal: AbortSignal.timeout(5000),
    });
    return {
      ok: res.ok || res.status === 202,
      status: res.status,
      count: urlList.length,
      error: res.ok || res.status === 202 ? undefined : `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      count: urlList.length,
      error: err instanceof Error ? err.message : "Ping IndexNow thất bại",
    };
  }
}
