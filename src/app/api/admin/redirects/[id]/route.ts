import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

const patchSchema = z.object({
  fromPath: z.string().trim().min(1).max(300).optional(),
  toPath: z.string().trim().min(1).max(500).optional(),
  statusCode: z.coerce
    .number()
    .int()
    .refine((v) => v === 301 || v === 302)
    .optional(),
  isActive: z.boolean().optional(),
  note: z.string().trim().max(250).optional(),
});

function normalizeFromPath(raw: string): string {
  let clean = raw.trim();
  if (!clean.startsWith("/")) clean = `/${clean}`;
  if (clean.length > 1 && clean.endsWith("/")) clean = clean.slice(0, -1);
  return clean;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const data: Record<string, unknown> = { ...parsed.data };
  if (typeof parsed.data.fromPath === "string") {
    const cleanFrom = normalizeFromPath(parsed.data.fromPath);
    if (cleanFrom.startsWith("/admin") || cleanFrom.startsWith("/api")) {
      return NextResponse.json(
        { error: "Không thể chuyển hướng /admin hoặc /api." },
        { status: 400 }
      );
    }
    data.fromPath = cleanFrom;
  }

  const rule = await prisma.redirectRule.update({
    where: { id },
    data,
  });

  return NextResponse.json({ rule });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await prisma.redirectRule.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
