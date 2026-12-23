import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";
import { LAPTOP_SUMMARY_SELECT } from "@/lib/store-data";
import { parseJsonSafe } from "@/lib/format";

export async function GET(req: NextRequest) {
  const rawIds = req.nextUrl.searchParams.get("ids") || "";
  const queryIds = rawIds
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const session = await getCustomerSession();
  let mergedIds = [...queryIds];

  if (session) {
    const user = await prisma.customerUser.findUnique({
      where: { id: session.sub },
      select: { wishlistIds: true },
    });
    const dbIds = parseJsonSafe<string[]>(user?.wishlistIds, []).filter(
      (x) => typeof x === "string"
    );
    mergedIds = Array.from(new Set([...dbIds, ...queryIds]));

    if (
      mergedIds.length !== dbIds.length ||
      mergedIds.some((id, idx) => dbIds[idx] !== id)
    ) {
      await prisma.customerUser.update({
        where: { id: session.sub },
        data: { wishlistIds: JSON.stringify(mergedIds.slice(0, 60)) },
      });
    }
  }

  const finalIds = mergedIds.slice(0, 60);
  if (finalIds.length === 0) {
    return NextResponse.json({ ids: [], laptops: [] });
  }

  const rows = await prisma.laptopPost.findMany({
    where: {
      id: { in: finalIds },
      status: { not: "HIDDEN" },
    },
    select: LAPTOP_SUMMARY_SELECT,
  });

  const rowMap = new Map(rows.map((r) => [r.id, r]));
  const ordered = finalIds.map((id) => rowMap.get(id)).filter(Boolean);

  return NextResponse.json({
    ids: ordered.map((l) => l!.id),
    laptops: ordered,
  });
}

export async function POST(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ ok: true, guest: true });
  }

  const body = await req.json().catch(() => null);
  const ids = Array.isArray(body?.ids)
    ? body.ids
        .filter((x: unknown): x is string => typeof x === "string" && x.trim().length > 0)
        .slice(0, 60)
    : [];

  await prisma.customerUser.update({
    where: { id: session.sub },
    data: { wishlistIds: JSON.stringify(Array.from(new Set(ids))) },
  });

  return NextResponse.json({ ok: true, ids });
}
