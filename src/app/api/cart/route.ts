import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";
import { getUserCartItems } from "@/lib/cart";

const addOrMergeSchema = z.union([
  z.object({
    laptopId: z.string().min(1),
    quantity: z.number().int().min(1).max(10).optional().default(1),
  }),
  z.object({
    mergeItems: z
      .array(
        z.object({
          laptopId: z.string().min(1),
          quantity: z.number().int().min(1).max(10).default(1),
        })
      )
      .max(50),
  }),
]);

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const items = await getUserCartItems(session.sub);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = addOrMergeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu giỏ hàng không hợp lệ" }, { status: 400 });
  }

  const payload = parsed.data;
  const entries = "mergeItems" in payload ? payload.mergeItems : [payload];

  if (entries.length > 0) {
    const laptopIds = [...new Set(entries.map((e) => e.laptopId))];
    const validLaptops = await prisma.laptopPost.findMany({
      where: {
        id: { in: laptopIds },
        status: { notIn: ["HIDDEN", "SOLD"] },
      },
      select: { id: true },
    });
    const validIds = new Set(validLaptops.map((l) => l.id));

    for (const entry of entries) {
      if (!validIds.has(entry.laptopId)) continue;
      const existing = await prisma.cartItem.findUnique({
        where: {
          userId_laptopId: { userId: session.sub, laptopId: entry.laptopId },
        },
      });
      const nextQty = Math.min((existing?.quantity ?? 0) + entry.quantity, 10);
      await prisma.cartItem.upsert({
        where: {
          userId_laptopId: { userId: session.sub, laptopId: entry.laptopId },
        },
        update: { quantity: nextQty },
        create: {
          userId: session.sub,
          laptopId: entry.laptopId,
          quantity: Math.min(entry.quantity, 10),
        },
      });
    }
  }

  const items = await getUserCartItems(session.sub);
  return NextResponse.json({ items });
}

export async function DELETE() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  await prisma.cartItem.deleteMany({
    where: { userId: session.sub },
  });

  return NextResponse.json({ items: [] });
}
