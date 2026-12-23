import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { ADMIN_ROLE_META } from "@/lib/admin-rbac";
import { logAdminAction } from "@/lib/admin-audit";

const patchStaffSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  role: z.enum(["OWNER", "SALES", "TECH", "CONTENT"]).optional(),
  isActive: z.boolean().optional(),
  newPassword: z.string().min(6).max(100).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ADMIN_ROLE_META[session.role].canManageStaff) {
    return NextResponse.json(
      { error: "Chỉ Chủ shop (OWNER) mới được sửa tài khoản nhân viên." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Không tìm thấy tài khoản" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
      { status: 400 }
    );
  }

  if (
    target.id === session.sub &&
    (parsed.data.isActive === false ||
      (parsed.data.role && parsed.data.role !== "OWNER"))
  ) {
    return NextResponse.json(
      { error: "Không thể tự khóa hoặc tự hạ quyền tài khoản đang đăng nhập." },
      { status: 400 }
    );
  }

  if (
    target.role === "OWNER" &&
    (parsed.data.isActive === false ||
      (parsed.data.role && parsed.data.role !== "OWNER"))
  ) {
    const activeOwners = await prisma.adminUser.count({
      where: { role: "OWNER", isActive: true },
    });
    if (activeOwners <= 1) {
      return NextResponse.json(
        { error: "Phải giữ lại ít nhất 1 Chủ shop (OWNER) đang hoạt động." },
        { status: 400 }
      );
    }
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.displayName !== undefined) {
    updateData.displayName = parsed.data.displayName;
  }
  if (parsed.data.role !== undefined) updateData.role = parsed.data.role;
  if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;
  if (parsed.data.newPassword) {
    updateData.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  }

  const updated = await prisma.adminUser.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      username: true,
      displayName: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
    },
  });

  await logAdminAction(
    session,
    "UPDATE_STAFF",
    updated.username,
    `Cập nhật: role=${updated.role}, active=${updated.isActive}${
      parsed.data.newPassword ? ", đổi mật khẩu" : ""
    }`
  );

  return NextResponse.json({ staff: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ADMIN_ROLE_META[session.role].canManageStaff) {
    return NextResponse.json(
      { error: "Chỉ Chủ shop (OWNER) mới được xóa tài khoản nhân viên." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (id === session.sub) {
    return NextResponse.json(
      { error: "Không thể tự xóa tài khoản đang đăng nhập." },
      { status: 400 }
    );
  }

  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Không tìm thấy tài khoản" }, { status: 404 });
  }

  if (target.role === "OWNER") {
    const activeOwners = await prisma.adminUser.count({
      where: { role: "OWNER", isActive: true },
    });
    if (activeOwners <= 1) {
      return NextResponse.json(
        { error: "Không thể xóa Chủ shop (OWNER) cuối cùng." },
        { status: 400 }
      );
    }
  }

  await prisma.adminUser.delete({ where: { id } });
  await logAdminAction(
    session,
    "DELETE_STAFF",
    target.username,
    `Xóa tài khoản ${target.displayName} (${target.role})`
  );

  return NextResponse.json({ ok: true });
}
