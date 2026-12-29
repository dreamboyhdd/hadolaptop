import { getRedisClient, isRedisConfigured } from "./redis";

const buckets = new Map<string, { count: number; resetAt: number }>();

function checkMemoryRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) {
    return false;
  }
  entry.count += 1;
  return true;
}

/**
 * Synchronous fast-path rate limiter (keeps full compatibility with existing route handlers).
 * When REDIS_URL is configured, also mirrors the window counter in Redis in the background.
 */
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const allowed = checkMemoryRateLimit(key, limit, windowMs);
  if (allowed && isRedisConfigured()) {
    void getRedisClient().then(async (redis) => {
      if (!redis) return;
      const redisKey = `rl:${key}`;
      const count = await redis.incr(redisKey).catch(() => 0);
      if (count === 1) {
        await redis.pexpire(redisKey, windowMs).catch(() => undefined);
      } else if (count >= limit) {
        buckets.set(key, { count, resetAt: Date.now() + windowMs });
      }
    });
  }
  return allowed;
}

/**
 * Distributed async rate limiter backed by Redis (falls back to memory if Redis is unavailable).
 */
export async function checkRateLimitAsync(
  key: string,
  limit: number,
  windowMs: number
): Promise<boolean> {
  const redis = await getRedisClient();
  if (!redis) {
    return checkMemoryRateLimit(key, limit, windowMs);
  }
  try {
    const redisKey = `rl:${key}`;
    const count = await redis.incr(redisKey);
    if (count === 1) {
      await redis.pexpire(redisKey, windowMs);
    }
    return count <= limit;
  } catch {
    return checkMemoryRateLimit(key, limit, windowMs);
  }
}
