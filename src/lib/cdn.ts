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
  variants?: {
    smWebp?: string;
    mdWebp?: string;
    avif?: string;
  };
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

async function generateResponsiveVariants(
  rawBuffer: Buffer,
  mimeType: string
): Promise<Array<{ suffix: string; contentType: string; buffer: Buffer }>> {
  if (mimeType === "image/gif") return [];
  try {
    const sharpMod = await import("sharp");
    const sharpFn = sharpMod.default;
    const meta = await sharpFn(rawBuffer).metadata();
    const width = meta.width || 0;
    const tasks: Array<Promise<{ suffix: string; contentType: string; buffer: Buffer } | null>> = [];

    // 480w mobile/card WebP thumbnail
    if (width > 520) {
      tasks.push(
        sharpFn(rawBuffer)
          .rotate()
          .resize({ width: 480, withoutEnlargement: true })
          .webp({ quality: 78 })
          .toBuffer()
          .then((buffer) => ({ suffix: "-480w.webp", contentType: "image/webp", buffer }))
          .catch(() => null)
      );
    }

    // 960w tablet/grid WebP variant
    if (width > 1020) {
      tasks.push(
        sharpFn(rawBuffer)
          .rotate()
          .resize({ width: 960, withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer()
          .then((buffer) => ({ suffix: "-960w.webp", contentType: "image/webp", buffer }))
          .catch(() => null)
      );
    }

    // Modern AVIF full-size variant (30-45% smaller than WebP on Chrome/Safari/Firefox)
    tasks.push(
      sharpFn(rawBuffer)
        .rotate()
        .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .avif({ quality: 58, effort: 4 })
        .toBuffer()
        .then((buffer) => ({ suffix: ".avif", contentType: "image/avif", buffer }))
        .catch(() => null)
    );

    const results = await Promise.all(tasks);
    return results.filter(
      (item): item is { suffix: string; contentType: string; buffer: Buffer } =>
        Boolean(item && item.buffer.length > 0)
    );
  } catch {
    return [];
  }
}

export async function uploadBufferToCdn(
  finalBuffer: Buffer,
  finalOriginalName: string,
  finalMimeType: string,
  preferredProvider?: string | null,
  rawBufferForVariants?: Buffer
): Promise<UploadResult> {
  const provider = resolveCdnProvider(preferredProvider);

  const { uniqueBase, uniqueName, folder } = buildUniqueMediaFilename(
    finalOriginalName,
    finalMimeType
  );
  const objectKey = `laptops/${folder}/${uniqueName}`;
  const sourceForVariants = rawBufferForVariants || finalBuffer;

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

    const variants = await generateResponsiveVariants(sourceForVariants, finalMimeType);
    const variantUrls: UploadResult["variants"] = {};

    await Promise.all([
      client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: objectKey,
          Body: finalBuffer,
          ContentType: finalMimeType,
          CacheControl: "public, max-age=31536000, immutable",
        })
      ),
      ...variants.map(async (v) => {
        const vKey = `laptops/${folder}/${uniqueBase}${v.suffix}`;
        await client.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: vKey,
            Body: v.buffer,
            ContentType: v.contentType,
            CacheControl: "public, max-age=31536000, immutable",
          })
        );
        const vUrl = `${publicBase}/${vKey}`;
        if (v.suffix === "-480w.webp") variantUrls.smWebp = vUrl;
        if (v.suffix === "-960w.webp") variantUrls.mdWebp = vUrl;
        if (v.suffix === ".avif") variantUrls.avif = vUrl;
      }),
    ]);

    return {
      url: `${publicBase}/${objectKey}`,
      key: objectKey,
      filename: uniqueName,
      provider: "r2",
      mimeType: finalMimeType,
      sizeBytes: finalBuffer.length,
      variants: Object.keys(variantUrls).length > 0 ? variantUrls : undefined,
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

  // Local fallback storage (phục vụ ngay lập tức khi dev/self-host + sinh thêm biến thể WebP/AVIF đa cỡ)
  const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
  await fs.mkdir(uploadDir, { recursive: true });
  const diskPath = path.join(uploadDir, uniqueName);
  const variants = await generateResponsiveVariants(sourceForVariants, finalMimeType);
  const variantUrls: UploadResult["variants"] = {};

  await Promise.all([
    fs.writeFile(diskPath, finalBuffer),
    ...variants.map(async (v) => {
      const vName = `${uniqueBase}${v.suffix}`;
      await fs.writeFile(path.join(uploadDir, vName), v.buffer);
      const vUrl = `/uploads/${folder}/${vName}`;
      if (v.suffix === "-480w.webp") variantUrls.smWebp = vUrl;
      if (v.suffix === "-960w.webp") variantUrls.mdWebp = vUrl;
      if (v.suffix === ".avif") variantUrls.avif = vUrl;
    }),
  ]);

  return {
    url: `/uploads/${folder}/${uniqueName}`,
    key: `${folder}/${uniqueName}`,
    filename: uniqueName,
    provider: "local",
    mimeType: finalMimeType,
    sizeBytes: finalBuffer.length,
    variants: Object.keys(variantUrls).length > 0 ? variantUrls : undefined,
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
    preferredProvider,
    rawBuffer
  );
}

export async function deleteImageFromCdn(key: string, provider: string): Promise<void> {
  const baseNoExt = key.replace(/\.[^/.]+$/, "");
  const sidecarKeys = [
    key,
    `${baseNoExt}-480w.webp`,
    `${baseNoExt}-960w.webp`,
    `${baseNoExt}.avif`,
  ];

  if (provider === "local") {
    await Promise.all(
      sidecarKeys.map((k) => {
        const safeRel = path.normalize(k).replace(/^(\.\.[/\\])+/, "");
        const target = path.join(process.cwd(), "public", "uploads", safeRel);
        return fs.unlink(target).catch(() => undefined);
      })
    );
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
    await Promise.all(
      sidecarKeys.map((k) =>
        client
          .send(
            new DeleteObjectCommand({
              Bucket: process.env.R2_BUCKET_NAME,
              Key: k,
            })
          )
          .catch(() => undefined)
      )
    );
  }
}
