/**
 * Rate Limiting Utility
 *
 * Token bucket algorithm for API rate limiting:
 * - Configurable limits per route/tier
 * - IP + route-based tracking
 * - Automatic cleanup of expired entries
 * - Memory-efficient with TTL
 */

interface RateLimitEntry {
  tokens: number;
  lastRefill: number;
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

// In-memory store for rate limit entries
const rateLimitStore = new Map<string, RateLimitEntry>();

// Cleanup interval (runs every 5 minutes)
let cleanupInterval: NodeJS.Timeout | null = null;

function startCleanup() {
  if (cleanupInterval) return;

  cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of rateLimitStore.entries()) {
      // Remove entries that haven't been accessed in 10 minutes
      if (now - entry.lastRefill > 600000) {
        rateLimitStore.delete(key);
      }
    }
  }, 300000); // Every 5 minutes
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
  startCleanup();

  const key = getRateLimitKey(ip, route);
  const now = Date.now();

  let entry = rateLimitStore.get(key);

  if (!entry) {
    // First request - create new bucket with full tokens
    entry = {
      tokens: config.maxTokens - 1, // Consume one token immediately
      lastRefill: now,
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

// Export for debugging/monitoring
export function getRateLimitStats(): {
  totalEntries: number;
  entries: string[];
} {
  return {
    totalEntries: rateLimitStore.size,
    entries: Array.from(rateLimitStore.keys()),
  };
}
