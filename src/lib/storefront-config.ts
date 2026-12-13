import { parseJsonSafe } from "./format";

export interface QuickPickItem {
  id: string;
  label: string;
  href: string;
  enabled: boolean;
}

export interface PopularCategoriesConfig {
  showSection: boolean;
  slugs: string[];
}

export interface CatalogPriceBucket {
  id: string;
  label: string;
  min: string;
  max: string;
  enabled: boolean;
}

export type CatalogConditionType =
  | "price"
  | "ram"
  | "gpu"
  | "brand"
  | "useCase"
  | "weight"
  | "screenSize"
  | "panel"
  | "q"
  | "inStock";

export interface CatalogCustomFilter {
  id: string;
  label: string;
  conditionType: CatalogConditionType;
  value: string;
  minPrice?: string;
  maxPrice?: string;
  enabled: boolean;
}

export interface CatalogFilterSectionsConfig {
  showUseCases: boolean;
  showCategories: boolean;
  hideEmptyCategories: boolean;
  showPriceBuckets: boolean;
  showQuickSpecs: boolean;
  showBrandRow: boolean;
  showAdvancedRow: boolean;
}

export const DEFAULT_CATALOG_FILTER_SECTIONS: CatalogFilterSectionsConfig = {
  showUseCases: false,
  showCategories: true,
  hideEmptyCategories: true,
  showPriceBuckets: true,
  showQuickSpecs: true,
  showBrandRow: true,
  showAdvancedRow: false,
};

export interface CatalogFiltersConfig {
  priceBuckets: CatalogPriceBucket[];
  customFilters: CatalogCustomFilter[];
  sections: CatalogFilterSectionsConfig;
}

export const DEFAULT_HOME_QUICK_PICKS: QuickPickItem[] = [
  { id: "qp-1", label: "Code / Văn phòng", href: "/laptop?useCase=office", enabled: true },
  { id: "qp-2", label: "Đồ họa 2D-3D", href: "/laptop?useCase=design", enabled: true },
  { id: "qp-3", label: "Gaming / RTX", href: "/laptop?useCase=gaming", enabled: true },
  { id: "qp-4", label: "Mỏng nhẹ < 1.4kg", href: "/laptop?useCase=portable", enabled: true },
  { id: "qp-5", label: "Dưới 10 triệu", href: "/laptop?maxPrice=10000000", enabled: true },
  { id: "qp-6", label: "10 – 15 triệu", href: "/laptop?minPrice=10000000&maxPrice=15000000", enabled: true },
  { id: "qp-7", label: "RAM 16GB+", href: "/laptop?ram=16GB", enabled: true },
  { id: "qp-8", label: "Chỉ xem còn hàng", href: "/laptop?inStock=1", enabled: true },
];

export const DEFAULT_PRICE_BUCKETS: CatalogPriceBucket[] = [
  { id: "under10", label: "Dưới 10 triệu", min: "", max: "10000000", enabled: true },
  { id: "10to15", label: "10 – 15 triệu", min: "10000000", max: "15000000", enabled: true },
  { id: "15to20", label: "15 – 20 triệu", min: "15000000", max: "20000000", enabled: true },
  { id: "over20", label: "Trên 20 triệu", min: "20000000", max: "", enabled: true },
];

export function parseHomeQuickPicks(raw?: string | null): QuickPickItem[] {
  if (!raw || !raw.trim()) return DEFAULT_HOME_QUICK_PICKS;
  const parsed = parseJsonSafe<QuickPickItem[]>(raw, []);
  if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_HOME_QUICK_PICKS;
  return parsed.filter((item) => item && typeof item.label === "string" && typeof item.href === "string");
}

export function parsePopularCategoriesConfig(raw?: string | null): PopularCategoriesConfig {
  if (!raw || !raw.trim()) {
    return { showSection: true, slugs: [] };
  }
  const parsed = parseJsonSafe<Partial<PopularCategoriesConfig>>(raw, {});
  return {
    showSection: parsed.showSection !== false,
    slugs: Array.isArray(parsed.slugs) ? parsed.slugs.filter((s) => typeof s === "string") : [],
  };
}

export function parseCatalogFiltersConfig(raw?: string | null): CatalogFiltersConfig {
  if (!raw || !raw.trim()) {
    return {
      priceBuckets: DEFAULT_PRICE_BUCKETS,
      customFilters: [],
      sections: { ...DEFAULT_CATALOG_FILTER_SECTIONS },
    };
  }
  const parsed = parseJsonSafe<Partial<CatalogFiltersConfig>>(raw, {});
  const priceBuckets =
    Array.isArray(parsed.priceBuckets) && parsed.priceBuckets.length > 0
      ? parsed.priceBuckets
      : DEFAULT_PRICE_BUCKETS;
  const customFilters = Array.isArray(parsed.customFilters) ? parsed.customFilters : [];
  const sections: CatalogFilterSectionsConfig = {
    ...DEFAULT_CATALOG_FILTER_SECTIONS,
    ...(parsed.sections || {}),
  };
  return { priceBuckets, customFilters, sections };
}

export function buildCatalogCustomFilterHref(
  filter: CatalogCustomFilter,
  buildUrl: (overrides: Record<string, string>) => string
): string {
  switch (filter.conditionType) {
    case "price":
      return buildUrl({ minPrice: filter.minPrice || "", maxPrice: filter.maxPrice || "" });
    case "inStock":
      return buildUrl({ inStock: filter.value === "0" ? "" : "1" });
    case "brand":
      return buildUrl({ brand: filter.value });
    case "ram":
      return buildUrl({ ram: filter.value });
    case "gpu":
      return buildUrl({ gpu: filter.value });
    case "useCase":
      return buildUrl({ useCase: filter.value });
    case "weight":
      return buildUrl({ weight: filter.value });
    case "screenSize":
      return buildUrl({ screenSize: filter.value });
    case "panel":
      return buildUrl({ panel: filter.value });
    case "q":
      return buildUrl({ q: filter.value });
    default:
      return "/laptop";
  }
}
