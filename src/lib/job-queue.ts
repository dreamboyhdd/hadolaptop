import crypto from "crypto";
import { getRedisClient } from "./redis";
import { prisma } from "./prisma";
import {
  sendChatNotification,
  sendPhoneNotification,
  sendShopAlertNotification,
  syncOrderToGoogleSheets,
} from "./integrations";
import { sendWebPushToRole } from "./web-push";
import { pingIndexNow } from "./indexnow";
import { migrateLocalMediaToR2 } from "./media-migration";
import { sendStockAlertQuoteEmail } from "./mailer";
import { renderEmailTemplateText } from "./email-templates";
import { formatVnd } from "./format";

export interface JobPayloadMap {
  "order.post_process": {
    orderId: string;
  };
  "seo.ping_indexnow": {
    paths: string[];
    siteUrl?: string | null;
  };
  "shop.alert": {
    title: string;
    lines: string[];
    pushBody?: string;
    pushUrl?: string;
  };
  "chat.notify_admin": {
    customerName: string;
    customerPhone?: string;
    laptopTitle?: string;
    messageText: string;
  };
  "push.broadcast": {
    role?: "ADMIN" | "CUSTOMER" | "ALL";
    title: string;
    body: string;
    url?: string;
  };
  "email.stock_alert_broadcast": {
    alertType: "ALL" | "PRICE_DROP" | "BACK_IN_STOCK" | "NEW_LAPTOP" | "FLASH_SALE";
    onlyOpen: boolean;
    subject: string;
    bodyTemplate: string;
    productTitle: string;
    quotedPrice: number | null;
    productSlug: string;
  };
  "media.migrate_r2": {
    limit?: number;
    deleteLocalAfter?: boolean;
  };
}

export type JobType = keyof JobPayloadMap;

export interface QueuedJob<T extends JobType = JobType> {
  id: string;
  type: T;
  payload: JobPayloadMap[T];
  attempt: number;
  maxAttempts: number;
  createdAt: string;
  lastError?: string;
  failedAt?: string;
}

const KEY_READY = "hadolaptop:jobs:ready";
const KEY_DELAYED = "hadolaptop:jobs:delayed";
const KEY_DEAD = "hadolaptop:jobs:dead";
const KEY_STATS = "hadolaptop:jobs:stats";

const MAX_CONCURRENCY = 2;
const POLL_INTERVAL_MS = 1000;
const BACKOFF_MS = [5_000, 30_000, 120_000];
const MAX_DEAD_LETTER = 50;

type GlobalQueueState = {
  __tbJobWorkerStarted?: boolean;
  __tbJobWorkerTimer?: NodeJS.Timeout | null;
  __tbJobActiveCount?: number;
  __tbJobWorkerStartedAt?: string;
  __tbJobLastTickAt?: string;
  __tbJobMemoryStats?: {
    enqueued: number;
    completed: number;
    retried: number;
    failed: number;
    lastProcessedAt: string | null;
    lastJobType: string | null;
    lastError: string | null;
  };
  __tbJobMemoryDead?: QueuedJob[];
};

const g = globalThis as unknown as GlobalQueueState;

function getMemoryStats() {
  if (!g.__tbJobMemoryStats) {
    g.__tbJobMemoryStats = {
      enqueued: 0,
      completed: 0,
      retried: 0,
      failed: 0,
      lastProcessedAt: null,
      lastJobType: null,
      lastError: null,
    };
  }
  return g.__tbJobMemoryStats;
}

function getMemoryDead(): QueuedJob[] {
  if (!g.__tbJobMemoryDead) {
    g.__tbJobMemoryDead = [];
  }
  return g.__tbJobMemoryDead;
}

