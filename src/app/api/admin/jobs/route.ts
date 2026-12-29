import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { ADMIN_ROLE_META } from "@/lib/admin-rbac";
import {
  clearDeadLetterJobs,
  getJobQueueSnapshot,
  retryDeadLetterJobs,
} from "@/lib/job-queue";
import { getLocalMediaMigrationStats } from "@/lib/media-migration";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [queue, r2] = await Promise.all([
    getJobQueueSnapshot(),
    getLocalMediaMigrationStats(),
  ]);

  return NextResponse.json({ queue, r2 });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!ADMIN_ROLE_META[session.role].canEditSettings) {
    return NextResponse.json(
      { error: "Chỉ Chủ shop (OWNER) mới được thao tác hàng đợi nền." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const action = String(body?.action || "");

  if (action === "retry_dead") {
    const retried = await retryDeadLetterJobs();
    const queue = await getJobQueueSnapshot();
    return NextResponse.json({ ok: true, retried, queue });
  }

  if (action === "clear_dead") {
    await clearDeadLetterJobs();
    const queue = await getJobQueueSnapshot();
    return NextResponse.json({ ok: true, queue });
  }

  return NextResponse.json({ error: "Hành động không hợp lệ" }, { status: 400 });
}
