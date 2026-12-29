"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CloudUpload,
  Cpu,
  RefreshCw,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

interface QueueSnapshot {
  mode: "redis" | "memory";
  workerStarted: boolean;
  active: number;
  ready: number;
  delayed: number;
  dead: number;
  stats: {
    enqueued: number;
    completed: number;
    retried: number;
    failed: number;
    lastProcessedAt: string | null;
    lastJobType: string | null;
    lastError: string | null;
  };
}

interface R2Stats {
  r2Configured: boolean;
  r2PublicUrl: string;
  totalAssets: number;
  localAssets: number;
  r2Assets: number;
  cloudinaryAssets: number;
  untrackedLocalRefs: number;
  currentCdnProvider: string;
}

interface AdminInfraCardProps {
  notify: (type: "ok" | "err", msg: string) => void;
  onMigrated?: () => void;
}

export function AdminInfraCard({ notify, onMigrated }: AdminInfraCardProps) {
  const [queue, setQueue] = useState<QueueSnapshot | null>(null);
  const [r2, setR2] = useState<R2Stats | null>(null);
  const [loading, setLoading] = useState(false);
  const [migrating, setMigrating] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/jobs", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setQueue(data.queue || null);
      setR2(data.r2 || null);
    } catch {
      // ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleMigrateR2 = async (mode: "sync" | "queue") => {
    setMigrating(true);
    try {
      const res = await fetch("/api/admin/media/migrate-r2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, limit: 100, deleteLocalAfter: false }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Migrate R2 thất bại");
        return;
      }
      if (data.queued) {
        notify(
          "ok",
          `Đã đưa tác vụ Migrate ảnh R2 vào hàng đợi nền (${data.queueMode.toUpperCase()})!`
        );
      } else if (data.result) {
        const total = data.result.migratedAssets + data.result.migratedUntracked;
        notify(
          "ok",
          `Đã chuyển ${total} ảnh lên Cloudflare R2 (tiết kiệm ${(data.result.savedBytes / 1024).toFixed(0)} KB).`
        );
        onMigrated?.();
      }
      await loadStatus();
    } catch {
      notify("err", "Lỗi kết nối khi migrate ảnh R2");
    } finally {
      setMigrating(false);
    }
  };

  const handleQueueAction = async (action: "retry_dead" | "clear_dead") => {
    try {
      const res = await fetch("/api/admin/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data.error || "Thao tác hàng đợi thất bại");
        return;
      }
      setQueue(data.queue || null);
      notify(
        "ok",
        action === "retry_dead"
          ? `Đã đưa ${data.retried || 0} job lỗi vào hàng đợi chạy lại.`
          : "Đã dọn sạch danh sách job lỗi."
      );
    } catch {
      notify("err", "Lỗi kết nối máy chủ");
    }
  };

  const pendingLocal = (r2?.localAssets || 0) + (r2?.untrackedLocalRefs || 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Cloudflare R2 Migration Panel */}
      <div className="hud-frame hud-chamfer p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b hairline-border pb-2.5">
          <div className="flex items-center gap-2">
            <CloudUpload className="h-4 w-4 text-[var(--cyan)]" />
            <h3 className="font-hud text-xs sm:text-sm font-bold uppercase text-[var(--text)]">
              Cloudflare R2 Media Migration
            </h3>
          </div>
          <button
            type="button"
            onClick={loadStatus}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 font-hud text-[11px] text-[var(--muted)] hover:text-[var(--cyan)]"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            Làm mới
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5">
            <div className="font-hud text-base font-extrabold text-[var(--teal)]">
              {r2?.r2Assets ?? "—"}
            </div>
            <div className="text-[11px] text-[var(--muted)]">Ảnh trên R2</div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5">
            <div className="font-hud text-base font-extrabold text-[var(--amber)]">
              {pendingLocal}
            </div>
            <div className="text-[11px] text-[var(--muted)]">Ảnh cũ Local</div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2.5">
            <div className="font-hud text-xs font-extrabold uppercase text-[var(--cyan)] pt-1">
              {r2?.currentCdnProvider || "—"}
            </div>
            <div className="text-[11px] text-[var(--muted)] mt-0.5">Provider</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {r2?.r2Configured ? (
            pendingLocal > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={migrating}
                  onClick={() => handleMigrateR2("queue")}
                  className="hud-btn-gold hud-chamfer-sm inline-flex items-center gap-1.5 px-3 py-1.5 font-hud text-[11px] font-bold uppercase disabled:opacity-60"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  {migrating ? "Đang gửi..." : `Chạy nền (${pendingLocal} ảnh)`}
                </button>
                <button
                  type="button"
                  disabled={migrating}
                  onClick={() => handleMigrateR2("sync")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-3 py-1.5 font-hud text-[11px] font-bold text-[var(--cyan)] hover:bg-cyan-500/20 disabled:opacity-60"
                >
                  Chạy trực tiếp
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--teal)]">
                <CheckCircle2 className="h-4 w-4" />
                Toàn bộ ảnh đã nằm trên Cloudflare R2 (WebP/AVIF đa cỡ).
              </span>
            )
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--amber)]">
              <AlertTriangle className="h-4 w-4" />
              Chưa cấu hình đầy đủ biến R2_* trong .env trên máy chủ này.
            </span>
          )}
        </div>
      </div>

      {/* Redis Job Queue Monitor */}
      <div className="hud-frame hud-chamfer p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b hairline-border pb-2.5">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[var(--amber)]" />
            <h3 className="font-hud text-xs sm:text-sm font-bold uppercase text-[var(--text)]">
              Redis Background Job Queue
            </h3>
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-hud text-[10px] font-bold uppercase ${
              queue?.mode === "redis"
                ? "badge-stock"
                : "border-amber-400/45 bg-amber-500/10 text-[var(--amber)]"
            }`}
          >
            {queue?.mode === "redis" ? "Redis Live" : "In-Memory"}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2">
            <div className="font-hud text-sm font-extrabold text-[var(--cyan)]">
              {queue?.ready ?? 0}
            </div>
            <div className="text-[10px] text-[var(--muted)]">Đang chờ</div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2">
            <div className="font-hud text-sm font-extrabold text-[var(--amber)]">
              {(queue?.active ?? 0) + (queue?.delayed ?? 0)}
            </div>
            <div className="text-[10px] text-[var(--muted)]">Chạy / Retry</div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2">
            <div className="font-hud text-sm font-extrabold text-[var(--teal)]">
              {queue?.stats.completed ?? 0}
            </div>
            <div className="text-[10px] text-[var(--muted)]">Hoàn tất</div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2">
            <div className="font-hud text-sm font-extrabold text-[var(--red)]">
              {queue?.dead ?? 0}
            </div>
            <div className="text-[10px] text-[var(--muted)]">Lỗi (Dead)</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--muted)]">
          <span>
            {queue?.stats.lastJobType
              ? `Job gần nhất: ${queue.stats.lastJobType}`
              : "Sẵn sàng xử lý đơn hàng, IndexNow, thông báo, email & R2."}
          </span>

          {(queue?.dead || 0) > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleQueueAction("retry_dead")}
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/12 px-2.5 py-1 font-hud text-[10.5px] font-bold text-[var(--cyan)]"
              >
                <RotateCcw className="h-3 w-3" />
                Chạy lại ({queue?.dead})
              </button>
              <button
                type="button"
                onClick={() => handleQueueAction("clear_dead")}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-400/45 bg-rose-500/10 px-2 py-1 font-hud text-[10.5px] font-bold text-[var(--red)]"
              >
                <Trash2 className="h-3 w-3" />
                Xóa
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
