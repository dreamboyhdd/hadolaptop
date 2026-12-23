import { prisma } from "./prisma";
import type { AdminSessionPayload } from "./auth";

export async function logAdminAction(
  session: Pick<AdminSessionPayload, "sub" | "username" | "role">,
  action: string,
  target = "",
  detail = ""
) {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminId: session.sub,
        adminUsername: session.username,
        adminRole: session.role,
        action,
        target: target.slice(0, 160),
        detail: detail.slice(0, 500),
      },
    });
  } catch {
    // non-blocking audit log
  }
}
