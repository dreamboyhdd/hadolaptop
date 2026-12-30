import type { AdminTabKey } from "./admin-tabs";

export type AdminRole = "OWNER" | "SALES" | "TECH" | "CONTENT";

export const VALID_ADMIN_ROLES: readonly AdminRole[] = [
  "OWNER",
  "SALES",
  "TECH",
  "CONTENT",
];

export interface AdminRoleDefinition {
  role: AdminRole;
  label: string;
  badgeColor: string;
  description: string;
  allowedTabs: readonly AdminTabKey[];
  canViewProfit: boolean;
  canManageStaff: boolean;
  canEditSettings: boolean;
  canDeleteCritical: boolean;
}

export const ADMIN_ROLE_META: Record<AdminRole, AdminRoleDefinition> = {
  OWNER: {
    role: "OWNER",
    label: "Chủ shop (Toàn quyền)",
    badgeColor: "amber",
    description:
      "Toàn quyền tất cả tab, xem giá vốn & lợi nhuận, cài đặt hệ thống, tạo/khóa tài khoản nhân viên và xem nhật ký thao tác.",
    allowedTabs: [
      "overview",
      "analytics",
      "orders",
      "customers",
      "tradein",
      "appointments",
      "stockalerts",
      "laptops",
      "categories",
      "media",
      "cdn",
      "headermenu",
      "pricing",
      "testprocess",
      "chat",
      "reviews",
      "marketing",
      "blog",
      "branding",
      "settings",
      "staff",
      "docs",
    ],
    canViewProfit: true,
    canManageStaff: true,
    canEditSettings: true,
    canDeleteCritical: true,
  },
  SALES: {
    role: "SALES",
    label: "Bán hàng & CSKH",
    badgeColor: "cyan",
    description:
      "Xử lý đơn hàng, tạo đơn tại quầy (POS), in phiếu bảo hành, quản lý khách hàng, thu cũ đổi mới, lịch hẹn và Live Chat.",
    allowedTabs: [
      "overview",
      "orders",
      "customers",
      "tradein",
      "appointments",
      "stockalerts",
      "chat",
      "laptops",
      "reviews",
      "docs",
    ],
    canViewProfit: false,
    canManageStaff: false,
    canEditSettings: false,
    canDeleteCritical: false,
  },
  TECH: {
    role: "TECH",
    label: "Kỹ thuật viên",
    badgeColor: "emerald",
    description:
      "Cập nhật tình trạng máy, nhập Serial & bảo hành điện tử, quản lý quy trình test 15 bước, thu cũ đổi mới và media.",
    allowedTabs: [
      "overview",
      "laptops",
      "testprocess",
      "orders",
      "tradein",
      "appointments",
      "media",
      "docs",
    ],
    canViewProfit: false,
    canManageStaff: false,
    canEditSettings: false,
    canDeleteCritical: false,
  },
  CONTENT: {
    role: "CONTENT",
    label: "Content & SEO",
    badgeColor: "purple",
    description:
      "Quản lý bài viết Blog, SEO Growth, Thương hiệu, Flash Sale/Coupon, Đánh giá, Danh mục, Kho máy và thư viện ảnh.",
    allowedTabs: [
      "overview",
      "analytics",
      "blog",
      "branding",
      "marketing",
      "reviews",
      "laptops",
      "categories",
      "media",
      "cdn",
      "docs",
    ],
    canViewProfit: false,
    canManageStaff: false,
    canEditSettings: false,
    canDeleteCritical: false,
  },
};

export function normalizeAdminRole(raw?: string | null): AdminRole {
  if (raw && (VALID_ADMIN_ROLES as readonly string[]).includes(raw)) {
    return raw as AdminRole;
  }
  return "OWNER";
}

export function canAccessAdminTab(
  role: string | null | undefined,
  tab: AdminTabKey
): boolean {
  const r = normalizeAdminRole(role);
  return ADMIN_ROLE_META[r].allowedTabs.includes(tab);
}

export function getDefaultTabForRole(role: string | null | undefined): AdminTabKey {
  const r = normalizeAdminRole(role);
  return ADMIN_ROLE_META[r].allowedTabs[0] || "overview";
}
