import type Redis from "ioredis";

type GlobalRedisState = {
  __tbRedisClient?: Redis | null;
  __tbRedisSub?: Redis | null;
  __tbRedisDisabled?: boolean;
};

const g = globalThis as unknown as GlobalRedisState;

export function isRedisConfigured(): boolean {
  return Boolean(process.env.REDIS_URL?.trim()) && !g.__tbRedisDisabled;
}

/**
 * Lazy singleton ioredis client. Returns null when REDIS_URL is not configured,
 * allowing seamless fallback to in-memory storage on local dev or single-node VPS.
 */
export async function getRedisClient(): Promise<Redis | null> {
  if (!isRedisConfigured()) return null;
  if (g.__tbRedisClient) return g.__tbRedisClient;

  try {
    const { default: IORedis } = await import("ioredis");
    const client = new IORedis(process.env.REDIS_URL!.trim(), {
      maxRetriesPerRequest: 2,
      enableOfflineQueue: false,
      lazyConnect: true,
      connectTimeout: 2500,
    });
    client.on("error", (err) => {
      if (process.env.NODE_ENV === "development") {
        console.warn("[Redis] Connection warning:", err.message);
      }
    });
    await client.connect();
    g.__tbRedisClient = client;
    return client;
  } catch (err) {
    console.warn("[Redis] Falling back to in-memory mode:", err instanceof Error ? err.message : err);
    return null;
  }
}

export async function getRedisSubscriber(): Promise<Redis | null> {
  if (!isRedisConfigured()) return null;
  if (g.__tbRedisSub) return g.__tbRedisSub;

  const base = await getRedisClient();
  if (!base) return null;

  try {
    const sub = base.duplicate();
    sub.on("error", () => undefined);
    await sub.connect();
    g.__tbRedisSub = sub;
    return sub;
  } catch {
    return null;
  }
}
