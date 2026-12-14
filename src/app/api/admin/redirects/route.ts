import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

const redirectSchema = z.object({
  fromPath: z.string().trim().min(1, "Vui lòng nhập đường dẫn nguồn").max(300),
  toPath: z.string().trim().min(1, "Vui lòng nhập đường dẫn đích").max(500),
  statusCode: z.coerce.number().int().refine((v) => v === 301 || v === 302, {
    message: "Mã chuyển hướng chỉ hỗ trợ 301 hoặc 302",
  }),
  isActive: z.boolean().optional().default(true),
  note: z.string().trim().max(250).optional().default(""),
});

function normalizeFromPath(raw: string): string {
  let clean = raw.trim();
  if (!clean.startsWith("/")) clean = `/${clean}`;
  if (clean.length > 1 && clean.endsWith("/")) clean = clean.slice(0, -1);
  return clean;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rules = await prisma.redirectRule.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ rules });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = redirectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
      { status: 400 }
    );
  }

  const fromPath = normalizeFromPath(parsed.data.fromPath);
  const toPath = parsed.data.toPath.trim();
  if (fromPath === toPath) {
    return NextResponse.json(
      { error: "Đường dẫn nguồn và đích không được trùng nhau." },
      { status: 400 }
    );
  }
  if (fromPath.startsWith("/admin") || fromPath.startsWith("/api")) {
    return NextResponse.json(
      { error: "Không thể chuyển hướng đường dẫn hệ thống (/admin, /api)." },
      { status: 400 }
    );
  }

  const existing = await prisma.redirectRule.findUnique({ where: { fromPath } });
  if (existing) {
    return NextResponse.json(
      { error: `Đường dẫn "${fromPath}" đã có rule chuyển hướng.` },
      { status: 409 }
    );
  }

  const rule = await prisma.redirectRule.create({
    data: {
      fromPath,
      toPath,
      statusCode: parsed.data.statusCode,
      isActive: parsed.data.isActive,
      note: parsed.data.note,
    },
  });

  return NextResponse.json({ rule }, { status: 201 });
}
