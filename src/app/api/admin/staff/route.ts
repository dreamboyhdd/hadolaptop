import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { ADMIN_ROLE_META } from "@/lib/admin-rbac";
import { logAdminAction } from "@/lib/admin-audit";

const createStaffSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Tên đăng nhập tối thiểu 3 ký tự")
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, "Tên đăng nhập chỉ chứa chữ, số, ., _, -"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(100),
  displayName: z.string().trim().min(2, "Tên hiển thị tối thiểu 2 ký tự").max(80),
  role: z.enum(["OWNER", "SALES", "TECH", "CONTENT"]),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ADMIN_ROLE_META[session.role].canManageStaff) {
    return NextResponse.json(
      { error: "Chỉ Chủ shop (OWNER) mới được quản lý nhân viên." },
      { status: 403 }
    );
  }

  const [staff, auditLogs] = await Promise.all([
    prisma.adminUser.findMany({
      select: {
        id: true,
        username: true,
        displayName: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: "asc" }],
    }),
    prisma.adminAuditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  return NextResponse.json({ staff, auditLogs });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ADMIN_ROLE_META[session.role].canManageStaff) {
    return NextResponse.json(
      { error: "Chỉ Chủ shop (OWNER) mới được tạo tài khoản nhân viên." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
      { status: 400 }
    );
  }

  const existing = await prisma.adminUser.findUnique({
    where: { username: parsed.data.username },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: "Tên đăng nhập này đã tồn tại." },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const created = await prisma.adminUser.create({
    data: {
      username: parsed.data.username,
      passwordHash,
      displayName: parsed.data.displayName,
      role: parsed.data.role,
      isActive: true,
    },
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
    "CREATE_STAFF",
    created.username,
    `Tạo tài khoản ${created.displayName} (${created.role})`
  );

  return NextResponse.json({ staff: created }, { status: 201 });
}
