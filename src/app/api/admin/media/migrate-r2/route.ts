import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { ADMIN_ROLE_META } from "@/lib/admin-rbac";
import {
  getLocalMediaMigrationStats,
  migrateLocalMediaToR2,
} from "@/lib/media-migration";
import { enqueueJob } from "@/lib/job-queue";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const stats = await getLocalMediaMigrationStats();
  return NextResponse.json({ stats });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!ADMIN_ROLE_META[session.role].canEditSettings) {
    return NextResponse.json(
      { error: "Chỉ Chủ shop (OWNER) mới được chạy migrate ảnh lên Cloudflare R2." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const mode = body?.mode === "queue" ? "queue" : "sync";
  const dryRun = Boolean(body?.dryRun);
  const deleteLocalAfter = Boolean(body?.deleteLocalAfter);
  const limit =
    typeof body?.limit === "number" && body.limit > 0
      ? Math.min(500, Math.floor(body.limit))
      : 100;

  if (mode === "queue" && !dryRun) {
    const queued = await enqueueJob("media.migrate_r2", {
      limit,
      deleteLocalAfter,
    });
    return NextResponse.json({
      ok: true,
      queued: true,
      jobId: queued.jobId,
      queueMode: queued.mode,
    });
  }

  try {
    const result = await migrateLocalMediaToR2({
      limit,
      dryRun,
      deleteLocalAfter,
      switchCdnProvider: true,
    });
    const stats = await getLocalMediaMigrationStats();
    return NextResponse.json({ ok: result.ok, result, stats });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Migrate R2 thất bại" },
      { status: 400 }
    );
  }
}
