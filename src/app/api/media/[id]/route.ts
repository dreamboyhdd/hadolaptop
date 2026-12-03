import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { deleteImageFromCdn } from "@/lib/cdn";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) {
    return NextResponse.json({ error: "Không tìm thấy ảnh" }, { status: 404 });
  }

  await deleteImageFromCdn(asset.key, asset.provider);
  await prisma.imageSlot.updateMany({
    where: { imageUrl: asset.url },
    data: { imageUrl: null },
  });
  await prisma.mediaAsset.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
