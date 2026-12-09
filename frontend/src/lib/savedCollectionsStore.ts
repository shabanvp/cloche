import {
  SAVED_EVENTS,
  SAVED_STORAGE_KEYS,
  buildVendorProfileHref,
  dispatchSavedToast,
  readSavedCache,
  writeSavedCache,
} from "@/lib/savedSync";

export interface SavedCollectionItem {
  collectionId: string;
  collectionName: string;
  category: string;
  image: string;
  price?: string | number | null;
  vendorId: string;
  vendorName: string;
  vendorSlug?: string;
  vendorCategorySlug?: string;
  vendorHref: string;
  isAvailable: boolean;
  isDeleted?: boolean;
  availabilityStatus: "Available" | "Currently Rented Out" | "Unavailable";
  savedAt?: number;
}

const STORAGE_KEY = SAVED_STORAGE_KEYS.collections;
const EVENT_NAME = SAVED_EVENTS.collections;

function dedupeCollections(items: SavedCollectionItem[]): SavedCollectionItem[] {
  const seen = new Set<string>();
  const out: SavedCollectionItem[] = [];
  for (const item of items) {
    const key = String(item.collectionId || "").trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    if (item.isDeleted || item.availabilityStatus === "Unavailable") {
      out.push({
        ...item,
        collectionId: key,
        isDeleted: true,
        isAvailable: false,
        availabilityStatus: "Unavailable",
      });
      continue;
    }
    const isAvailable =
      item.availabilityStatus === "Currently Rented Out"
        ? false
        : item.isAvailable !== false;
    out.push({
      ...item,
      collectionId: key,
      isDeleted: false,
      isAvailable,
      availabilityStatus: isAvailable ? "Available" : "Currently Rented Out",
    });
  }
  return out;
}

export function getSavedCollections(): SavedCollectionItem[] {
  return dedupeCollections(readSavedCache<SavedCollectionItem>(STORAGE_KEY));
}

export function isCollectionSaved(collectionId: string | number): boolean {
  const target = String(collectionId || "").trim();
  if (!target) return false;
  return getSavedCollections().some((c) => String(c.collectionId) === target);
}

export async function syncSavedCollectionsWithServer(): Promise<SavedCollectionItem[]> {
  if (typeof window === "undefined") return [];
  try {
    const response = await fetch("/api/v1/customer/saved-collections", {
      cache: "no-store",
      credentials: "include",
    });
    const res = await response.json().catch(() => null);
    if (!res) return getSavedCollections();

    if (response.status === 401 || res.statusCode === 401 || res.authenticated === false) {
      writeSavedCache(STORAGE_KEY, [], EVENT_NAME);
      return [];
    }

    if (res.success && Array.isArray(res.data)) {
      const normalized = dedupeCollections(res.data);
      writeSavedCache(STORAGE_KEY, normalized, EVENT_NAME);
      return normalized;
    }
  } catch (e) {
    console.error("Failed to sync saved collections:", e);
  }
  return getSavedCollections();
}

export function toggleSavedCollection(item: SavedCollectionItem): boolean {
  if (typeof window === "undefined") return false;
  const targetId = String(item.collectionId || "").trim();
  if (!targetId) return false;

  const initialItems = getSavedCollections();
  const exists = initialItems.some((c) => String(c.collectionId) === targetId);
  const vendorHref =
    item.vendorHref ||
    buildVendorProfileHref(
      item.vendorCategorySlug || item.category || "",
      item.vendorSlug || item.vendorId
    );
  const isAvailable =
    item.availabilityStatus === "Currently Rented Out"
      ? false
      : item.isAvailable !== false;

  const entry: SavedCollectionItem = {
    ...item,
    collectionId: targetId,
    vendorHref,
    isAvailable,
    availabilityStatus: isAvailable ? "Available" : "Currently Rented Out",
    savedAt: item.savedAt || Date.now(),
  };

  const optimistic = exists
    ? initialItems.filter((c) => String(c.collectionId) !== targetId)
    : dedupeCollections([entry, ...initialItems]);

  // 1. Optimistic immediate update
  writeSavedCache(STORAGE_KEY, optimistic, EVENT_NAME);

  // 2. Confirm with backend or rollback on failure
  const req = exists
    ? fetch(
        `/api/v1/customer/saved-collections?collection_id=${encodeURIComponent(targetId)}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      )
    : fetch("/api/v1/customer/saved-collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(entry),
      });

  req
    .then(async (r) => {
      const res = await r.json().catch(() => null);
      if (!r.ok || !res?.success) {
        writeSavedCache(STORAGE_KEY, initialItems, EVENT_NAME);
        if (r.status === 401 || res?.statusCode === 401) {
          dispatchSavedToast("Please log in as a customer to save collections.", "error");
        } else {
          dispatchSavedToast(
            res?.error?.message || "Could not update saved collection. Please try again.",
            "error"
          );
        }
      }
    })
    .catch(() => {
      writeSavedCache(STORAGE_KEY, initialItems, EVENT_NAME);
      dispatchSavedToast(
        "Network error while updating saved collection. Previous state restored.",
        "error"
      );
    });

  return !exists;
}

export function removeSavedCollection(collectionId: string | number): SavedCollectionItem[] {
  if (typeof window === "undefined") return [];
  const targetId = String(collectionId || "").trim();
  const initialItems = getSavedCollections();
  const updated = initialItems.filter((c) => String(c.collectionId) !== targetId);

  writeSavedCache(STORAGE_KEY, updated, EVENT_NAME);

  fetch(`/api/v1/customer/saved-collections?collection_id=${encodeURIComponent(targetId)}`, {
    method: "DELETE",
    credentials: "include",
  })
    .then(async (r) => {
      const res = await r.json().catch(() => null);
      if (!r.ok || !res?.success) {
        writeSavedCache(STORAGE_KEY, initialItems, EVENT_NAME);
        dispatchSavedToast(
          res?.error?.message || "Could not remove saved collection. Please try again.",
          "error"
        );
      }
    })
    .catch(() => {
      writeSavedCache(STORAGE_KEY, initialItems, EVENT_NAME);
      dispatchSavedToast("Network error while removing collection.", "error");
    });

  return updated;
}
