import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { resolveUniqueSlug } from "@/lib/slug";
import { sanitizeStringsDeep } from "@/lib/format";
import { invalidateStoreShellCache } from "@/lib/store-data";
import { invalidateAutoFlashSaleMemoryGuard } from "@/lib/auto-flash-sale";
import { pingIndexNow } from "@/lib/indexnow";

const updateSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  slug: z.string().trim().max(120).optional().nullable(),
  brand: z.string().min(1).max(60).optional(),
  modelCode: z.string().max(80).optional(),
  categoryId: z.string().min(1).optional(),
  price: z.number().int().min(0).optional(),
  costPrice: z.number().int().min(0).optional(),
  serialNumber: z.string().max(120).optional(),
  originalPrice: z.number().int().min(0).nullable().optional(),
  status: z.enum(["AVAILABLE", "SOLD", "PREORDER", "HIDDEN"]).optional(),
  featured: z.boolean().optional(),
  condition: z.string().max(100).optional(),
  warranty: z.string().max(100).optional(),
  badgeText: z.string().max(30).optional(),
  cpu: z.string().optional(),
  ram: z.string().optional(),
  ssd: z.string().optional(),
  gpu: z.string().optional(),
  screen: z.string().optional(),
  battery: z.string().optional(),
  weight: z.string().optional(),
  ports: z.string().optional(),
  os: z.string().optional(),
  shortSummary: z.string().optional(),
  content: z.string().optional(),
  richDescription: z.string().max(1_000_000).optional(),
  faqs: z.array(z.object({ question: z.string(), answer: z.string() })).optional(),
  gifts: z.string().optional(),
  upgradeOptions: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        price: z.number().int().min(0),
      })
    )
    .optional(),
  coverImageUrl: z.string().nullable().optional(),
  galleryImages: z.array(z.string()).optional(),
  placeholderColor: z.string().optional(),
  metaTitle: z.string().nullable().optional(),
  metaDescription: z.string().nullable().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const laptop = await prisma.laptopPost.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    include: { category: true },
  });

  if (!laptop) {
    return NextResponse.json({ error: "Không tìm thấy bài viết laptop" }, { status: 404 });
  }

  return NextResponse.json({ laptop });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dữ liệu cập nhật không hợp lệ", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existing = await prisma.laptopPost.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      flashSaleBackupPrice: true,
      flashSaleBackupOriginalPrice: true,
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy bài viết laptop" }, { status: 404 });
  }

  const data = sanitizeStringsDeep(parsed.data);
  const updateData: Record<string, unknown> = { ...data };

  // Nếu máy đang trong Auto Flash Sale mà chuyển trạng thái khác AVAILABLE hoặc Admin tự sửa lại giá -> giải phóng backup
  if (existing.flashSaleBackupPrice != null) {
    if (data.price !== undefined) {
      updateData.flashSalePrice = null;
      updateData.flashSaleEndsAt = null;
      updateData.flashSaleBackupPrice = null;
      updateData.flashSaleBackupOriginalPrice = null;
      updateData.flashSaleAutoSlot = null;
      invalidateAutoFlashSaleMemoryGuard();
    } else if (data.status && data.status !== "AVAILABLE") {
      updateData.price = existing.flashSaleBackupPrice;
      updateData.originalPrice = existing.flashSaleBackupOriginalPrice;
      updateData.flashSalePrice = null;
      updateData.flashSaleEndsAt = null;
      updateData.flashSaleBackupPrice = null;
      updateData.flashSaleBackupOriginalPrice = null;
      updateData.flashSaleAutoSlot = null;
      invalidateAutoFlashSaleMemoryGuard();
    }
  }
  if (data.slug !== undefined) {
    const slugRes = await resolveUniqueSlug({
      model: "laptop",
      rawSlug: data.slug,
      fallbackText: data.title ?? existing.title,
      excludeId: id,
    });
    if ("error" in slugRes) {
      return NextResponse.json({ error: slugRes.error }, { status: slugRes.status });
    }
    updateData.slug = slugRes.slug;
  }
  if (data.faqs !== undefined) {
    updateData.faqs = JSON.stringify(data.faqs);
  }
  if (data.galleryImages !== undefined) {
    updateData.galleryImages = JSON.stringify(data.galleryImages);
  }
  if (data.upgradeOptions !== undefined) {
    updateData.upgradeOptions = JSON.stringify(data.upgradeOptions);
  }

  try {
    const laptop = await prisma.laptopPost.update({
      where: { id },
      data: updateData,
      include: { category: true },
    });

    if (existing.slug && laptop.slug !== existing.slug) {
      await prisma.redirectRule
        .upsert({
          where: { fromPath: `/laptop/${existing.slug}` },
          update: { toPath: `/laptop/${laptop.slug}`, statusCode: 301, isActive: true },
          create: {
            fromPath: `/laptop/${existing.slug}`,
            toPath: `/laptop/${laptop.slug}`,
            statusCode: 301,
            isActive: true,
            note: "Tự động tạo khi đổi slug sản phẩm",
          },
        })
        .catch(() => undefined);
    }

    invalidateStoreShellCache();
    if (laptop.status !== "HIDDEN") {
      prisma.siteSetting
        .findUnique({ where: { id: "default" }, select: { siteUrl: true } })
        .then((s) => pingIndexNow([`/laptop/${laptop.slug}`, "/laptop"], s?.siteUrl))
        .catch(() => undefined);
    }
    return NextResponse.json({ laptop });
  } catch (err) {
    console.error("PATCH /api/laptops/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật bài viết laptop." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const deleted = await prisma.laptopPost
    .delete({ where: { id }, select: { slug: true } })
    .catch(() => null);
  invalidateStoreShellCache();
  if (deleted?.slug) {
    prisma.siteSetting
      .findUnique({ where: { id: "default" }, select: { siteUrl: true } })
      .then((s) => pingIndexNow([`/laptop/${deleted.slug}`, "/laptop"], s?.siteUrl))
      .catch(() => undefined);
  }
  return NextResponse.json({ ok: true });
}
