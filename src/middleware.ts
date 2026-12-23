import { NextRequest, NextResponse } from "next/server";

interface CachedRedirectRule {
  fromPath: string;
  toPath: string;
  statusCode: number;
}

let redirectCache: {
  map: Map<string, CachedRedirectRule>;
  expiresAt: number;
} = {
  map: new Map(),
  expiresAt: 0,
};

async function getRedirectMap(req: NextRequest) {
  const now = Date.now();
  if (redirectCache.expiresAt > now) {
    return redirectCache.map;
  }

  try {
    const res = await fetch(new URL("/api/redirects/map", req.url), {
      cache: "no-store",
      signal: AbortSignal.timeout(1200),
    });
    if (res.ok) {
      const data = (await res.json()) as { rules?: CachedRedirectRule[] };
      const nextMap = new Map<string, CachedRedirectRule>();
      for (const r of data.rules || []) {
        if (r.fromPath && r.toPath) {
          nextMap.set(r.fromPath.toLowerCase(), r);
        }
      }
      redirectCache = {
        map: nextMap,
        expiresAt: now + 15 * 1000,
      };
    }
  } catch {
    // fail open so normal requests are never blocked
    redirectCache.expiresAt = now + 5 * 1000;
  }

  return redirectCache.map;
}

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  const normalized =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1).toLowerCase()
      : pathname.toLowerCase();

  const map = await getRedirectMap(req);
  const rule = map.get(normalized);
  if (rule) {
    const destination = /^https?:\/\//i.test(rule.toPath)
      ? rule.toPath
      : new URL(rule.toPath, req.url).toString();
    return NextResponse.redirect(destination, rule.statusCode === 302 ? 302 : 301);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|uploads|defaults|admin|indexnow\\.txt|og-image\\.jpg|sitemap\\.xml|robots\\.txt).*)",
  ],
};
