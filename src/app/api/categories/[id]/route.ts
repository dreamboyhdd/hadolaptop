import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { resolveUniqueSlug } from "@/lib/slug";
import { invalidateStoreShellCache } from "@/lib/store-data";

const updateCategorySchema = z.object({
  name: z.string().trim().min(2, "Tên danh mục tối thiểu 2 ký tự").max(100).optional(),
  slug: z.string().trim().max(100).optional().nullable(),
  badgeLabel: z.string().trim().min(1).max(24).optional(),
  description: z.string().trim().max(300).optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = updateCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dữ liệu danh mục không hợp lệ" },
      { status: 400 }
    );
  }

  const existing = await prisma.category.findUnique({
    where: { id },
    select: { id: true, name: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy danh mục" }, { status: 404 });
  }

  const data = parsed.data;
  const updateData: Record<string, unknown> = { ...data };
  if (data.slug !== undefined) {
    const slugRes = await resolveUniqueSlug({
      model: "category",
      rawSlug: data.slug,
      fallbackText: data.name ?? existing.name,
      excludeId: id,
    });
    if ("error" in slugRes) {
      return NextResponse.json({ error: slugRes.error }, { status: slugRes.status });
    }
    updateData.slug = slugRes.slug;
  }

  const category = await prisma.category.update({
    where: { id },
    data: updateData,
    include: {
      _count: { select: { laptops: true } },
    },
  });

  invalidateStoreShellCache();
  return NextResponse.json({ category });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const laptopsCount = await prisma.laptopPost.count({ where: { categoryId: id } });
  if (laptopsCount > 0) {
    return NextResponse.json(
      {
        error: `Không thể xóa danh mục đang có ${laptopsCount} laptop. Hãy chuyển các máy sang danh mục khác trước.`,
      },
      { status: 400 }
    );
  }

  await prisma.category.delete({ where: { id } });
  invalidateStoreShellCache();
  return NextResponse.json({ ok: true });
}
