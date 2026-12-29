import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { checkRateLimitAsync } from "@/lib/rate-limit";
import { sanitizeStringsDeep } from "@/lib/format";
import { getClientIp, verifyTurnstileToken } from "@/lib/turnstile";

const reviewSchema = z.object({
  laptopId: z.string().min(1),
  reviewerName: z.string().trim().min(2, "Vui lòng nhập tên").max(80),
  orderCode: z.string().trim().max(40).optional().default(""),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  comment: z.string().trim().min(5, "Vui lòng nhập nhận xét (tối thiểu 5 ký tự)").max(1000),
  photoUrls: z.array(z.string()).max(4).optional().default([]),
  websiteTrap: z.string().optional(),
  turnstileToken: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const laptopId = searchParams.get("laptopId")?.trim();
  const includeAll = searchParams.get("all") === "1";

  if (includeAll) {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const reviews = await prisma.laptopReview.findMany({
      include: {
        laptop: { select: { title: true, slug: true, coverImageUrl: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ reviews });
  }

  if (!laptopId) {
    return NextResponse.json({ reviews: [], averageRating: 0, total: 0 });
  }

  const reviews = await prisma.laptopReview.findMany({
    where: { laptopId, isApproved: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const total = reviews.length;
  const averageRating =
    total > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1)
        )
      : 0;

  return NextResponse.json({ reviews, averageRating, total });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await checkRateLimitAsync(`review:${ip}`, 8, 10 * 60 * 1000))) {
    return NextResponse.json(
      { error: "Bạn gửi đánh giá quá nhanh. Vui lòng đợi ít phút." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Nội dung đánh giá không hợp lệ" },
      { status: 400 }
    );
  }

  if (parsed.data.websiteTrap && parsed.data.websiteTrap.trim() !== "") {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ" }, { status: 400 });
  }

  const turnstile = await verifyTurnstileToken({
    token: parsed.data.turnstileToken,
    expectedAction: "review",
    clientIp: ip,
  });
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error || "Xác minh bảo mật thất bại." },
      { status: 403 }
    );
  }

  const data = sanitizeStringsDeep(parsed.data);
  const customer = await getCustomerSession();
  const cleanCode = data.orderCode.replace(/^#/, "").toUpperCase();

  let isVerified = false;
  if (cleanCode) {
    const matchingOrder = await prisma.order.findFirst({
      where: {
        orderCode: cleanCode,
        status: { in: ["CONFIRMED", "SHIPPING", "COMPLETED"] },
      },
      select: { id: true },
    });
    isVerified = Boolean(matchingOrder);
  } else if (customer) {
    const userOrder = await prisma.order.findFirst({
      where: {
        userId: customer.sub,
        status: { in: ["CONFIRMED", "SHIPPING", "COMPLETED"] },
        items: { some: { laptopId: data.laptopId } },
      },
      select: { id: true },
    });
    isVerified = Boolean(userOrder);
  }

  const review = await prisma.laptopReview.create({
    data: {
      laptopId: data.laptopId,
      userId: customer?.sub || null,
      orderCode: cleanCode,
      reviewerName: data.reviewerName,
      rating: data.rating,
      comment: data.comment,
      photoUrls: JSON.stringify(data.photoUrls),
      isVerified,
      isApproved: true,
    },
  });

  return NextResponse.json({ review }, { status: 201 });
}
