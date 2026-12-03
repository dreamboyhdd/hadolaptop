import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { resolveUniqueSlug } from "@/lib/slug";
import { invalidateStoreShellCache } from "@/lib/store-data";

const categorySchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().optional(),
  badgeLabel: z.string().min(1).max(24).default("LAPTOP"),
  description: z.string().max(300).default(""),
  sortOrder: z.number().int().default(0),
});

export async function GET() {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      _count: {
        select: { laptops: { where: { status: { not: "HIDDEN" } } } },
      },
    },
  });
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu danh mục không hợp lệ" }, { status: 400 });
  }

  const slugRes = await resolveUniqueSlug({
    model: "category",
    rawSlug: parsed.data.slug,
    fallbackText: parsed.data.name,
  });
  if ("error" in slugRes) {
    return NextResponse.json({ error: slugRes.error }, { status: slugRes.status });
  }

  const category = await prisma.category.create({
    data: {
      name: parsed.data.name,
      slug: slugRes.slug,
      badgeLabel: parsed.data.badgeLabel,
      description: parsed.data.description,
      sortOrder: parsed.data.sortOrder,
    },
    include: {
      _count: { select: { laptops: true } },
    },
  });

  invalidateStoreShellCache();
  return NextResponse.json({ category }, { status: 201 });
}
