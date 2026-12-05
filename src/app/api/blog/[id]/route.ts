import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeStringsDeep, slugifyVi, truncateSafe } from "@/lib/format";
import { stripHtmlAndBase64ToText } from "@/lib/html-content";

const patchSchema = z.object({
  title: z.string().trim().min(5).max(200).optional(),
  slug: z.string().trim().max(150).optional(),
  excerpt: z.string().trim().max(400).optional(),
  content: z.string().trim().min(20).optional(),
  coverImageUrl: z.string().trim().nullable().optional(),
  tags: z.string().trim().max(200).optional(),
  relatedLaptopIds: z.array(z.string()).optional(),
  metaTitle: z.string().trim().max(100).nullable().optional(),
  metaDescription: z.string().trim().max(220).nullable().optional(),
  published: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const data = sanitizeStringsDeep(parsed.data);
  const updateData: Record<string, unknown> = { ...data };
  if (data.relatedLaptopIds !== undefined) {
    updateData.relatedLaptopIds = JSON.stringify(data.relatedLaptopIds);
  }
  if (data.slug !== undefined) {
    const clean = slugifyVi(data.slug || data.title || "");
    if (clean) updateData.slug = clean;
  }
  if (data.content && !data.excerpt) {
    updateData.excerpt = truncateSafe(stripHtmlAndBase64ToText(data.content), 180);
  }

  const post = await prisma.blogPost.update({
    where: { id },
    data: updateData,
  });
  return NextResponse.json({ post });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  await prisma.blogPost.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
