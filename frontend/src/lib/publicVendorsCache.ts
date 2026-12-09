interface CachedEntry {
  payload: any;
  timestamp: number;
}

const CACHE_TTL_MS = 30 * 1000;
const cacheMap = new Map<string, CachedEntry>();

export function getCachedPublicVendors(key: string): any | null {
  const entry = cacheMap.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    cacheMap.delete(key);
    return null;
  }
  return entry.payload;
}

export function setCachedPublicVendors(key: string, payload: any): void {
  if (cacheMap.size > 60) {
    cacheMap.clear();
  }
  cacheMap.set(key, { payload, timestamp: Date.now() });
}

export function invalidatePublicVendorsCache(): void {
  cacheMap.clear();
}
