import Fuse from "fuse.js";

export interface FuzzySearchableLaptop {
  title: string;
  brand: string;
  modelCode?: string;
  cpu: string;
  ram: string;
  ssd: string;
  gpu?: string;
  screen?: string;
  shortSummary?: string;
  category?: { name: string; slug: string };
}

/**
 * Strip Vietnamese diacritics & normalize whitespace so accent-free queries
 * ("do hoa", "van phong", "macbok") match reliably.
 */
export function normalizeViSearch(input: string): string {
  return (input || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s.+-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const QUERY_SYNONYMS: Array<[RegExp, string]> = [
  [/\bcard\s*roi\b/g, "rtx gtx rx"],
  [/\bmacbok\b/g, "macbook"],
  [/\bthinkp[ae]d\b/g, "thinkpad"],
  [/\blegon\b/g, "legion"],
  [/\baccer\b/g, "acer"],
  [/\basuss\b/g, "asus"],
  [/\bvitro\b/g, "nitro"],
];

function expandQuery(raw: string): string {
  let q = normalizeViSearch(raw);
  for (const [pattern, replacement] of QUERY_SYNONYMS) {
    q = q.replace(pattern, replacement);
  }
  return q;
}

/**
 * Typo-tolerant Vietnamese fuzzy search using Fuse.js.
 * Prioritizes exact normalized token matches first, then blends Fuse.js fuzzy matches.
 */
export function fuzzySearchLaptops<T extends FuzzySearchableLaptop>(
  items: T[],
  rawQuery: string
): T[] {
  const normalizedQuery = expandQuery(rawQuery);
  if (!normalizedQuery) return items;

  const tokens = normalizedQuery.split(" ").filter(Boolean).slice(0, 6);

  const indexed = items.map((item) => {
    const nTitle = normalizeViSearch(item.title);
    const nBrand = normalizeViSearch(item.brand);
    const nModel = normalizeViSearch(item.modelCode || "");
    const nCpu = normalizeViSearch(item.cpu);
    const nRam = normalizeViSearch(item.ram);
    const nSsd = normalizeViSearch(item.ssd);
    const nGpu = normalizeViSearch(item.gpu || "");
    const nScreen = normalizeViSearch(item.screen || "");
    const nSummary = normalizeViSearch(item.shortSummary || "");
    const nCategory = normalizeViSearch(item.category?.name || "");
    const combined = `${nTitle} ${nBrand} ${nModel} ${nCpu} ${nRam} ${nSsd} ${nGpu} ${nScreen} ${nSummary} ${nCategory}`;
    return {
      item,
      nTitle,
      nBrand,
      nModel,
      nCpu,
      nRam,
      nSsd,
      nGpu,
      nSummary,
      nCategory,
      combined,
    };
  });

  // 1. Exact accent-insensitive multi-token matches (highest relevance)
  const exactMatches: T[] = [];
  const exactSet = new Set<T>();
  for (const row of indexed) {
    if (tokens.every((t) => row.combined.includes(t))) {
      exactMatches.push(row.item);
      exactSet.add(row.item);
    }
  }

  // 2. Fuse.js typo-tolerant fuzzy matches for remaining items
  const remaining = indexed.filter((r) => !exactSet.has(r.item));
  if (remaining.length === 0) return exactMatches;

  const fuse = new Fuse(remaining, {
    includeScore: true,
    threshold: 0.35,
    ignoreLocation: true,
    minMatchCharLength: 2,
    keys: [
      { name: "nTitle", weight: 0.38 },
      { name: "nBrand", weight: 0.2 },
      { name: "nModel", weight: 0.14 },
      { name: "nGpu", weight: 0.12 },
      { name: "nCpu", weight: 0.08 },
      { name: "nCategory", weight: 0.04 },
      { name: "nSummary", weight: 0.04 },
    ],
  });

  const fuzzyResults = fuse
    .search(normalizedQuery)
    .filter((r) => (r.score ?? 1) <= 0.42)
    .map((r) => r.item.item);

  return [...exactMatches, ...fuzzyResults];
}
