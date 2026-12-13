import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { syncAutoFlashSaleWindow } from "@/lib/auto-flash-sale";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization") || "";
  const session = await getAdminSession();

  if (cronSecret && authHeader !== `Bearer ${cronSecret}` && !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const force = req.nextUrl.searchParams.get("force") === "1" && Boolean(session);
  const result = await syncAutoFlashSaleWindow({ forceRotate: force });
  return NextResponse.json({ ok: true, ...result });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const forceRotate = Boolean(body?.forceRotate);
  const result = await syncAutoFlashSaleWindow({ forceRotate });
  return NextResponse.json({ ok: true, ...result });
}
