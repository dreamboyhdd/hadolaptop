import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { uploadImageToCdn } from "@/lib/cdn";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [assets, slots] = await Promise.all([
    prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.imageSlot.findMany({ orderBy: { slotKey: "asc" } }),
  ]);

  return NextResponse.json({ assets, slots });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Không đọc được dữ liệu upload" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Vui lòng chọn file ảnh" }, { status: 400 });
  }

  const altText = String(formData.get("altText") || "");
  const slotKey = String(formData.get("slotKey") || "").trim();

  const setting = await prisma.siteSetting.findUnique({ where: { id: "default" } });

  try {
    const uploaded = await uploadImageToCdn(file, setting?.cdnProvider);
    const asset = await prisma.mediaAsset.create({
      data: {
        filename: uploaded.filename,
        url: uploaded.url,
        key: uploaded.key,
        provider: uploaded.provider,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        altText: altText || file.name,
      },
    });

    if (slotKey) {
      await prisma.imageSlot.updateMany({
        where: { slotKey },
        data: { imageUrl: uploaded.url },
      });
    }

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload ảnh thất bại" },
      { status: 400 }
    );
  }
}
