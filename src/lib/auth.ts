import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { normalizeAdminRole, type AdminRole } from "./admin-rbac";

export const ADMIN_COOKIE_NAME = "tb_laptop_admin_session";
export const USER_COOKIE_NAME = "tb_laptop_user_session";
export const GOOGLE_OAUTH_STATE_COOKIE = "tb_google_oauth_state";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "tb-laptop-store-dev-secret-key-2026-change-in-production";
  return new TextEncoder().encode(secret);
}

export interface AdminSessionPayload {
  sub: string;
  username: string;
  displayName: string;
  role: AdminRole;
}

export interface CustomerSessionPayload {
  sub: string;
  email: string;
  name: string;
}

export async function signAdminToken(
  payload: AdminSessionPayload,
  rememberMe = true
): Promise<string> {
  return new SignJWT({
    role: "admin",
    adminRole: payload.role,
    username: payload.username,
    displayName: payload.displayName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(rememberMe ? "30d" : "1d")
    .sign(getSecretKey());
}

export async function verifyAdminToken(token: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.sub || typeof payload.username !== "string") return null;
    if (payload.role && payload.role !== "admin") return null;
    return {
      sub: payload.sub,
      username: payload.username,
      displayName: typeof payload.displayName === "string" ? payload.displayName : "Admin",
      role: normalizeAdminRole(
        typeof payload.adminRole === "string" ? payload.adminRole : undefined
      ),
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  const decoded = await verifyAdminToken(token);
  if (!decoded) return null;

  try {
    const dbUser = await prisma.adminUser.findUnique({
      where: { id: decoded.sub },
      select: { role: true, isActive: true, displayName: true, username: true },
    });
    if (!dbUser || !dbUser.isActive) return null;
    return {
      sub: decoded.sub,
      username: dbUser.username,
      displayName: dbUser.displayName,
      role: normalizeAdminRole(dbUser.role),
    };
  } catch {
    return decoded;
  }
}

export async function signCustomerToken(
  payload: CustomerSessionPayload,
  rememberMe = true
): Promise<string> {
  return new SignJWT({
    role: "customer",
    email: payload.email,
    name: payload.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(rememberMe ? "30d" : "1d")
    .sign(getSecretKey());
}

export async function verifyCustomerToken(
  token: string
): Promise<CustomerSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.sub || typeof payload.email !== "string" || payload.role !== "customer") {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : "Khách hàng",
    };
  } catch {
    return null;
  }
}

export async function getCustomerSession(): Promise<CustomerSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(USER_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyCustomerToken(token);
}
