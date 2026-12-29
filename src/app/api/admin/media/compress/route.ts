import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import {
  compressBufferToWebp,
  deleteImageFromCdn,
  readImageBufferFromAsset,
  uploadBufferToCdn,
} from "@/lib/cdn";
import { replaceMediaUrlReferences } from "@/lib/media-migration";

function isAlreadyWebp(asset: { mimeType: string; filename: string }): boolean {
  return (
    asset.mimeType.toLowerCase() === "image/webp" ||
    asset.filename.toLowerCase().endsWith(".webp")
  );
}

function isUnsupportedForWebp(mimeType: string): boolean {
  const m = mimeType.toLowerCase();
  return m === "image/gif" || m === "image/avif" || m === "image/svg+xml";
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const rawIds = Array.isArray(body?.assetIds)
    ? body.assetIds.map((id: unknown) => String(id).trim()).filter(Boolean)
    : [];

  if (rawIds.length === 0) {
    return NextResponse.json(
      { error: "Vui lòng chọn ít nhất 1 ảnh chưa nén để xử lý." },
      { status: 400 }
    );
  }

  const assets = await prisma.mediaAsset.findMany({
    where: { id: { in: rawIds } },
  });

  if (assets.length === 0) {
    return NextResponse.json({ error: "Không tìm thấy ảnh đã chọn." }, { status: 404 });
  }

  let compressedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let savedBytes = 0;
  const updatedAssets: typeof assets = [];
  const errors: string[] = [];

  for (const asset of assets) {
    if (isAlreadyWebp(asset) || isUnsupportedForWebp(asset.mimeType)) {
      skippedCount += 1;
      continue;
    }

    try {
      const rawBuffer = await readImageBufferFromAsset(asset);
      const compressed = await compressBufferToWebp(
        rawBuffer,
        asset.mimeType,
        asset.filename,
        { force: true }
      );

      const uploaded = await uploadBufferToCdn(
        compressed.buffer,
        compressed.filename,
        compressed.mimeType,
        asset.provider
      );

      const oldUrl = asset.url;
      const oldKey = asset.key;
      const oldProvider = asset.provider;
      const oldSize = asset.sizeBytes || rawBuffer.length;

      const updated = await prisma.mediaAsset.update({
        where: { id: asset.id },
        data: {
          filename: uploaded.filename,
          url: uploaded.url,
          key: uploaded.key,
          provider: uploaded.provider,
          mimeType: uploaded.mimeType,
          sizeBytes: uploaded.sizeBytes,
        },
      });

      if (uploaded.url !== oldUrl) {
        await replaceMediaUrlReferences(oldUrl, uploaded.url);
      }

      if (uploaded.key !== oldKey || uploaded.provider !== oldProvider) {
        await deleteImageFromCdn(oldKey, oldProvider).catch(() => undefined);
      }

      compressedCount += 1;
      savedBytes += Math.max(0, oldSize - uploaded.sizeBytes);
      updatedAssets.push(updated);
    } catch (err) {
      failedCount += 1;
      const msg = err instanceof Error ? err.message : "Lỗi nén ảnh";
      errors.push(`${asset.filename}: ${msg}`);
    }
  }

  return NextResponse.json({
    ok: true,
    compressedCount,
    skippedCount,
    failedCount,
    savedBytes,
    updatedAssets,
    errors,
  });
}
