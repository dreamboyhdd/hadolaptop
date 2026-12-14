import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { deleteImageFromCdn } from "@/lib/cdn";
import { parseJsonSafe } from "@/lib/format";

function collectUrlsFromText(text: string, out: Set<string>) {
  if (!text) return;
  const imgRegex = /["'(](\/uploads\/[^"')\s]+|https?:\/\/[^"')\s]+)["')]/gi;
  let m: RegExpExecArray | null;
  while ((m = imgRegex.exec(text)) !== null) {
    if (m[1]) out.add(m[1].trim());
  }
}

async function findOrphanMediaAssets() {
  const [assets, laptops, blogs, slots, customers, reviews, tradeIns, chatMsgs] =
    await Promise.all([
      prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.laptopPost.findMany({
        select: { coverImageUrl: true, galleryImages: true, richDescription: true },
      }),
      prisma.blogPost.findMany({
        select: { coverImageUrl: true, content: true },
      }),
      prisma.imageSlot.findMany({ select: { imageUrl: true } }),
      prisma.customerUser.findMany({
        where: { avatarUrl: { not: null } },
        select: { avatarUrl: true },
      }),
      prisma.laptopReview.findMany({ select: { photoUrls: true } }),
      prisma.tradeInRequest.findMany({ select: { imageUrls: true } }),
      prisma.chatMessage.findMany({
        where: { imageUrl: { not: "" } },
        select: { imageUrl: true },
      }),
    ]);

  const usedUrls = new Set<string>();
  const addUrl = (u?: string | null) => {
    const clean = u?.trim();
    if (clean) usedUrls.add(clean);
  };

  for (const l of laptops) {
    addUrl(l.coverImageUrl);
    for (const g of parseJsonSafe<string[]>(l.galleryImages, [])) addUrl(g);
    collectUrlsFromText(l.richDescription, usedUrls);
  }
  for (const b of blogs) {
    addUrl(b.coverImageUrl);
    collectUrlsFromText(b.content, usedUrls);
  }
  for (const s of slots) addUrl(s.imageUrl);
  for (const c of customers) addUrl(c.avatarUrl);
  for (const r of reviews) {
    for (const p of parseJsonSafe<string[]>(r.photoUrls, [])) addUrl(p);
  }
  for (const t of tradeIns) {
    for (const img of parseJsonSafe<string[]>(t.imageUrls, [])) addUrl(img);
  }
  for (const m of chatMsgs) addUrl(m.imageUrl);

  const orphans = assets.filter((a) => !usedUrls.has(a.url));
  const orphanBytes = orphans.reduce((sum, a) => sum + (a.sizeBytes || 0), 0);

  return { totalAssets: assets.length, orphans, orphanBytes };
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { totalAssets, orphans, orphanBytes } = await findOrphanMediaAssets();
  return NextResponse.json({
    totalAssets,
    orphanCount: orphans.length,
    orphanBytes,
    orphans: orphans.map((o) => ({
      id: o.id,
      filename: o.filename,
      url: o.url,
      sizeBytes: o.sizeBytes,
      provider: o.provider,
    })),
  });
}

export async function DELETE() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { orphans, orphanBytes } = await findOrphanMediaAssets();
  if (orphans.length === 0) {
    return NextResponse.json({ ok: true, deletedCount: 0, freedBytes: 0 });
  }

  await Promise.all(
    orphans.map((o) => deleteImageFromCdn(o.key, o.provider).catch(() => undefined))
  );

  const res = await prisma.mediaAsset.deleteMany({
    where: { id: { in: orphans.map((o) => o.id) } },
  });

  return NextResponse.json({
    ok: true,
    deletedCount: res.count,
    freedBytes: orphanBytes,
  });
}
