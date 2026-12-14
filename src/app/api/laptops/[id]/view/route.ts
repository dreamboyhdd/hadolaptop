import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { extractClientIp, shouldIgnoreIpTracking } from "@/lib/visit-analytics";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ipAddress = extractClientIp(req);
  if (await shouldIgnoreIpTracking(ipAddress)) {
    return NextResponse.json({ ok: true, skipped: "ignored_ip" });
  }

  const { id } = await context.params;
  await prisma.laptopPost
    .update({
      where: { id },
      data: { views: { increment: 1 } },
    })
    .catch(() => undefined);

  return NextResponse.json({ ok: true });
}
