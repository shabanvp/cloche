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

const PROFILE_CACHE_TTL_MS = 30 * 1000;
const profileCacheMap = new Map<string, CachedEntry>();
const photographerExtrasCacheMap = new Map<string, CachedEntry>();

export function getCachedVendorProfile(key: string): any | null {
  const entry = profileCacheMap.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > PROFILE_CACHE_TTL_MS) {
    profileCacheMap.delete(key);
    return null;
  }
  return entry.payload;
}

export function setCachedVendorProfile(key: string, payload: any): void {
  if (profileCacheMap.size > 120) {
    profileCacheMap.clear();
  }
  profileCacheMap.set(key, { payload, timestamp: Date.now() });
}

export function getCachedPhotographerExtras(vendorId: string): any | null {
  const entry = photographerExtrasCacheMap.get(vendorId);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > PROFILE_CACHE_TTL_MS) {
    photographerExtrasCacheMap.delete(vendorId);
    return null;
  }
  return entry.payload;
}

export function setCachedPhotographerExtras(vendorId: string, payload: any): void {
  if (photographerExtrasCacheMap.size > 120) {
    photographerExtrasCacheMap.clear();
  }
  photographerExtrasCacheMap.set(vendorId, { payload, timestamp: Date.now() });
}

export function invalidatePublicVendorsCache(): void {
  cacheMap.clear();
  profileCacheMap.clear();
  photographerExtrasCacheMap.clear();
}
