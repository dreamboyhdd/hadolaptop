import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { isWebPushConfigured, sendWebPushToRole } from "@/lib/web-push";

const sendSchema = z.object({
  role: z.enum(["ADMIN", "CUSTOMER", "ALL"]).default("CUSTOMER"),
  title: z.string().trim().min(2).max(120),
  body: z.string().trim().min(2).max(300),
  url: z.string().trim().max(300).optional(),
});

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isWebPushConfigured()) {
    return NextResponse.json(
      { error: "Chưa cấu hình NEXT_PUBLIC_VAPID_PUBLIC_KEY và VAPID_PRIVATE_KEY trong .env" },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Nội dung thông báo không hợp lệ" },
      { status: 400 }
    );
  }

  const result = await sendWebPushToRole(parsed.data.role, {
    title: parsed.data.title,
    body: parsed.data.body,
    url: parsed.data.url || "/",
  });

  return NextResponse.json({ ok: true, ...result });
}
