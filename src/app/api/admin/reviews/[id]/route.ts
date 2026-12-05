import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeStringsDeep } from "@/lib/format";

const patchSchema = z.object({
  reviewerName: z.string().trim().min(2).max(80).optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  comment: z.string().trim().min(3).max(1000).optional(),
  createdAt: z.string().optional(),
  isApproved: z.boolean().optional(),
  isVerified: z.boolean().optional(),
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

  const clean = sanitizeStringsDeep(parsed.data);
  const updateData: {
    reviewerName?: string;
    rating?: number;
    comment?: string;
    createdAt?: Date;
    isApproved?: boolean;
    isVerified?: boolean;
  } = {
    ...(clean.reviewerName !== undefined ? { reviewerName: clean.reviewerName } : {}),
    ...(clean.rating !== undefined ? { rating: clean.rating } : {}),
    ...(clean.comment !== undefined ? { comment: clean.comment } : {}),
    ...(clean.isApproved !== undefined ? { isApproved: clean.isApproved } : {}),
    ...(clean.isVerified !== undefined ? { isVerified: clean.isVerified } : {}),
  };

  if (clean.createdAt) {
    const dt = new Date(clean.createdAt);
    if (!Number.isNaN(dt.getTime())) {
      updateData.createdAt = dt;
    }
  }

  const review = await prisma.laptopReview.update({
    where: { id },
    data: updateData,
    include: { laptop: { select: { title: true, slug: true } } },
  });
  return NextResponse.json({ review });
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
  await prisma.laptopReview.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
