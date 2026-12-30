export type AdminTabKey =
  | "overview"
  | "analytics"
  | "branding"
  | "laptops"
  | "categories"
  | "media"
  | "cdn"
  | "orders"
  | "customers"
  | "tradein"
  | "appointments"
  | "stockalerts"
  | "marketing"
  | "blog"
  | "reviews"
  | "chat"
  | "headermenu"
  | "pricing"
  | "testprocess"
  | "settings"
  | "staff"
  | "docs";

export const VALID_ADMIN_TABS: readonly AdminTabKey[] = [
  "overview",
  "analytics",
  "branding",
  "laptops",
  "categories",
  "media",
  "cdn",
  "orders",
  "customers",
  "tradein",
  "appointments",
  "stockalerts",
  "marketing",
  "blog",
  "reviews",
  "chat",
  "headermenu",
  "pricing",
  "testprocess",
  "settings",
  "staff",
  "docs",
];

export function resolveAdminTab(raw?: string | null): AdminTabKey {
  if (raw && (VALID_ADMIN_TABS as readonly string[]).includes(raw)) {
    return raw as AdminTabKey;
  }
  return "overview";
}

export interface AdminTabGroup {
  id: string;
  label: string;
  keys: readonly AdminTabKey[];
}

export const ADMIN_TAB_GROUPS: readonly AdminTabGroup[] = [
  {
    id: "overview",
    label: "1. Tổng quan",
    keys: ["overview", "analytics"],
  },
  {
    id: "sales",
    label: "2. Bán hàng & Thu cũ",
    keys: ["orders", "customers", "tradein", "appointments"],
  },
  {
    id: "inventory",
    label: "3. Kho máy & Kỹ thuật",
    keys: ["laptops", "categories", "pricing", "headermenu", "media", "cdn", "testprocess"],
  },
  {
    id: "care",
    label: "4. Chăm sóc khách",
    keys: ["chat", "stockalerts", "reviews"],
  },
  {
    id: "growth",
    label: "5. Marketing & SEO",
    keys: ["marketing", "blog", "branding"],
  },
  {
    id: "system",
    label: "6. Hệ thống",
    keys: ["settings", "staff", "docs"],
  },
];
