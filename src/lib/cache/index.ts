/**
 * Smart Cache System
 * 
 * Intelligent caching layer with:
 * - TTL (time-to-live) based expiration
 * - Stale-while-revalidate pattern
 * - Different strategies for different data types
 * - Automatic cache invalidation
 * - Memory-efficient storage
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // in milliseconds
  staleWhileRevalidate?: number; // additional time to serve stale while fetching
}

interface CacheConfig {
  ttl: number; // milliseconds
  staleWhileRevalidate?: number; // milliseconds
}

// Predefined cache strategies
export const CacheStrategies = {
  // CMS content - changes rarely, cache for 10 minutes, stale OK for 30 more
  CMS: { ttl: 10 * 60 * 1000, staleWhileRevalidate: 30 * 60 * 1000 },
  
  // Products - medium volatility, cache for 5 minutes
  PRODUCTS: { ttl: 5 * 60 * 1000, staleWhileRevalidate: 10 * 60 * 1000 },
  
  // Short-lived data - cache for 1 minute
  SHORT: { ttl: 60 * 1000, staleWhileRevalidate: 2 * 60 * 1000 },
  
  // Very short - cache for 30 seconds (for frequently changing data)
  VERY_SHORT: { ttl: 30 * 1000, staleWhileRevalidate: 60 * 1000 },
  
  // Long-lived - cache for 30 minutes (for rarely changing data)
  LONG: { ttl: 30 * 60 * 1000, staleWhileRevalidate: 60 * 60 * 1000 },
  
  // No cache
  NONE: { ttl: 0 },
} as const;

// In-memory cache store
const cache = new Map<string, CacheEntry<unknown>>();

// Track ongoing fetch operations to prevent duplicate requests
const pendingFetches = new Map<string, Promise<unknown>>();

/**
 * Get data from cache
 */
export function getFromCache<T>(key: string): { data: T | null; isStale: boolean; isMiss: boolean } {
  const entry = cache.get(key) as CacheEntry<T> | undefined;
  
  if (!entry) {
    return { data: null, isStale: false, isMiss: true };
  }
  
  const now = Date.now();
  const age = now - entry.timestamp;
  
  // Check if completely expired (beyond stale window)
  const maxAge = entry.ttl + (entry.staleWhileRevalidate || 0);
  if (age > maxAge) {
    cache.delete(key);
    return { data: null, isStale: false, isMiss: true };
  }
  
  // Check if stale but still usable
  const isStale = age > entry.ttl;
  
  return { data: entry.data, isStale, isMiss: false };
}

/**
 * Set data in cache
 */
export function setInCache<T>(key: string, data: T, config: CacheConfig): void {
  if (config.ttl <= 0) return; // Don't cache if TTL is 0
  
  cache.set(key, {
    data,
    timestamp: Date.now(),
    ttl: config.ttl,
    staleWhileRevalidate: config.staleWhileRevalidate,
  });
}

/**
 * Invalidate specific cache entry
 */
export function invalidateCache(key: string): void {
  cache.delete(key);
}

/**
 * Invalidate cache entries matching a pattern
 */
export function invalidateCachePattern(pattern: string): number {
  const regex = new RegExp(pattern);
  let count = 0;
  
  for (const key of cache.keys()) {
    if (regex.test(key)) {
      cache.delete(key);
      count++;
    }
  }
  
  return count;
}

/**
 * Clear all cache
 */
export function clearAllCache(): void {
  cache.clear();
}

/**
 * Get cache stats
 */
export function getCacheStats(): { size: number; keys: string[] } {
  return {
    size: cache.size,
    keys: Array.from(cache.keys()),
  };
}

/**
 * Smart fetch with caching
 * Implements stale-while-revalidate pattern
 */
export async function cachedFetch<T>(
  key: string,
  fetchFn: () => Promise<T>,
  config: CacheConfig = CacheStrategies.SHORT
): Promise<T> {
  // Check cache first
  const { data, isStale, isMiss } = getFromCache<T>(key);
  
  // If we have fresh data, return immediately
  if (!isMiss && !isStale) {
    return data!;
  }
  
  // If data is stale, return stale data but trigger background refresh
  if (!isMiss && isStale) {
    // Trigger background refresh if not already in progress
    if (!pendingFetches.has(key)) {
      const fetchPromise = fetchFn()
        .then((freshData) => {
          setInCache(key, freshData, config);
          return freshData;
        })
        .catch((error) => {
          console.error(`Background refresh failed for ${key}:`, error);
          throw error;
        })
        .finally(() => {
          pendingFetches.delete(key);
        });
      
      pendingFetches.set(key, fetchPromise);
    }
    
    // Return stale data immediately
    return data!;
  }
  
  // Cache miss - need to fetch
  // Check if there's already a pending fetch for this key
  if (pendingFetches.has(key)) {
    return pendingFetches.get(key) as Promise<T>;
  }
  
  // Create new fetch promise
  const fetchPromise = fetchFn()
    .then((freshData) => {
      setInCache(key, freshData, config);
      return freshData;
    })
    .finally(() => {
      pendingFetches.delete(key);
    });
  
  pendingFetches.set(key, fetchPromise);
  return fetchPromise;
}

/**
 * Cache key generators for consistency
 */
export const CacheKeys = {
  cmsContent: () => 'cms:content:all',
  cmsContentKey: (key: string) => `cms:content:${key}`,
  products: () => 'products:all',
  productBySlug: (slug: string) => `products:slug:${slug}`,
  productById: (id: string) => `products:id:${id}`,
  adminProducts: () => 'admin:products:all',
} as const;

/**
 * Invalidation helpers
 */
export const CacheInvalidation = {
  // Invalidate all CMS-related caches
  cms: () => invalidateCachePattern('^cms:'),
  
  // Invalidate specific CMS key
  cmsKey: (key: string) => invalidateCache(CacheKeys.cmsContentKey(key)),
  
  // Invalidate all products caches
  products: () => invalidateCachePattern('^products:'),
  
  // Invalidate specific product
  product: (slug: string, id?: string) => {
    invalidateCache(CacheKeys.productBySlug(slug));
    if (id) invalidateCache(CacheKeys.productById(id));
    invalidateCache(CacheKeys.products());
  },
  
  // Invalidate admin products
  adminProducts: () => invalidateCachePattern('^admin:products'),
} as const;

// Export cache instance for debugging
export const _cacheDebug = {
  getCache: () => cache,
  getPendingFetches: () => pendingFetches,
};
