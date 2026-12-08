import {
  SAVED_EVENTS,
  SAVED_STORAGE_KEYS,
  dispatchSavedToast,
  readSavedCache,
  writeSavedCache,
} from "@/lib/savedSync";

export interface SavedInspirationItem {
  id: string;
  title: string;
  category: string;
  image: string;
  savedAt?: number;
}

const STORAGE_KEY = SAVED_STORAGE_KEYS.inspirations;
const EVENT_NAME = SAVED_EVENTS.inspirations;

function dedupeInspirations(items: SavedInspirationItem[]): SavedInspirationItem[] {
  const seen = new Set<string>();
  const out: SavedInspirationItem[] = [];
  for (const item of items) {
    const id = String(item.id || "").trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({ ...item, id });
  }
  return out;
}

export function getSavedInspirations(): SavedInspirationItem[] {
  return dedupeInspirations(readSavedCache<SavedInspirationItem>(STORAGE_KEY));
}

export function isItemSavedInspiration(id: string | number): boolean {
  const targetId = String(id || "").trim();
  if (!targetId) return false;
  return getSavedInspirations().some((i) => String(i.id) === targetId);
}

export async function syncSavedInspirationsWithServer(): Promise<SavedInspirationItem[]> {
  if (typeof window === "undefined") return [];
  try {
    const response = await fetch("/api/v1/customer/saved-inspirations", {
      cache: "no-store",
      credentials: "include",
    });
    const res = await response.json().catch(() => null);
    if (!res) return getSavedInspirations();

    if (response.status === 401 || res.statusCode === 401 || res.authenticated === false) {
      writeSavedCache(STORAGE_KEY, [], EVENT_NAME);
      return [];
    }

    if (res.success && Array.isArray(res.data)) {
      const normalized = dedupeInspirations(res.data);
      writeSavedCache(STORAGE_KEY, normalized, EVENT_NAME);
      return normalized;
    }
  } catch (e) {
    console.error("Failed to sync saved inspirations:", e);
  }
  return getSavedInspirations();
}

export function toggleSaveInspiration(item: SavedInspirationItem): boolean {
  if (typeof window === "undefined") return false;
  const targetId = String(item.id || "").trim();
  if (!targetId) return false;

  const initialItems = getSavedInspirations();
  const exists = initialItems.some((i) => String(i.id) === targetId);
  const entry: SavedInspirationItem = {
    ...item,
    id: targetId,
    savedAt: item.savedAt || Date.now(),
  };

  const optimistic = exists
    ? initialItems.filter((i) => String(i.id) !== targetId)
    : dedupeInspirations([entry, ...initialItems]);

  // 1. Optimistic immediate update
  writeSavedCache(STORAGE_KEY, optimistic, EVENT_NAME);

  // 2. Persist to server & rollback on error
  const req = exists
    ? fetch(`/api/v1/customer/saved-inspirations?id=${encodeURIComponent(targetId)}`, {
        method: "DELETE",
        credentials: "include",
      })
    : fetch("/api/v1/customer/saved-inspirations", {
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
          dispatchSavedToast("Please log in as a customer to save inspirations.", "error");
        } else {
          dispatchSavedToast(
            res?.error?.message || "Could not update saved inspiration. Please try again.",
            "error"
          );
        }
      }
    })
    .catch(() => {
      writeSavedCache(STORAGE_KEY, initialItems, EVENT_NAME);
      dispatchSavedToast(
        "Network error while updating saved inspiration. Previous state restored.",
        "error"
      );
    });

  return !exists;
}

export function removeSavedInspiration(id: string | number): SavedInspirationItem[] {
  if (typeof window === "undefined") return [];
  const targetId = String(id || "").trim();
  const initialItems = getSavedInspirations();
  const updated = initialItems.filter((i) => String(i.id) !== targetId);

  writeSavedCache(STORAGE_KEY, updated, EVENT_NAME);

  fetch(`/api/v1/customer/saved-inspirations?id=${encodeURIComponent(targetId)}`, {
    method: "DELETE",
    credentials: "include",
  })
    .then(async (r) => {
      const res = await r.json().catch(() => null);
      if (!r.ok || !res?.success) {
        writeSavedCache(STORAGE_KEY, initialItems, EVENT_NAME);
        dispatchSavedToast(
          res?.error?.message || "Could not remove saved inspiration. Please try again.",
          "error"
        );
      }
    })
    .catch(() => {
      writeSavedCache(STORAGE_KEY, initialItems, EVENT_NAME);
      dispatchSavedToast("Network error while removing saved inspiration.", "error");
    });

  return updated;
}