async function runJobHandler<T extends JobType>(
  type: T,
  payload: JobPayloadMap[T]
): Promise<void> {
  switch (type) {
    case "order.post_process": {
      const p = payload as JobPayloadMap["order.post_process"];
      const [order, setting] = await Promise.all([
        prisma.order.findUnique({
          where: { id: p.orderId },
          include: { items: true },
        }),
        prisma.siteSetting.findUnique({ where: { id: "default" } }),
      ]);
      if (!order) return;

      const needSheets = order.sheetsStatus !== "SENT";
      const needNotify = order.notifyStatus !== "SENT";

      const [sheetsRes, notifyRes] = await Promise.all([
        needSheets
          ? syncOrderToGoogleSheets(order, setting)
          : Promise.resolve({ status: "SENT" as const, error: undefined }),
        needNotify
          ? sendPhoneNotification(order, setting)
          : Promise.resolve({ status: "SENT" as const, error: undefined }),
        needNotify
          ? sendWebPushToRole("ADMIN", {
              title: `Đơn hàng mới #${order.orderCode}`,
              body: `${order.customerName} (${order.customerPhone}) — ${new Intl.NumberFormat("vi-VN").format(order.totalAmount)}đ`,
              url: "/admin",
            }).catch(() => undefined)
          : Promise.resolve(undefined),
      ]);

      await prisma.order.update({
        where: { id: order.id },
        data: {
          ...(needSheets
            ? { sheetsStatus: sheetsRes.status, sheetsError: sheetsRes.error || null }
            : {}),
          ...(needNotify
            ? { notifyStatus: notifyRes.status, notifyError: notifyRes.error || null }
            : {}),
        },
      });

      const failedErrors: string[] = [];
      if (needSheets && sheetsRes.status === "FAILED") {
        failedErrors.push(`Sheets: ${sheetsRes.error || "failed"}`);
      }
      if (needNotify && notifyRes.status === "FAILED") {
        failedErrors.push(`Notify: ${notifyRes.error || "failed"}`);
      }
      if (failedErrors.length > 0) {
        throw new Error(failedErrors.join(" | "));
      }
      return;
    }

    case "seo.ping_indexnow": {
      const p = payload as JobPayloadMap["seo.ping_indexnow"];
      const res = await pingIndexNow(p.paths, p.siteUrl);
      if (!res.ok && !res.skipped) {
        throw new Error(res.error || "IndexNow ping failed");
      }
      return;
    }

    case "shop.alert": {
      const p = payload as JobPayloadMap["shop.alert"];
      const setting = await prisma.siteSetting.findUnique({
        where: { id: "default" },
      });
      await Promise.all([
        sendShopAlertNotification(p.title, p.lines, setting),
        p.pushBody
          ? sendWebPushToRole("ADMIN", {
              title: p.title,
              body: p.pushBody,
              url: p.pushUrl || "/admin",
            }).catch(() => undefined)
          : Promise.resolve(undefined),
      ]);
      return;
    }

    case "chat.notify_admin": {
      const p = payload as JobPayloadMap["chat.notify_admin"];
      const setting = await prisma.siteSetting.findUnique({
        where: { id: "default" },
      });
      await Promise.all([
        sendChatNotification(p, setting),
        sendWebPushToRole("ADMIN", {
          title: `Tin nhắn mới từ ${p.customerName || "Khách hàng"}`,
          body: p.messageText.slice(0, 140),
          url: "/admin?tab=chat",
        }).catch(() => undefined),
      ]);
      return;
    }

    case "push.broadcast": {
      const p = payload as JobPayloadMap["push.broadcast"];
      await sendWebPushToRole(p.role || "ADMIN", {
        title: p.title,
        body: p.body,
        url: p.url || "/",
      });
      return;
    }

    case "email.stock_alert_broadcast": {
      const p = payload as JobPayloadMap["email.stock_alert_broadcast"];
      const [alerts, setting] = await Promise.all([
        prisma.stockAlert.findMany({
          where: {
            customerEmail: { not: "" },
            notifyChannel: { in: ["EMAIL", "BOTH"] },
            ...(p.alertType !== "ALL" ? { alertType: p.alertType } : {}),
            ...(p.onlyOpen ? { status: "OPEN" } : {}),
          },
          orderBy: { createdAt: "desc" },
          take: 100,
        }),
        prisma.siteSetting.findUnique({
          where: { id: "default" },
          select: { siteUrl: true, storeName: true, phone: true },
        }),
      ]);

      const baseUrl = (
        setting?.siteUrl ||
        process.env.NEXT_PUBLIC_SITE_URL ||
        "https://hadolaptop.shop"
      ).replace(/\/+$/, "");
      const productUrl = p.productSlug
        ? `${baseUrl}/laptop/${p.productSlug}`
        : baseUrl;

      const byEmail = new Map<string, typeof alerts>();
      for (const a of alerts) {
        const email = a.customerEmail.trim().toLowerCase();
        if (!email) continue;
        const list = byEmail.get(email) || [];
        list.push(a);
        byEmail.set(email, list);
      }

      const notifiedIds: string[] = [];
      for (const [email, group] of byEmail.entries()) {
        const primary = group[0];
        const resolvedTitle =
          p.productTitle || primary.laptopTitle || "Ưu đãi mới tại Hado Laptop Gaming";
        const vars = {
          customerName: primary.customerName || "bạn",
          productTitle: resolvedTitle,
          quotedPrice: p.quotedPrice ? formatVnd(p.quotedPrice) : "Liên hệ",
          storeName: setting?.storeName || "Hado Laptop Gaming",
          phone: setting?.phone || "0817762211",
        };
        const res = await sendStockAlertQuoteEmail({
          to: email,
          customerName: primary.customerName,
          laptopTitle: resolvedTitle,
          alertType: p.alertType === "ALL" ? primary.alertType : p.alertType,
          subject: renderEmailTemplateText(p.subject, vars),
          quotedPrice: p.quotedPrice,
          customMessage: renderEmailTemplateText(p.bodyTemplate, vars),
          productUrl,
        });
        if (res.sent) {
          notifiedIds.push(...group.map((item) => item.id));
        } else if (res.provider === "none") {
          break;
        }
      }

      if (notifiedIds.length > 0) {
        await prisma.stockAlert.updateMany({
          where: { id: { in: notifiedIds } },
          data: { status: "NOTIFIED" },
        });
      }
      return;
    }

    case "media.migrate_r2": {
      const p = payload as JobPayloadMap["media.migrate_r2"];
      const res = await migrateLocalMediaToR2({
        limit: p.limit ?? 200,
        deleteLocalAfter: p.deleteLocalAfter ?? false,
        switchCdnProvider: true,
      });
      if (res.failed > 0 && res.migratedAssets === 0 && res.migratedUntracked === 0) {
        throw new Error(res.errors[0] || "R2 migration job failed");
      }
      return;
    }
  }
}

