import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  await prisma.laptopPost
    .update({
      where: { id },
      data: { views: { increment: 1 } },
    })
    .catch(() => undefined);

  return NextResponse.json({ ok: true });
}
