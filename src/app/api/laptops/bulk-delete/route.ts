import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { invalidateStoreShellCache } from "@/lib/store-data";

const bulkDeleteSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(100),
});

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = bulkDeleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Danh sách bài viết cần xóa không hợp lệ" },
      { status: 400 }
    );
  }

  const uniqueIds = Array.from(new Set(parsed.data.ids));
  const result = await prisma.laptopPost.deleteMany({
    where: { id: { in: uniqueIds } },
  });

  invalidateStoreShellCache();
  return NextResponse.json({ ok: true, deletedCount: result.count });
}
