export const SAVED_SYNC_CHANNEL = "cloche_saved_sync";

export const SAVED_STORAGE_KEYS = {
  vendors: "cloche_wishlist",
  collections: "cloche_saved_collections",
  inspirations: "cloche_saved_inspirations",
} as const;

export const SAVED_EVENTS = {
  vendors: "cloche_wishlist_updated",
  collections: "cloche_saved_collections_updated",
  inspirations: "cloche_saved_inspirations_updated",
} as const;

export function dispatchSavedToast(
  message: string,
  type: "success" | "error" = "success"
) {
  if (typeof window === "undefined" || !message) return;
  window.dispatchEvent(
    new CustomEvent("cloche_toast", { detail: { message, type } })
  );
}

export function emitSavedUpdate(eventName: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(eventName));
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(SAVED_SYNC_CHANNEL);
      ch.postMessage({ eventName, ts: Date.now() });
      ch.close();
    }
  } catch {}
}

export function readSavedCache<T>(storageKey: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeSavedCache<T>(storageKey: string, items: T[], eventName: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {}
  emitSavedUpdate(eventName);
}

export function clearAllSavedCaches() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SAVED_STORAGE_KEYS.vendors);
    localStorage.removeItem(SAVED_STORAGE_KEYS.collections);
    localStorage.removeItem(SAVED_STORAGE_KEYS.inspirations);
  } catch {}
  emitSavedUpdate(SAVED_EVENTS.vendors);
  emitSavedUpdate(SAVED_EVENTS.collections);
  emitSavedUpdate(SAVED_EVENTS.inspirations);
}

export function buildVendorProfileHref(categorySlugOrName: string, slugOrId: string): string {
  const id = String(slugOrId || "").trim();
  const c = String(categorySlugOrName || "").toLowerCase().trim();
  if (!id) return "/vendors";
  if (c.includes("jewel")) return `/jewellery/${id}`;
  if (c.includes("bridal")) return `/bridal-wear/${id}`;
  if (c.includes("groom")) return `/groom-wear/${id}`;
  if (c.includes("wedding-studio") || c.includes("wedding-story") || c === "wedding studio") {
    return `/wedding-story/${id}`;
  }
  if (c.includes("boutique")) return `/boutiques/${id}`;
  if (c.includes("venue")) return `/venues/${id}`;
  if (c.includes("photo") || c.includes("video")) return `/photographers/${id}`;
  if (c.includes("makeup")) return `/makeup-artists/${id}`;
  if (c.includes("mehendi") || c.includes("mehndi")) return `/mehendi-artists/${id}`;
  if (c.includes("cater")) return `/catering/${id}`;
  if (c.includes("decor") || c.includes("planner")) return `/decor-planning/${id}`;
  if (c.includes("invit")) return `/invitations/${id}`;
  return `/vendors/${c || "general"}/${id}`;
}

export function bindCrossTabSavedListener(
  eventName: string,
  storageKey: string,
  handler: () => void
): () => void {
  if (typeof window === "undefined") return () => {};

  const onStorage = (e: StorageEvent) => {
    if (e.key === storageKey || e.key === null) {
      handler();
    }
  };

  let bc: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(SAVED_SYNC_CHANNEL);
      bc.onmessage = (evt) => {
        if (evt?.data?.eventName === eventName) {
          handler();
        }
      };
    }
  } catch {}

  window.addEventListener(eventName, handler);
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener(eventName, handler);
    window.removeEventListener("storage", onStorage);
    try {
      bc?.close();
    } catch {}
  };
}
