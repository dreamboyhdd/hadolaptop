import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const bulkDeleteSchema = z.object({
  ids: z
    .array(z.string().trim().min(1))
    .min(1, "Vui lòng chọn ít nhất 1 đơn hàng")
    .max(200, "Chỉ xóa tối đa 200 đơn hàng mỗi lần"),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = bulkDeleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Danh sách ID không hợp lệ." },
        { status: 400 }
      );
    }

    const result = await prisma.order.deleteMany({
      where: { id: { in: parsed.data.ids } },
    });

    return NextResponse.json({ ok: true, deletedCount: result.count });
  } catch (err) {
    console.error("[POST /api/admin/orders/bulk-delete] failed:", err);
    return NextResponse.json(
      { error: "Không thể xóa hàng loạt đơn hàng." },
      { status: 500 }
    );
  }
}
