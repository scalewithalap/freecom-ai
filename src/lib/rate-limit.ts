/**
 * Rate Limiting Utility
 *
 * Token bucket algorithm for API rate limiting:
 * - Configurable limits per route/tier
 * - IP + route-based tracking
 * - Automatic cleanup of expired entries
 * - LRU eviction to prevent unbounded memory growth
 *
 * IMPORTANT: This implementation uses in-memory storage which works for
 * single-instance deployments. For multi-instance/serverless deployments,
 * upgrade to a distributed store like Redis or Upstash.
 *
 * For production at scale, consider using:
 * - Upstash Ratelimit: https://github.com/upstash/ratelimit
 * - Redis with sliding window algorithm
 */

interface RateLimitEntry {
  tokens: number;
  lastRefill: number;
  lastAccess: number; // Track for LRU eviction
}

interface RateLimitConfig {
  maxTokens: number; // Maximum tokens in bucket
  refillRate: number; // Tokens added per interval
  refillInterval: number; // Interval in milliseconds
  windowMs: number; // Time window for tracking
}

// Predefined rate limit tiers
export const RateLimitTiers = {
  // Strict: For sensitive operations (auth-related, payments)
  STRICT: {
    maxTokens: 5,
    refillRate: 1,
    refillInterval: 10000, // 1 token per 10 seconds
    windowMs: 60000, // 1 minute window
  },
  // Medium: For public write operations (newsletter, reviews, contact)
  MEDIUM: {
    maxTokens: 10,
    refillRate: 1,
    refillInterval: 5000, // 1 token per 5 seconds
    windowMs: 60000, // 1 minute window
  },
  // Lenient: For read-heavy operations (search, products)
  LENIENT: {
    maxTokens: 30,
    refillRate: 5,
    refillInterval: 1000, // 5 tokens per second
    windowMs: 60000, // 1 minute window
  },
  // Very lenient: For high-traffic public endpoints
  VERY_LENIENT: {
    maxTokens: 100,
    refillRate: 10,
    refillInterval: 1000, // 10 tokens per second
    windowMs: 60000, // 1 minute window
  },
} as const;

// Configuration constants
const MAX_ENTRIES = 10000; // Maximum number of entries to prevent unbounded growth
const ENTRY_TTL_MS = 600000; // 10 minutes TTL for entries
const CLEANUP_INTERVAL_MS = 60000; // Run cleanup every 1 minute (more frequent)
const LRU_EVICTION_BATCH = 1000; // Number of entries to evict when at capacity

// In-memory store for rate limit entries with LRU capability
class RateLimitStore {
  private store = new Map<string, RateLimitEntry>();
  private cleanupInterval: NodeJS.Timeout | null = null;
  private isShuttingDown = false;

  constructor() {
    // Log warning about single-instance limitation
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "⚠️ Rate limiting is using in-memory storage. " +
          "For multi-instance deployments, upgrade to Redis or Upstash."
      );
    }
  }

  get(key: string): RateLimitEntry | undefined {
    const entry = this.store.get(key);
    if (entry) {
      // Update last access time for LRU
      entry.lastAccess = Date.now();
    }
    return entry;
  }

  set(key: string, entry: RateLimitEntry): void {
    // Check if we need to evict entries
    if (this.store.size >= MAX_ENTRIES && !this.store.has(key)) {
      this.evictLRUEntries();
    }

    entry.lastAccess = Date.now();
    this.store.set(key, entry);
  }

  delete(key: string): boolean {
    return this.store.delete(key);
  }

  get size(): number {
    return this.store.size;
  }

  entries(): IterableIterator<[string, RateLimitEntry]> {
    return this.store.entries();
  }

  keys(): IterableIterator<string> {
    return this.store.keys();
  }

  /**
   * Evict least recently used entries when at capacity
   */
  private evictLRUEntries(): void {
    const entries = Array.from(this.store.entries());
    // Sort by lastAccess (oldest first)
    entries.sort((a, b) => a[1].lastAccess - b[1].lastAccess);

    // Remove the oldest entries
    const toRemove = Math.min(
      LRU_EVICTION_BATCH,
      Math.floor(entries.length * 0.1)
    );
    for (let i = 0; i < toRemove; i++) {
      this.store.delete(entries[i][0]);
    }
  }

  /**
   * Start the cleanup interval
   */
  startCleanup(): void {
    if (this.cleanupInterval || this.isShuttingDown) return;

    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, CLEANUP_INTERVAL_MS);

    // Prevent the interval from keeping the process alive
    if (this.cleanupInterval.unref) {
      this.cleanupInterval.unref();
    }
  }

  /**
   * Stop the cleanup interval (for graceful shutdown)
   */
  stopCleanup(): void {
    this.isShuttingDown = true;
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Clean up expired entries
   */
  private cleanup(): void {
    const now = Date.now();
    let removed = 0;

    for (const [key, entry] of this.store.entries()) {
      // Remove entries that haven't been accessed in TTL period
      if (now - entry.lastAccess > ENTRY_TTL_MS) {
        this.store.delete(key);
        removed++;
      }
    }

    if (removed > 0 && process.env.NODE_ENV === "development") {
      console.log(`Rate limit cleanup: removed ${removed} expired entries`);
    }
  }

  /**
   * Clear all entries (useful for testing)
   */
  clear(): void {
    this.store.clear();
  }
}

