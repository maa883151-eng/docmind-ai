/**
 * Minimal in-memory sliding-window rate limiter, keyed per-IP.
 *
 * Demo-scale only: state lives in a module-level Map (module-global, like
 * `lib/store.ts`), so it resets on redeploy/cold start and is NOT shared
 * across serverless instances or horizontally-scaled deployments. That's
 * fine for this portfolio app's traffic — it just needs to blunt casual
 * abuse of the Claude-backed chat endpoint and the shared document index.
 * Swap for a durable store (e.g. Upstash Redis) if this ever needs to hold
 * up under real multi-instance traffic.
 */

type Timestamps = number[];

const globalForRateLimit = globalThis as unknown as {
  __docmindRateLimit?: Map<string, Timestamps>;
};

function getBuckets(): Map<string, Timestamps> {
  if (!globalForRateLimit.__docmindRateLimit) {
    globalForRateLimit.__docmindRateLimit = new Map();
  }
  return globalForRateLimit.__docmindRateLimit;
}

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
};

/** Best-effort caller identity from standard proxy forwarding headers. */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "unknown";
}

/**
 * Sliding-window rate limit check for `key`. Mutates the shared bucket
 * store as a side effect (records the current attempt when allowed).
 */
export function checkRateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number }
): RateLimitResult {
  const buckets = getBuckets();
  const now = Date.now();
  const windowStart = now - windowMs;

  const timestamps = (buckets.get(key) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= limit) {
    buckets.set(key, timestamps);
    const retryAfterMs = timestamps[0] + windowMs - now;
    return {
      allowed: false,
      limit,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  }

  timestamps.push(now);
  buckets.set(key, timestamps);

  return {
    allowed: true,
    limit,
    remaining: limit - timestamps.length,
    retryAfterSeconds: 0,
  };
}
