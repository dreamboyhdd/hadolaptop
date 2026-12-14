import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";
import { uploadImageToCdn } from "@/lib/cdn";
import { checkRateLimit } from "@/lib/rate-limit";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

export async function POST(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  if (!checkRateLimit(`customer_avatar:${session.sub}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Bạn thao tác quá nhanh. Vui lòng đợi ít giây rồi thử lại." },
      { status: 429 }
    );
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json(
      { error: "Không đọc được file ảnh." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Vui lòng chọn file ảnh." },
      { status: 400 }
    );
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Chỉ hỗ trợ định dạng ảnh JPG, PNG, WebP hoặc GIF." },
      { status: 400 }
    );
  }

  if (file.size > MAX_AVATAR_BYTES) {
    return NextResponse.json(
      { error: "Dung lượng ảnh đại diện tối đa 5MB." },
      { status: 400 }
    );
  }

  try {
    const setting = await prisma.siteSetting.findUnique({
      where: { id: "default" },
      select: { cdnProvider: true },
    });
    const uploaded = await uploadImageToCdn(file, setting?.cdnProvider);
    await prisma.customerUser.update({
      where: { id: session.sub },
      data: { avatarUrl: uploaded.url },
    });

    return NextResponse.json({ ok: true, avatarUrl: uploaded.url });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cập nhật ảnh đại diện thất bại." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  }

  await prisma.customerUser.update({
    where: { id: session.sub },
    data: { avatarUrl: null },
  });

  return NextResponse.json({ ok: true, avatarUrl: null });
}