// Singleton instance
const rateLimitStore = new RateLimitStore();

// Register cleanup on process exit
if (typeof process !== "undefined") {
  const cleanup = () => {
    rateLimitStore.stopCleanup();
  };

  process.on("SIGTERM", cleanup);
  process.on("SIGINT", cleanup);
  process.on("beforeExit", cleanup);
}

/**
 * Generate a rate limit key from IP and route
 */
function getRateLimitKey(ip: string, route: string): string {
  return `${ip}:${route}`;
}

/**
 * Get client IP from request headers
 */
export function getClientIP(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  const realIP = request.headers.get("x-real-ip");
  if (realIP) {
    return realIP;
  }

  // Fallback for local development
  return "127.0.0.1";
}

/**
 * Check if a request should be rate limited
 * Returns { allowed: boolean, remaining: number, resetTime: number }
 */
export function checkRateLimit(
  ip: string,
  route: string,
  config: RateLimitConfig = RateLimitTiers.MEDIUM
): {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  retryAfter: number;
} {
  // Start cleanup if not running
  rateLimitStore.startCleanup();

  const key = getRateLimitKey(ip, route);
  const now = Date.now();

  let entry = rateLimitStore.get(key);

  if (!entry) {
    // First request - create new bucket with full tokens
    entry = {
      tokens: config.maxTokens - 1, // Consume one token immediately
      lastRefill: now,
      lastAccess: now,
    };
    rateLimitStore.set(key, entry);

    return {
      allowed: true,
      remaining: entry.tokens,
      resetTime: now + config.refillInterval,
      retryAfter: 0,
    };
  }

  // Calculate how many tokens to add based on time elapsed
  const timePassed = now - entry.lastRefill;
  const tokensToAdd =
    Math.floor(timePassed / config.refillInterval) * config.refillRate;

  if (tokensToAdd > 0) {
    entry.tokens = Math.min(config.maxTokens, entry.tokens + tokensToAdd);
    entry.lastRefill = now;
  }

  // Check if we have tokens available
  if (entry.tokens > 0) {
    entry.tokens--;
    rateLimitStore.set(key, entry);

    return {
      allowed: true,
      remaining: entry.tokens,
      resetTime: now + config.refillInterval,
      retryAfter: 0,
    };
  }

  // No tokens available - calculate retry after
  const retryAfter = Math.ceil(
    (config.refillInterval - (now - entry.lastRefill)) / 1000
  );

  return {
    allowed: false,
    remaining: 0,
    resetTime: entry.lastRefill + config.refillInterval,
    retryAfter: Math.max(1, retryAfter),
  };
}

/**
 * Rate limit middleware response helper
 * Returns appropriate headers and response for rate-limited requests
 */
export function createRateLimitResponse(
  result: ReturnType<typeof checkRateLimit>
): Response {
  return new Response(
    JSON.stringify({
      error: "Too Many Requests",
      message: "Rate limit exceeded. Please try again later.",
      retryAfter: result.retryAfter,
    }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "X-RateLimit-Remaining": result.remaining.toString(),
        "X-RateLimit-Reset": result.resetTime.toString(),
        "Retry-After": result.retryAfter.toString(),
      },
    }
  );
}

/**
 * Add rate limit headers to a successful response
 */
export function addRateLimitHeaders(
  response: Response,
  result: ReturnType<typeof checkRateLimit>
): Response {
  const headers = new Headers(response.headers);
  headers.set("X-RateLimit-Remaining", result.remaining.toString());
  headers.set("X-RateLimit-Reset", result.resetTime.toString());

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Convenience wrapper to rate limit an API handler
 */
export async function withRateLimit<T>(
  request: Request,
  route: string,
  config: RateLimitConfig,
  handler: () => Promise<T>
): Promise<T | Response> {
  const ip = getClientIP(request);
  const result = checkRateLimit(ip, route, config);

  if (!result.allowed) {
    return createRateLimitResponse(result);
  }

  return handler();
}

/**
 * Stop the cleanup interval (for graceful shutdown or testing)
 */
export function stopRateLimitCleanup(): void {
  rateLimitStore.stopCleanup();
}

/**
 * Clear all rate limit entries (for testing)
 */
export function clearRateLimitStore(): void {
  rateLimitStore.clear();
}

// Export for debugging/monitoring
export function getRateLimitStats(): {
  totalEntries: number;
  maxEntries: number;
  entries: string[];
} {
  return {
    totalEntries: rateLimitStore.size,
    maxEntries: MAX_ENTRIES,
    entries: Array.from(rateLimitStore.keys()),
  };
}
