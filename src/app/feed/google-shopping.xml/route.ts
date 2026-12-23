import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toAbsoluteUrl } from "@/lib/seo";
import { resolvePublicSiteUrl } from "@/lib/seo-server";
import { parseJsonSafe } from "@/lib/format";
import { ensureAutoFlashSaleSynced } from "@/lib/auto-flash-sale";
import { DEFAULT_BRAND } from "@/lib/brand-defaults";

export const dynamic = "force-dynamic";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  await ensureAutoFlashSaleSynced().catch(() => null);

  const [setting, laptops] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { id: "default" } }),
    prisma.laptopPost.findMany({
      where: { status: { in: ["AVAILABLE", "PREORDER"] } },
      include: { category: { select: { name: true } } },
      orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
    }),
  ]);

  const siteUrl = await resolvePublicSiteUrl(setting?.siteUrl);
  const storeName = setting?.storeName || DEFAULT_BRAND.storeName;
  const storeDesc = setting?.tagline || DEFAULT_BRAND.tagline;
  const now = new Date();

  const itemsXml = laptops
    .map((l) => {
      const link = `${siteUrl}/laptop/${l.slug}`;
      const imageLink =
        toAbsoluteUrl(l.coverImageUrl, siteUrl) ||
        `${siteUrl}/defaults/hero-banner.png`;
      const gallery = parseJsonSafe<string[]>(l.galleryImages, [])
        .map((u) => toAbsoluteUrl(u, siteUrl))
        .filter((u): u is string => Boolean(u) && u !== imageLink)
        .slice(0, 5);

      const condition = /(mới\s*100%|new\s*seal|brand\s*new)/i.test(l.condition)
        ? "new"
        : "used";
      const availability = l.status === "PREORDER" ? "preorder" : "in_stock";

      const isFlashSale =
        l.flashSalePrice != null &&
        l.flashSalePrice > 0 &&
        l.flashSalePrice < l.price &&
        l.flashSaleEndsAt != null &&
        l.flashSaleEndsAt > now;

      const description = [
        l.shortSummary || l.title,
        `Cấu hình: ${l.cpu} | RAM ${l.ram} | SSD ${l.ssd} | GPU ${l.gpu} | Màn hình ${l.screen}.`,
        `Tình trạng: ${l.condition}. Bảo hành: ${l.warranty}.`,
      ]
        .filter(Boolean)
        .join(" ")
        .slice(0, 4500);

      return `    <item>
      <g:id>${escapeXml(l.id)}</g:id>
      <g:title>${escapeXml(l.title.slice(0, 150))}</g:title>
      <g:description>${escapeXml(description)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(imageLink)}</g:image_link>
${gallery
  .map((gUrl) => `      <g:additional_image_link>${escapeXml(gUrl)}</g:additional_image_link>`)
  .join("\n")}
      <g:condition>${condition}</g:condition>
      <g:availability>${availability}</g:availability>
      <g:price>${l.price} VND</g:price>
${
  isFlashSale && l.flashSaleEndsAt
    ? `      <g:sale_price>${l.flashSalePrice} VND</g:sale_price>\n      <g:sale_price_effective_date>${now.toISOString()}/${l.flashSaleEndsAt.toISOString()}</g:sale_price_effective_date>`
    : ""
}
      <g:brand>${escapeXml(l.brand)}</g:brand>
      <g:mpn>${escapeXml(l.modelCode.trim() || l.id)}</g:mpn>
      <g:google_product_category>328</g:google_product_category>
      <g:product_type>${escapeXml(l.category.name)}</g:product_type>
      <g:shipping>
        <g:country>VN</g:country>
        <g:service>Giao hàng nội thành</g:service>
        <g:price>0 VND</g:price>
      </g:shipping>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(storeName)} — Google Shopping Feed</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(storeDesc)}</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
    },
  });
}
