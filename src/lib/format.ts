export function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)}đ`;
}

export function slugifyVi(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function formatDateTimeVi(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function buildGoogleMapEmbedUrl(googleMapUrl: string, address: string): string {
  if (
    googleMapUrl.includes("NAfvD5RhbU7hehMy9") ||
    googleMapUrl.includes("0x22428039d5996926")
  ) {
    return "https://maps.google.com/maps?cid=2468676531637545254&hl=vi&z=16&output=embed";
  }
  const cidMatch = googleMapUrl.match(/!1s0x[0-9a-f]+:0x([0-9a-f]+)/i);
  if (cidMatch?.[1]) {
    try {
      const cid = BigInt(`0x${cidMatch[1]}`).toString();
      return `https://maps.google.com/maps?cid=${cid}&hl=vi&z=16&output=embed`;
    } catch {
      // fallback below
    }
  }
  const coordMatch = googleMapUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (coordMatch) {
    return `https://maps.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}&hl=vi&z=16&output=embed`;
  }
  return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&hl=vi&z=16&output=embed`;
}

/**
 * Remove unpaired UTF-16 surrogates so strings serialize cleanly to JSON / Prisma.
 */
export function stripLoneSurrogates(input: string): string {
  return input.replace(
    /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
    ""
  );
}

/**
 * Truncate text by Unicode code points so surrogate pairs (emoji) are never split.
 */
export function truncateSafe(text: string, maxLen: number): string {
  const clean = stripLoneSurrogates(text).replace(/\s+/g, " ").trim();
  const cps = Array.from(clean);
  if (cps.length <= maxLen) return clean;
  const sliced = cps.slice(0, Math.max(0, maxLen - 1)).join("");
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > sliced.length * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

/**
 * Recursively strip lone UTF-16 surrogates from all string fields in a payload.
 */
export function sanitizeStringsDeep<T>(value: T): T {
  if (typeof value === "string") {
    return stripLoneSurrogates(value) as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeStringsDeep(item)) as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = sanitizeStringsDeep(v);
    }
    return out as T;
  }
  return value;
}
