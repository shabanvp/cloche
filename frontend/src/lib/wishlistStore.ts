import {
  SAVED_EVENTS,
  SAVED_STORAGE_KEYS,
  buildVendorProfileHref,
  dispatchSavedToast,
  readSavedCache,
  writeSavedCache,
} from "@/lib/savedSync";

export type WishlistItem = {
  id: string | number;
  name: string;
  category?: string;
  price?: string | number;
  image?: string;
  boutique_name?: string;
  location?: string;
  city?: string;
  rating?: number;
  href?: string;
};

const WISHLIST_KEY = SAVED_STORAGE_KEYS.vendors;

function dedupeWishlist(items: WishlistItem[]): WishlistItem[] {
  const seen = new Set<string>();
  const out: WishlistItem[] = [];
  for (const item of items) {
    const key = String(item.id || "").trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

export function getWishlistItems(): WishlistItem[] {
  return dedupeWishlist(readSavedCache<WishlistItem>(WISHLIST_KEY));
}

export function isItemInWishlist(id: string | number): boolean {
  const target = String(id || "").trim();
  if (!target) return false;
  return getWishlistItems().some((item) => String(item.id) === target);
}

export async function syncWishlistWithServer(): Promise<WishlistItem[]> {
  if (typeof window === "undefined") return [];
  try {
    const response = await fetch("/api/v1/customer/favorites", {
      cache: "no-store",
      credentials: "include",
    });
    const res = await response.json().catch(() => null);
    if (!res) return getWishlistItems();

    if (response.status === 401 || res.statusCode === 401 || res.authenticated === false) {
      writeSavedCache(WISHLIST_KEY, [], SAVED_EVENTS.vendors);
      return [];
    }

    if (res.success && Array.isArray(res.data)) {
      const serverItems: WishlistItem[] = dedupeWishlist(
        res.data.map((item: any) => {
          const vendor = item.vendors || item;
          const profile = Array.isArray(vendor.vendor_profiles)
            ? vendor.vendor_profiles[0]
            : vendor.vendor_profiles && typeof vendor.vendor_profiles === "object"
              ? vendor.vendor_profiles
              : {};
          const categoryObj = Array.isArray(vendor.vendor_categories)
            ? vendor.vendor_categories[0]
            : vendor.vendor_categories && typeof vendor.vendor_categories === "object"
              ? vendor.vendor_categories
              : {};

          const rawName =
            profile.business_name ||
            vendor.business_name ||
            vendor.name ||
            vendor.boutique_name ||
            item.name ||
            "Saved Vendor";
          const name = rawName
            .split(" ")
            .filter(Boolean)
            .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
          const categorySlugOrName = categoryObj.slug || categoryObj.name || vendor.category || "Vendor";
          const category = categoryObj.name || vendor.category || "Vendor";
          const image =
            profile.cover_media?.cdn_url ||
            profile.logo_media?.cdn_url ||
            profile.cover_image ||
            vendor.cover_image ||
            vendor.image ||
            "";
          const rawCity = profile.city || vendor.city || "Kerala";
          const city = rawCity ? rawCity.charAt(0).toUpperCase() + rawCity.slice(1) : "Kerala";
          const rating = Number(profile.rating || vendor.rating || 0);
          const price = profile.starting_price
            ? `₹${Number(profile.starting_price).toLocaleString("en-IN")}`
            : vendor.price || "Contact for pricing";
          const slug = profile.slug || vendor.slug || vendor.id;

          return {
            id: vendor.id || item.vendor_id || item.id,
            name,
            category,
            price,
            image,
            boutique_name: name,
            location: city,
            city,
            rating,
            href: buildVendorProfileHref(categorySlugOrName, String(slug || vendor.id)),
          };
        })
      );

      writeSavedCache(WISHLIST_KEY, serverItems, SAVED_EVENTS.vendors);
      return serverItems;
    }
  } catch (e) {
    console.error("Failed to sync wishlist with server:", e);
  }

  return getWishlistItems();
}

export function toggleWishlistItem(item: WishlistItem): boolean {
  if (typeof window === "undefined") return false;
  const targetId = String(item.id || "").trim();
  if (!targetId) return false;

  const initialItems = getWishlistItems();
  const exists = initialItems.some((i) => String(i.id) === targetId);
  const normalizedHref =
    item.href || buildVendorProfileHref(item.category || "", targetId);

  const optimisticItems = exists
    ? initialItems.filter((i) => String(i.id) !== targetId)
    : dedupeWishlist([{ ...item, id: targetId, href: normalizedHref }, ...initialItems]);

  // 1. Apply Optimistic Update immediately
  writeSavedCache(WISHLIST_KEY, optimisticItems, SAVED_EVENTS.vendors);

  // 2. Persist with server & rollback on any failure
  const request = exists
    ? fetch(`/api/v1/customer/favorites?vendor_id=${encodeURIComponent(targetId)}`, {
        method: "DELETE",
        credentials: "include",
      })
    : fetch("/api/v1/customer/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ vendor_id: targetId }),
      });

  request
    .then(async (r) => {
      const res = await r.json().catch(() => null);
      if (!r.ok || !res?.success) {
        writeSavedCache(WISHLIST_KEY, initialItems, SAVED_EVENTS.vendors);
        if (r.status === 401 || res?.statusCode === 401) {
          dispatchSavedToast("Please log in as a customer to save vendors.", "error");
        } else {
          dispatchSavedToast(
            res?.error?.message || "Could not update saved vendor. Please try again.",
            "error"
          );
        }
      }
    })
    .catch(() => {
      writeSavedCache(WISHLIST_KEY, initialItems, SAVED_EVENTS.vendors);
      dispatchSavedToast("Network error while saving vendor. Restored previous state.", "error");
    });

  return !exists;
}

export function removeWishlistItem(id: string | number): WishlistItem[] {
  if (typeof window === "undefined") return [];
  const targetId = String(id || "").trim();
  const initialItems = getWishlistItems();
  const updatedItems = initialItems.filter((i) => String(i.id) !== targetId);

  writeSavedCache(WISHLIST_KEY, updatedItems, SAVED_EVENTS.vendors);

  fetch(`/api/v1/customer/favorites?vendor_id=${encodeURIComponent(targetId)}`, {
    method: "DELETE",
    credentials: "include",
  })
    .then(async (r) => {
      const res = await r.json().catch(() => null);
      if (!r.ok || !res?.success) {
        writeSavedCache(WISHLIST_KEY, initialItems, SAVED_EVENTS.vendors);
        dispatchSavedToast(
          res?.error?.message || "Could not remove saved vendor. Please try again.",
          "error"
        );
      }
    })
    .catch(() => {
      writeSavedCache(WISHLIST_KEY, initialItems, SAVED_EVENTS.vendors);
      dispatchSavedToast("Network error while removing saved vendor.", "error");
    });

  return updatedItems;
}
