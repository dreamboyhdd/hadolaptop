import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { invalidateStoreShellCache } from "@/lib/store-data";

const slotPatchSchema = z.object({
  slotKey: z.string().min(1),
  imageUrl: z.string().nullable().optional(),
  placeholderColor: z.string().min(4).max(40).optional(),
});

export async function GET() {
  const slots = await prisma.imageSlot.findMany({ orderBy: { slotKey: "asc" } });
  return NextResponse.json({ slots });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = slotPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu slot ảnh không hợp lệ" }, { status: 400 });
  }

  const slot = await prisma.imageSlot.update({
    where: { slotKey: parsed.data.slotKey },
    data: {
      ...(parsed.data.imageUrl !== undefined ? { imageUrl: parsed.data.imageUrl } : {}),
      ...(parsed.data.placeholderColor !== undefined
        ? { placeholderColor: parsed.data.placeholderColor }
        : {}),
    },
  });

  invalidateStoreShellCache();
  return NextResponse.json({ slot });
}
