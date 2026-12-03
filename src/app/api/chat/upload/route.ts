import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { uploadImageToCdn } from "@/lib/cdn";
import { checkRateLimit } from "@/lib/rate-limit";

const MAX_CHAT_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  if (!checkRateLimit(`chat_upload:${ip}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Bạn gửi ảnh quá nhanh. Vui lòng đợi ít giây rồi thử lại." },
      { status: 429 }
    );
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json(
      { error: "Không đọc được file ảnh" },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Vui lòng chọn file ảnh" },
      { status: 400 }
    );
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Chỉ hỗ trợ định dạng ảnh JPG, PNG, WebP hoặc GIF" },
      { status: 400 }
    );
  }

  if (file.size > MAX_CHAT_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "Dung lượng ảnh tối đa 5MB" },
      { status: 400 }
    );
  }

  try {
    const setting = await prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { cdnProvider: true },
    });
    const uploaded = await uploadImageToCdn(file, setting?.cdnProvider);
    return NextResponse.json({ url: uploaded.url }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload ảnh thất bại" },
      { status: 400 }
    );
  }
}