async function processJobObject(job: QueuedJob, useRedis: boolean): Promise<void> {
  g.__tbJobActiveCount = (g.__tbJobActiveCount || 0) + 1;
  try {
    await runJobHandler(job.type, job.payload);
    const nowIso = new Date().toISOString();

    if (useRedis) {
      const redis = await getRedisClient();
      if (redis) {
        await redis
          .multi()
          .hincrby(KEY_STATS, "completed", 1)
          .hset(KEY_STATS, "lastProcessedAt", nowIso, "lastJobType", job.type)
          .exec()
          .catch(() => undefined);
      }
    } else {
      const s = getMemoryStats();
      s.completed += 1;
      s.lastProcessedAt = nowIso;
      s.lastJobType = job.type;
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    const nextAttempt = job.attempt + 1;

    if (nextAttempt < job.maxAttempts) {
      const delayMs = BACKOFF_MS[Math.min(job.attempt, BACKOFF_MS.length - 1)] || 30_000;
      const retryJob: QueuedJob = {
        ...job,
        attempt: nextAttempt,
        lastError: errMsg.slice(0, 280),
      };

      if (useRedis) {
        const redis = await getRedisClient();
        if (redis) {
          await redis
            .multi()
            .zadd(KEY_DELAYED, Date.now() + delayMs, JSON.stringify(retryJob))
            .hincrby(KEY_STATS, "retried", 1)
            .hset(KEY_STATS, "lastError", retryJob.lastError || "")
            .exec()
            .catch(() => undefined);
        }
      } else {
        const s = getMemoryStats();
        s.retried += 1;
        s.lastError = retryJob.lastError || null;
        setTimeout(() => {
          void processJobObject(retryJob, false);
        }, Math.min(delayMs, 10_000));
      }
    } else {
      const deadJob: QueuedJob = {
        ...job,
        attempt: nextAttempt,
        lastError: errMsg.slice(0, 280),
        failedAt: new Date().toISOString(),
      };

      if (useRedis) {
        const redis = await getRedisClient();
        if (redis) {
          await redis
            .multi()
            .lpush(KEY_DEAD, JSON.stringify(deadJob))
            .ltrim(KEY_DEAD, 0, MAX_DEAD_LETTER - 1)
            .hincrby(KEY_STATS, "failed", 1)
            .hset(KEY_STATS, "lastError", deadJob.lastError || "")
            .exec()
            .catch(() => undefined);
        }
      } else {
        const s = getMemoryStats();
        s.failed += 1;
        s.lastError = deadJob.lastError || null;
        const dead = getMemoryDead();
        dead.unshift(deadJob);
        if (dead.length > MAX_DEAD_LETTER) dead.length = MAX_DEAD_LETTER;
      }
    }
  } finally {
    g.__tbJobActiveCount = Math.max(0, (g.__tbJobActiveCount || 1) - 1);
  }
}

async function pumpRedisQueueTick(): Promise<void> {
  g.__tbJobLastTickAt = new Date().toISOString();
  const redis = await getRedisClient();
  if (!redis) return;

  // 1. Move due delayed jobs back into ready queue
  const nowMs = Date.now();
  try {
    const dueJobs = await redis.zrangebyscore(KEY_DELAYED, 0, nowMs, "LIMIT", 0, 10);
    for (const raw of dueJobs) {
      const removed = await redis.zrem(KEY_DELAYED, raw);
      if (removed > 0) {
        await redis.rpush(KEY_READY, raw);
      }
    }
  } catch {
    // ignore transient poll error
  }

  // 2. Pop up to available concurrency slots
  const availableSlots = Math.max(0, MAX_CONCURRENCY - (g.__tbJobActiveCount || 0));
  for (let i = 0; i < availableSlots; i++) {
    let raw: string | null = null;
    try {
      raw = await redis.lpop(KEY_READY);
    } catch {
      break;
    }
    if (!raw) break;
    try {
      const job = JSON.parse(raw) as QueuedJob;
      void processJobObject(job, true);
    } catch {
      // discard malformed payload
    }
  }
}

/**
 * Khởi động background worker xử lý hàng đợi Redis (chạy 1 lần trong instrumentation.ts).
 */
export function startBackgroundJobWorker(): void {
  if (g.__tbJobWorkerStarted) return;
  g.__tbJobWorkerStarted = true;
  g.__tbJobWorkerStartedAt = new Date().toISOString();

  g.__tbJobWorkerTimer = setInterval(() => {
    void pumpRedisQueueTick();
  }, POLL_INTERVAL_MS);

  if (typeof g.__tbJobWorkerTimer.unref === "function") {
    g.__tbJobWorkerTimer.unref();
  }
}

/**
 * Đẩy một tác vụ nặng vào Redis Job Queue (tự fallback chạy nền in-memory nếu chưa cấu hình Redis).
 */
export async function enqueueJob<T extends JobType>(
  type: T,
  payload: JobPayloadMap[T],
  options?: { maxAttempts?: number; delayMs?: number }
): Promise<{ jobId: string; mode: "redis" | "memory" }> {
  startBackgroundJobWorker();

  const job: QueuedJob<T> = {
    id: crypto.randomUUID(),
    type,
    payload,
    attempt: 0,
    maxAttempts: Math.max(1, Math.min(5, options?.maxAttempts ?? 3)),
    createdAt: new Date().toISOString(),
  };

  const delayMs = options?.delayMs && options.delayMs > 0 ? options.delayMs : 0;
  const redis = await getRedisClient();

  if (redis) {
    try {
      const serialized = JSON.stringify(job);
      if (delayMs > 0) {
        await redis
          .multi()
          .zadd(KEY_DELAYED, Date.now() + delayMs, serialized)
          .hincrby(KEY_STATS, "enqueued", 1)
          .exec();
      } else {
        await redis
          .multi()
          .rpush(KEY_READY, serialized)
          .hincrby(KEY_STATS, "enqueued", 1)
          .exec();
      }
      return { jobId: job.id, mode: "redis" };
    } catch {
      // Fallback to in-memory execution below if Redis write fails
    }
  }

  const s = getMemoryStats();
  s.enqueued += 1;
  if (delayMs > 0) {
    setTimeout(() => void processJobObject(job, false), delayMs);
  } else {
    setImmediate(() => void processJobObject(job, false));
  }
  return { jobId: job.id, mode: "memory" };
}

export interface JobQueueSnapshot {
  mode: "redis" | "memory";
  workerStarted: boolean;
  workerStartedAt: string | null;
  lastTickAt: string | null;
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
  deadJobs: QueuedJob[];
}

export async function getJobQueueSnapshot(): Promise<JobQueueSnapshot> {
  const redis = await getRedisClient();
  if (redis) {
    try {
      const [ready, delayed, dead, statsHash, deadRaw] = await Promise.all([
        redis.llen(KEY_READY),
        redis.zcard(KEY_DELAYED),
        redis.llen(KEY_DEAD),
        redis.hgetall(KEY_STATS),
        redis.lrange(KEY_DEAD, 0, 14),
      ]);

      const deadJobs: QueuedJob[] = [];
      for (const raw of deadRaw) {
        try {
          deadJobs.push(JSON.parse(raw) as QueuedJob);
        } catch {
          // skip
        }
      }

      return {
        mode: "redis",
        workerStarted: Boolean(g.__tbJobWorkerStarted),
        workerStartedAt: g.__tbJobWorkerStartedAt || null,
        lastTickAt: g.__tbJobLastTickAt || null,
        active: g.__tbJobActiveCount || 0,
        ready,
        delayed,
        dead,
        stats: {
          enqueued: Number(statsHash.enqueued || 0),
          completed: Number(statsHash.completed || 0),
          retried: Number(statsHash.retried || 0),
          failed: Number(statsHash.failed || 0),
          lastProcessedAt: statsHash.lastProcessedAt || null,
          lastJobType: statsHash.lastJobType || null,
          lastError: statsHash.lastError || null,
        },
        deadJobs,
      };
    } catch {
      // fall through to memory snapshot
    }
  }

  const s = getMemoryStats();
  const deadJobs = getMemoryDead();
  return {
    mode: "memory",
    workerStarted: Boolean(g.__tbJobWorkerStarted),
    workerStartedAt: g.__tbJobWorkerStartedAt || null,
    lastTickAt: g.__tbJobLastTickAt || null,
    active: g.__tbJobActiveCount || 0,
    ready: 0,
    delayed: 0,
    dead: deadJobs.length,
    stats: { ...s },
    deadJobs: deadJobs.slice(0, 15),
  };
}

export async function retryDeadLetterJobs(): Promise<number> {
  const redis = await getRedisClient();
  if (redis) {
    let retried = 0;
    while (retried < MAX_DEAD_LETTER) {
      const raw = await redis.rpop(KEY_DEAD);
      if (!raw) break;
      try {
        const parsed = JSON.parse(raw) as QueuedJob;
        const resetJob: QueuedJob = {
          ...parsed,
          attempt: 0,
          lastError: undefined,
          failedAt: undefined,
        };
        await redis.rpush(KEY_READY, JSON.stringify(resetJob));
        retried += 1;
      } catch {
        // skip
      }
    }
    return retried;
  }

  const dead = getMemoryDead();
  const count = dead.length;
  const copy = dead.splice(0, dead.length);
  for (const job of copy) {
    setImmediate(
      () =>
        void processJobObject(
          { ...job, attempt: 0, lastError: undefined, failedAt: undefined },
          false
        )
    );
  }
  return count;
}

export async function clearDeadLetterJobs(): Promise<void> {
  const redis = await getRedisClient();
  if (redis) {
    await redis.del(KEY_DEAD);
    return;
  }
  getMemoryDead().length = 0;
}
