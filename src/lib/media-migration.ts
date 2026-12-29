import fs from "fs/promises";
import path from "path";
import { prisma } from "./prisma";
import {
  compressBufferToWebp,
  deleteImageFromCdn,
  readImageBufferFromAsset,
  uploadBufferToCdn,
} from "./cdn";
import { parseJsonSafe } from "./format";
import {
  invalidateBlogsCache,
  invalidateLaptopsCache,
  invalidateStoreShellCache,
} from "./store-data";

export function isR2EnvConfigured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET_NAME?.trim() &&
      process.env.R2_PUBLIC_URL?.trim()
  );
}

function inferMimeTypeFromPath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".avif":
      return "image/avif";
    case ".gif":
      return "image/gif";
    default:
      return "image/jpeg";
  }
}

function extractLocalUploadUrls(text: string | null | undefined): string[] {
  if (!text) return [];
  const matches = text.match(/\/uploads\/[^\s"'<>()\\]+/g);
  return matches ? Array.from(new Set(matches)) : [];
}

/**
 * Thay thế toàn bộ tham chiếu URL ảnh cũ sang URL mới trên mọi bảng dữ liệu.
 */
export async function replaceMediaUrlReferences(
  oldUrl: string,
  newUrl: string
): Promise<void> {
  if (!oldUrl || oldUrl === newUrl) return;

  await Promise.all([
    prisma.laptopPost.updateMany({
      where: { coverImageUrl: oldUrl },
      data: { coverImageUrl: newUrl },
    }),
    prisma.blogPost.updateMany({
      where: { coverImageUrl: oldUrl },
      data: { coverImageUrl: newUrl },
    }),
    prisma.imageSlot.updateMany({
      where: { imageUrl: oldUrl },
      data: { imageUrl: newUrl },
    }),
    prisma.customerUser.updateMany({
      where: { avatarUrl: oldUrl },
      data: { avatarUrl: newUrl },
    }),
    prisma.chatMessage.updateMany({
      where: { imageUrl: oldUrl },
      data: { imageUrl: newUrl },
    }),
  ]);

  const [laptops, blogs, reviews, tradeIns] = await Promise.all([
    prisma.laptopPost.findMany({
      where: {
        OR: [
          { galleryImages: { contains: oldUrl } },
          { richDescription: { contains: oldUrl } },
        ],
      },
      select: { id: true, galleryImages: true, richDescription: true },
    }),
    prisma.blogPost.findMany({
      where: { content: { contains: oldUrl } },
      select: { id: true, content: true },
    }),
    prisma.laptopReview.findMany({
      where: { photoUrls: { contains: oldUrl } },
      select: { id: true, photoUrls: true },
    }),
    prisma.tradeInRequest.findMany({
      where: { imageUrls: { contains: oldUrl } },
      select: { id: true, imageUrls: true },
    }),
  ]);

  const updates: Promise<unknown>[] = [];

  for (const l of laptops) {
    const gallery = parseJsonSafe<string[]>(l.galleryImages, []);
    let galleryChanged = false;
    const nextGallery = gallery.map((u) => {
      if (u === oldUrl) {
        galleryChanged = true;
        return newUrl;
      }
      return u;
    });
    const nextRich = l.richDescription.includes(oldUrl)
      ? l.richDescription.split(oldUrl).join(newUrl)
      : l.richDescription;

    if (galleryChanged || nextRich !== l.richDescription) {
      updates.push(
        prisma.laptopPost.update({
          where: { id: l.id },
          data: {
            ...(galleryChanged ? { galleryImages: JSON.stringify(nextGallery) } : {}),
            ...(nextRich !== l.richDescription ? { richDescription: nextRich } : {}),
          },
        })
      );
    }
  }

  for (const b of blogs) {
    if (b.content.includes(oldUrl)) {
      updates.push(
        prisma.blogPost.update({
          where: { id: b.id },
          data: { content: b.content.split(oldUrl).join(newUrl) },
        })
      );
    }
  }

  for (const r of reviews) {
    const photos = parseJsonSafe<string[]>(r.photoUrls, []);
    let changed = false;
    const nextPhotos = photos.map((u) => {
      if (u === oldUrl) {
        changed = true;
        return newUrl;
      }
      return u;
    });
    if (changed) {
      updates.push(
        prisma.laptopReview.update({
          where: { id: r.id },
          data: { photoUrls: JSON.stringify(nextPhotos) },
        })
      );
    }
  }

  for (const t of tradeIns) {
    const imgs = parseJsonSafe<string[]>(t.imageUrls, []);
    let changed = false;
    const nextImgs = imgs.map((u) => {
      if (u === oldUrl) {
        changed = true;
        return newUrl;
      }
      return u;
    });
    if (changed) {
      updates.push(
        prisma.tradeInRequest.update({
          where: { id: t.id },
          data: { imageUrls: JSON.stringify(nextImgs) },
        })
      );
    }
  }

  if (updates.length > 0) {
    await Promise.all(updates);
  }
}

async function collectUntrackedLocalUrls(): Promise<string[]> {
  const [laptops, blogs, slots, users, chats, reviews, tradeIns, existingAssets] =
    await Promise.all([
      prisma.laptopPost.findMany({
        select: { coverImageUrl: true, galleryImages: true, richDescription: true },
      }),
      prisma.blogPost.findMany({
        select: { coverImageUrl: true, content: true },
      }),
      prisma.imageSlot.findMany({ select: { imageUrl: true } }),
      prisma.customerUser.findMany({ select: { avatarUrl: true } }),
      prisma.chatMessage.findMany({
        where: { imageUrl: { startsWith: "/uploads/" } },
        select: { imageUrl: true },
      }),
      prisma.laptopReview.findMany({ select: { photoUrls: true } }),
      prisma.tradeInRequest.findMany({ select: { imageUrls: true } }),
      prisma.mediaAsset.findMany({
        where: {
          OR: [{ provider: "local" }, { url: { startsWith: "/uploads/" } }],
        },
        select: { url: true },
      }),
    ]);

  const trackedSet = new Set(existingAssets.map((a) => a.url));
  const found = new Set<string>();
  const addIfLocal = (u?: string | null) => {
    if (u && u.startsWith("/uploads/") && !trackedSet.has(u)) {
      found.add(u);
    }
  };

  for (const l of laptops) {
    addIfLocal(l.coverImageUrl);
    for (const g of parseJsonSafe<string[]>(l.galleryImages, [])) addIfLocal(g);
    for (const u of extractLocalUploadUrls(l.richDescription)) addIfLocal(u);
  }
  for (const b of blogs) {
    addIfLocal(b.coverImageUrl);
    for (const u of extractLocalUploadUrls(b.content)) addIfLocal(u);
  }
  for (const s of slots) addIfLocal(s.imageUrl);
  for (const u of users) addIfLocal(u.avatarUrl);
  for (const c of chats) addIfLocal(c.imageUrl);
  for (const r of reviews) {
    for (const p of parseJsonSafe<string[]>(r.photoUrls, [])) addIfLocal(p);
  }
  for (const t of tradeIns) {
    for (const p of parseJsonSafe<string[]>(t.imageUrls, [])) addIfLocal(p);
  }

  return Array.from(found);
}

export interface R2MigrationStats {
  r2Configured: boolean;
  r2PublicUrl: string;
  totalAssets: number;
  localAssets: number;
  r2Assets: number;
  cloudinaryAssets: number;
  untrackedLocalRefs: number;
  currentCdnProvider: string;
}

export async function getLocalMediaMigrationStats(): Promise<R2MigrationStats> {
  const [totalAssets, localAssets, r2Assets, cloudinaryAssets, untrackedUrls, setting] =
    await Promise.all([
      prisma.mediaAsset.count(),
      prisma.mediaAsset.count({
        where: {
          OR: [{ provider: "local" }, { url: { startsWith: "/uploads/" } }],
        },
      }),
      prisma.mediaAsset.count({ where: { provider: "r2" } }),
      prisma.mediaAsset.count({ where: { provider: "cloudinary" } }),
      collectUntrackedLocalUrls(),
      prisma.siteSetting.findUnique({
        where: { id: "default" },
        select: { cdnProvider: true },
      }),
    ]);

  return {
    r2Configured: isR2EnvConfigured(),
    r2PublicUrl: process.env.R2_PUBLIC_URL?.trim() || "",
    totalAssets,
    localAssets,
    r2Assets,
    cloudinaryAssets,
    untrackedLocalRefs: untrackedUrls.length,
    currentCdnProvider: setting?.cdnProvider || process.env.CDN_PROVIDER || "local",
  };
}

export interface R2MigrationResult {
  ok: boolean;
  dryRun: boolean;
  migratedAssets: number;
  migratedUntracked: number;
  skippedMissingFiles: number;
  failed: number;
  bytesUploaded: number;
  savedBytes: number;
  switchedCdnProviderToR2: boolean;
  errors: string[];
  sampleUrls: Array<{ from: string; to: string }>;
}

export async function migrateLocalMediaToR2(options?: {
  limit?: number;
  deleteLocalAfter?: boolean;
  dryRun?: boolean;
  switchCdnProvider?: boolean;
}): Promise<R2MigrationResult> {
  const dryRun = options?.dryRun ?? false;
  const deleteLocalAfter = options?.deleteLocalAfter ?? false;
  const switchCdnProvider = options?.switchCdnProvider ?? true;
  const limit =
    options?.limit && Number.isFinite(options.limit) && options.limit > 0
      ? Math.floor(options.limit)
      : 500;

  if (!isR2EnvConfigured()) {
    throw new Error(
      "Thiếu biến môi trường Cloudflare R2 (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL)."
    );
  }

  const localAssets = await prisma.mediaAsset.findMany({
    where: {
      OR: [{ provider: "local" }, { url: { startsWith: "/uploads/" } }],
    },
    orderBy: { createdAt: "asc" },
    take: limit,
  });

  let migratedAssets = 0;
  let migratedUntracked = 0;
  let skippedMissingFiles = 0;
  let failed = 0;
  let bytesUploaded = 0;
  let savedBytes = 0;
  const errors: string[] = [];
  const sampleUrls: Array<{ from: string; to: string }> = [];

  for (const asset of localAssets) {
    try {
      let rawBuffer: Buffer;
      try {
        rawBuffer = await readImageBufferFromAsset(asset);
      } catch {
        skippedMissingFiles += 1;
        errors.push(`[Missing] ${asset.url}`);
        continue;
      }

      if (dryRun) {
        migratedAssets += 1;
        bytesUploaded += rawBuffer.length;
        if (sampleUrls.length < 10) {
          sampleUrls.push({ from: asset.url, to: "(dry-run -> R2)" });
        }
        continue;
      }

      const compressed = await compressBufferToWebp(
        rawBuffer,
        asset.mimeType || inferMimeTypeFromPath(asset.filename),
        asset.filename,
        { force: false }
      );

      const uploaded = await uploadBufferToCdn(
        compressed.buffer,
        compressed.filename,
        compressed.mimeType,
        "r2",
        rawBuffer
      );

      const oldUrl = asset.url;
      const oldKey = asset.key;
      const oldProvider = asset.provider;
      const oldSize = asset.sizeBytes || rawBuffer.length;

      await prisma.mediaAsset.update({
        where: { id: asset.id },
        data: {
          filename: uploaded.filename,
          url: uploaded.url,
          key: uploaded.key,
          provider: "r2",
          mimeType: uploaded.mimeType,
          sizeBytes: uploaded.sizeBytes,
        },
      });

      await replaceMediaUrlReferences(oldUrl, uploaded.url);

      if (deleteLocalAfter && oldProvider === "local") {
        await deleteImageFromCdn(oldKey, "local").catch(() => undefined);
      }

      migratedAssets += 1;
      bytesUploaded += uploaded.sizeBytes;
      savedBytes += Math.max(0, oldSize - uploaded.sizeBytes);
      if (sampleUrls.length < 10) {
        sampleUrls.push({ from: oldUrl, to: uploaded.url });
      }
    } catch (err) {
      failed += 1;
      errors.push(
        `${asset.filename}: ${err instanceof Error ? err.message : "Lỗi upload R2"}`
      );
    }
  }

  // Phase B: Migrate untracked /uploads/... references found across DB tables
  const remainingBudget = Math.max(0, limit - migratedAssets);
  const untrackedUrls = (await collectUntrackedLocalUrls()).slice(0, remainingBudget);

  for (const localUrl of untrackedUrls) {
    try {
      const safeRel = path
        .normalize(localUrl.replace(/^\/+/, ""))
        .replace(/^(\.\.[/\\])+/, "");
      const diskPath = path.join(process.cwd(), "public", safeRel);

      let rawBuffer: Buffer;
      try {
        rawBuffer = await fs.readFile(diskPath);
      } catch {
        skippedMissingFiles += 1;
        errors.push(`[Missing] ${localUrl}`);
        continue;
      }

      const baseName = path.basename(localUrl);
      const mimeType = inferMimeTypeFromPath(baseName);

      if (dryRun) {
        migratedUntracked += 1;
        bytesUploaded += rawBuffer.length;
        if (sampleUrls.length < 10) {
          sampleUrls.push({ from: localUrl, to: "(dry-run -> R2)" });
        }
        continue;
      }

      const compressed = await compressBufferToWebp(rawBuffer, mimeType, baseName, {
        force: false,
      });

      const uploaded = await uploadBufferToCdn(
        compressed.buffer,
        compressed.filename,
        compressed.mimeType,
        "r2",
        rawBuffer
      );

      await prisma.mediaAsset.create({
        data: {
          filename: uploaded.filename,
          url: uploaded.url,
          key: uploaded.key,
          provider: "r2",
          mimeType: uploaded.mimeType,
          sizeBytes: uploaded.sizeBytes,
          altText: baseName.replace(/\.[^/.]+$/, ""),
        },
      });

      await replaceMediaUrlReferences(localUrl, uploaded.url);

      if (deleteLocalAfter) {
        await fs.unlink(diskPath).catch(() => undefined);
      }

      migratedUntracked += 1;
      bytesUploaded += uploaded.sizeBytes;
      savedBytes += Math.max(0, rawBuffer.length - uploaded.sizeBytes);
      if (sampleUrls.length < 10) {
        sampleUrls.push({ from: localUrl, to: uploaded.url });
      }
    } catch (err) {
      failed += 1;
      errors.push(
        `${localUrl}: ${err instanceof Error ? err.message : "Lỗi upload R2"}`
      );
    }
  }

  let switchedCdnProviderToR2 = false;
  if (!dryRun && switchCdnProvider && (migratedAssets > 0 || migratedUntracked > 0)) {
    await prisma.siteSetting
      .update({
        where: { id: "default" },
        data: { cdnProvider: "r2" },
      })
      .then(() => {
        switchedCdnProviderToR2 = true;
      })
      .catch(() => undefined);
  }

  if (!dryRun && (migratedAssets > 0 || migratedUntracked > 0)) {
    invalidateStoreShellCache();
    invalidateLaptopsCache();
    invalidateBlogsCache();
  }

  return {
    ok: failed === 0,
    dryRun,
    migratedAssets,
    migratedUntracked,
    skippedMissingFiles,
    failed,
    bytesUploaded,
    savedBytes,
    switchedCdnProviderToR2,
    errors: errors.slice(0, 50),
    sampleUrls,
  };
}
