import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { invalidateStoreShellCache } from "@/lib/store-data";
import {
  ensureAutoFlashSaleSynced,
  getCurrentVnFlashSaleSlot,
  invalidateAutoFlashSaleMemoryGuard,
} from "@/lib/auto-flash-sale";

const flashSaleSchema = z.object({
  laptopId: z.string().min(1),
  flashSalePrice: z.union([z.coerce.number().int().min(0), z.null()]),
  flashSaleEndsAt: z.string().nullable().optional(),
});

export async function GET() {
  await ensureAutoFlashSaleSynced();
  const now = new Date();
  const [items, setting] = await Promise.all([
    prisma.laptopPost.findMany({
      where: {
        status: "AVAILABLE",
        flashSalePrice: { not: null },
        flashSaleEndsAt: { gt: now },
      },
      include: { category: true },
      orderBy: { flashSaleEndsAt: "asc" },
    }),
    prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { autoFlashSaleEnabled: true },
    }),
  ]);
  const slot = getCurrentVnFlashSaleSlot();
  return NextResponse.json({
    items,
    autoEnabled: setting?.autoFlashSaleEnabled ?? true,
    autoSlotLabel: slot.slotLabel,
    autoSlotEndsAt: slot.slotEnd.toISOString(),
  });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = flashSaleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu Flash Sale không hợp lệ" }, { status: 400 });
  }

  const { laptopId, flashSalePrice, flashSaleEndsAt } = parsed.data;
  const existing = await prisma.laptopPost.findUnique({
    where: { id: laptopId },
    select: {
      id: true,
      price: true,
      originalPrice: true,
      flashSaleBackupPrice: true,
      flashSaleBackupOriginalPrice: true,
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "Không tìm thấy sản phẩm" }, { status: 404 });
  }

  // Tắt Flash Sale -> khôi phục đúng giá bình thường nếu đang thuộc phiên Auto Flash Sale
  if (!flashSalePrice || flashSalePrice <= 0) {
    const restoreData =
      existing.flashSaleBackupPrice != null
        ? {
            price: existing.flashSaleBackupPrice,
            originalPrice: existing.flashSaleBackupOriginalPrice,
            flashSaleBackupPrice: null,
            flashSaleBackupOriginalPrice: null,
            flashSaleAutoSlot: null,
          }
        : {};

    const laptop = await prisma.laptopPost.update({
      where: { id: laptopId },
      data: {
        ...restoreData,
        flashSalePrice: null,
        flashSaleEndsAt: null,
      },
      include: { category: true },
    });
    invalidateAutoFlashSaleMemoryGuard();
    invalidateStoreShellCache();
    return NextResponse.json({ laptop });
  }

  // Gán Flash Sale thủ công -> so sánh với giá bình thường (nếu máy đang +500k tự động thì trả về giá gốc trước)
  const trueNormalPrice = existing.flashSaleBackupPrice ?? existing.price;
  if (flashSalePrice >= trueNormalPrice) {
    return NextResponse.json(
      {
        error: `Giá Flash Sale (${flashSalePrice.toLocaleString("vi-VN")}đ) phải rẻ hơn giá đang bán (${trueNormalPrice.toLocaleString("vi-VN")}đ).`,
      },
      { status: 400 }
    );
  }

  const laptop = await prisma.laptopPost.update({
    where: { id: laptopId },
    data: {
      price: trueNormalPrice,
      originalPrice:
        existing.flashSaleBackupPrice != null
          ? existing.flashSaleBackupOriginalPrice
          : existing.originalPrice,
      flashSaleBackupPrice: null,
      flashSaleBackupOriginalPrice: null,
      flashSaleAutoSlot: null,
      flashSalePrice,
      flashSaleEndsAt: flashSaleEndsAt ? new Date(flashSaleEndsAt) : null,
    },
    include: { category: true },
  });

  invalidateAutoFlashSaleMemoryGuard();
  invalidateStoreShellCache();
  return NextResponse.json({ laptop });
}
