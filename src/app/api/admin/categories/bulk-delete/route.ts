import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { invalidateStoreShellCache } from "@/lib/store-data";

export const dynamic = "force-dynamic";

const schema = z.object({
  ids: z
    .array(z.string().trim().min(1))
    .min(1, "Vui lòng chọn ít nhất 1 danh mục")
    .max(100),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Danh sách ID không hợp lệ." },
        { status: 400 }
      );
    }

    const result = await prisma.category.deleteMany({
      where: {
        id: { in: parsed.data.ids },
        laptops: { none: {} },
      },
    });
    invalidateStoreShellCache();
    return NextResponse.json({ ok: true, deletedCount: result.count });
  } catch (err) {
    console.error("[POST /api/admin/categories/bulk-delete] failed:", err);
    return NextResponse.json(
      { error: "Không thể xóa hàng loạt danh mục." },
      { status: 500 }
    );
  }
}
