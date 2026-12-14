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
  | "marketing"
  | "blog"
  | "reviews"
  | "chat"
  | "testprocess"
  | "settings"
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
  "marketing",
  "blog",
  "reviews",
  "chat",
  "testprocess",
  "settings",
  "docs",
];

export function resolveAdminTab(raw?: string | null): AdminTabKey {
  if (raw && (VALID_ADMIN_TABS as readonly string[]).includes(raw)) {
    return raw as AdminTabKey;
  }
  return "overview";
}
