import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export type CdnProviderType = "local" | "r2" | "cloudinary";

export interface UploadResult {
  url: string;
  key: string;
  filename: string;
  provider: CdnProviderType;
  mimeType: string;
  sizeBytes: number;
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8MB

function getExtension(filename: string, mimeType: string): string {
  const extFromName = path.extname(filename).toLowerCase().replace(/[^a-z0-9.]/g, "");
  if (extFromName && extFromName.length <= 6) return extFromName;
  switch (mimeType) {
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    case "image/avif":
      return ".avif";
    case "image/gif":
      return ".gif";
    default:
      return ".jpg";
  }
}

export function resolveCdnProvider(preferred?: string | null): CdnProviderType {
  const raw = (preferred || process.env.CDN_PROVIDER || "local").toLowerCase();
  if (raw === "r2" && process.env.R2_ACCESS_KEY_ID && process.env.R2_BUCKET_NAME) {
    return "r2";
  }
  if (raw === "cloudinary" && process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
    return "cloudinary";
  }
  return "local";
}

function slugifyFileBase(filename: string): string {
  const base = path.basename(filename, path.extname(filename));
  const normalized = base
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return normalized || "img";
}

function buildUniqueMediaFilename(
  originalName: string,
  mimeType: string
): { uniqueBase: string; uniqueName: string; folder: string } {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mi = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  const rand = crypto.randomUUID().replace(/-/g, "").slice(0, 6);
  const baseSlug = slugifyFileBase(originalName);
  const ext = getExtension(originalName, mimeType);
  const uniqueBase = `${baseSlug}-${yyyy}${mm}${dd}-${hh}${mi}${ss}-${rand}`;
  return {
    uniqueBase,
    uniqueName: `${uniqueBase}${ext}`,
    folder: `${yyyy}-${mm}`,
  };
}

export async function compressBufferToWebp(
  rawBuffer: Buffer,
  mimeType: string,
  originalName: string,
  options?: { force?: boolean }
): Promise<{ buffer: Buffer; mimeType: string; filename: string; converted: boolean }> {
  const force = options?.force ?? false;
  if (
    force ||
    mimeType === "image/jpeg" ||
    mimeType === "image/jpg" ||
    mimeType === "image/png" ||
    mimeType === "image/webp"
  ) {
    try {
      const sharpMod = await import("sharp");
      const sharpFn = sharpMod.default;
      const webpBuffer = await sharpFn(rawBuffer)
        .rotate()
        .resize({
          width: 1920,
          height: 1920,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 82 })
        .toBuffer();

      if (
        webpBuffer.length > 0 &&
        (force || mimeType !== "image/webp" || webpBuffer.length < rawBuffer.length)
      ) {
        return {
          buffer: webpBuffer,
          mimeType: "image/webp",
          filename: `${path.basename(originalName, path.extname(originalName)) || "img"}.webp`,
          converted: true,
        };
      }
    } catch (err) {
      if (force) {
        throw err instanceof Error
          ? err
          : new Error("Không thể nén ảnh sang WebP bằng sharp.");
      }
      // Fallback an toàn về ảnh gốc nếu sharp không xử lý được định dạng đặc biệt
    }
  }
  return {
    buffer: rawBuffer,
    mimeType,
    filename: originalName,
    converted: false,
  };
}

export async function uploadBufferToCdn(
  finalBuffer: Buffer,
  finalOriginalName: string,
  finalMimeType: string,
  preferredProvider?: string | null
): Promise<UploadResult> {
  const provider = resolveCdnProvider(preferredProvider);

  const { uniqueBase, uniqueName, folder } = buildUniqueMediaFilename(
    finalOriginalName,
    finalMimeType
  );
  const objectKey = `laptops/${folder}/${uniqueName}`;

  if (provider === "r2") {
    const accountId = process.env.R2_ACCOUNT_ID!;
    const bucket = process.env.R2_BUCKET_NAME!;
    const publicBase = (process.env.R2_PUBLIC_URL || "").replace(/\/+$/, "");
    if (!accountId || !publicBase) {
      throw new Error("Thiếu cấu hình R2_ACCOUNT_ID hoặc R2_PUBLIC_URL.");
    }

    const client = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    });

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        Body: finalBuffer,
        ContentType: finalMimeType,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );

    return {
      url: `${publicBase}/${objectKey}`,
      key: objectKey,
      filename: uniqueName,
      provider: "r2",
      mimeType: finalMimeType,
      sizeBytes: finalBuffer.length,
    };
  }

  if (provider === "cloudinary") {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
    const apiKey = process.env.CLOUDINARY_API_KEY!;
    const apiSecret = process.env.CLOUDINARY_API_SECRET!;
    const uploadFolder = process.env.CLOUDINARY_UPLOAD_FOLDER || "laptop-store";
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${uploadFolder}&public_id=${uniqueBase}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const formData = new FormData();
    formData.append("file", new Blob([new Uint8Array(finalBuffer)], { type: finalMimeType }), uniqueName);
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("folder", uploadFolder);
    formData.append("public_id", uniqueBase);
    formData.append("signature", signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Cloudinary upload failed: ${errText}`);
    }
    const data = (await res.json()) as { secure_url: string; public_id: string };
    // Chèn f_auto,q_auto để CDN Cloudinary tự nén ảnh tối ưu cho mobile
    const optimizedUrl = data.secure_url.replace("/upload/", "/upload/f_auto,q_auto/");
    return {
      url: optimizedUrl,
      key: data.public_id,
      filename: uniqueName,
      provider: "cloudinary",
      mimeType: finalMimeType,
      sizeBytes: finalBuffer.length,
    };
  }

  // Local fallback storage (phục vụ ngay lập tức khi dev/self-host)
  const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
  await fs.mkdir(uploadDir, { recursive: true });
  const diskPath = path.join(uploadDir, uniqueName);
  await fs.writeFile(diskPath, finalBuffer);

  return {
    url: `/uploads/${folder}/${uniqueName}`,
    key: `${folder}/${uniqueName}`,
    filename: uniqueName,
    provider: "local",
    mimeType: finalMimeType,
    sizeBytes: finalBuffer.length,
  };
}

export async function readImageBufferFromAsset(asset: {
  url: string;
  key: string;
  provider: string;
}): Promise<Buffer> {
  if (asset.provider === "local") {
    const safeRel = path.normalize(asset.key).replace(/^(\.\.[/\\])+/, "");
    const target = path.join(process.cwd(), "public", "uploads", safeRel);
    try {
      return await fs.readFile(target);
    } catch {
      if (asset.url.startsWith("/")) {
        const altTarget = path.join(process.cwd(), "public", asset.url.replace(/^\/+/, ""));
        return await fs.readFile(altTarget);
      }
      throw new Error(`Không tìm thấy file ảnh trên ổ đĩa: ${asset.key}`);
    }
  }

  if (!/^https?:\/\//i.test(asset.url)) {
    throw new Error(`URL ảnh không hợp lệ để tải về nén: ${asset.url}`);
  }
  const res = await fetch(asset.url);
  if (!res.ok) {
    throw new Error(`Không tải được ảnh từ CDN (HTTP ${res.status})`);
  }
  return Buffer.from(await res.arrayBuffer());
}

export async function uploadImageToCdn(
  file: File,
  preferredProvider?: string | null
): Promise<UploadResult> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Định dạng ảnh không hợp lệ. Chỉ hỗ trợ JPG, PNG, WebP, AVIF, GIF.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Dung lượng ảnh vượt quá giới hạn 8MB.");
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const compressed = await compressBufferToWebp(rawBuffer, file.type, file.name, {
    force: false,
  });

  return uploadBufferToCdn(
    compressed.buffer,
    compressed.filename,
    compressed.mimeType,
    preferredProvider
  );
}

export async function deleteImageFromCdn(key: string, provider: string): Promise<void> {
  if (provider === "local") {
    const safeRel = path.normalize(key).replace(/^(\.\.[/\\])+/, "");
    const target = path.join(process.cwd(), "public", "uploads", safeRel);
    await fs.unlink(target).catch(() => undefined);
    return;
  }

  if (provider === "r2" && process.env.R2_ACCOUNT_ID && process.env.R2_BUCKET_NAME) {
    const client = new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || "",
      },
    });
    await client
      .send(
        new DeleteObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME,
          Key: key,
        })
      )
      .catch(() => undefined);
  }
}
