import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { deleteImageFromCdn } from "@/lib/cdn";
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
      { error: "Danh sách ảnh cần xóa không hợp lệ" },
      { status: 400 }
    );
  }

  const uniqueIds = Array.from(new Set(parsed.data.ids));
  const assets = await prisma.mediaAsset.findMany({
    where: { id: { in: uniqueIds } },
  });

  if (assets.length === 0) {
    return NextResponse.json({ ok: true, deletedCount: 0, clearedUrls: [] });
  }

  await Promise.allSettled(
    assets.map((asset) => deleteImageFromCdn(asset.key, asset.provider))
  );

  const urls = assets.map((a) => a.url).filter(Boolean);
  if (urls.length > 0) {
    const cleared = await prisma.imageSlot.updateMany({
      where: { imageUrl: { in: urls } },
      data: { imageUrl: null },
    });
    if (cleared.count > 0) {
      invalidateStoreShellCache();
    }
  }

  const result = await prisma.mediaAsset.deleteMany({
    where: { id: { in: assets.map((a) => a.id) } },
  });

  return NextResponse.json({
    ok: true,
    deletedCount: result.count,
    clearedUrls: urls,
  });
}
