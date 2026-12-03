import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";
import { getUserCartItems } from "@/lib/cart";

const updateQtySchema = z.object({
  delta: z.number().int().min(-10).max(10).optional(),
  quantity: z.number().int().min(0).max(10).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ laptopId: string }> }
) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { laptopId } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = updateQtySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Số lượng không hợp lệ" }, { status: 400 });
  }

  const existing = await prisma.cartItem.findUnique({
    where: {
      userId_laptopId: { userId: session.sub, laptopId },
    },
  });

  if (!existing) {
    const items = await getUserCartItems(session.sub);
    return NextResponse.json({ items });
  }

  const nextQty =
    parsed.data.quantity !== undefined
      ? parsed.data.quantity
      : existing.quantity + (parsed.data.delta ?? 0);

  if (nextQty <= 0) {
    await prisma.cartItem.delete({
      where: { id: existing.id },
    });
  } else {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: Math.min(nextQty, 10) },
    });
  }

  const items = await getUserCartItems(session.sub);
  return NextResponse.json({ items });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ laptopId: string }> }
) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { laptopId } = await context.params;
  await prisma.cartItem.deleteMany({
    where: { userId: session.sub, laptopId },
  });

  const items = await getUserCartItems(session.sub);
  return NextResponse.json({ items });
}
