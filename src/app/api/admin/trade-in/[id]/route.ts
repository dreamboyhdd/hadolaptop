import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";

const patchSchema = z.object({
  status: z
    .enum(["NEW", "REVIEWING", "QUOTED", "COMPLETED", "CANCELLED"])
    .optional(),
  adminNote: z.string().max(600).optional(),
  estimatedMin: z.number().int().min(0).optional(),
  estimatedMax: z.number().int().min(0).optional(),
});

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
  const updated = await prisma.tradeInRequest.update({
    where: { id },
    data: sanitizeStringsDeep(parsed.data),
  });
  return NextResponse.json({ request: updated });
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
  await prisma.tradeInRequest.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
