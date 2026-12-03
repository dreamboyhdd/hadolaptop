import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

const flashSaleSchema = z.object({
  laptopId: z.string().min(1),
  flashSalePrice: z.union([z.coerce.number().int().min(0), z.null()]),
  flashSaleEndsAt: z.string().nullable().optional(),
});

export async function GET() {
  const now = new Date();
  const items = await prisma.laptopPost.findMany({
    where: {
      status: "AVAILABLE",
      flashSalePrice: { not: null },
      flashSaleEndsAt: { gt: now },
    },
    include: { category: true },
    orderBy: { flashSaleEndsAt: "asc" },
  });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = flashSaleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu Flash Sale không hợp lệ" }, { status: 400 });
  }

  const { laptopId, flashSalePrice, flashSaleEndsAt } = parsed.data;
  const laptop = await prisma.laptopPost.update({
    where: { id: laptopId },
    data: {
      flashSalePrice: flashSalePrice && flashSalePrice > 0 ? flashSalePrice : null,
      flashSaleEndsAt:
        flashSalePrice && flashSalePrice > 0 && flashSaleEndsAt
          ? new Date(flashSaleEndsAt)
          : null,
    },
    include: { category: true },
  });

  return NextResponse.json({ laptop });
}
