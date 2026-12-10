"use client";

export interface PendingVendorPreview {
  href?: string;
  name: string;
  category?: string;
  city?: string;
  image?: string;
  rating?: number;
  reviewCount?: number;
  startingPrice?: string;
  ts: number;
}

const PREVIEW_KEY = "cloche_pending_vendor_preview_v1";
const PREVIEW_TTL_MS = 30 * 1000;
let memoryPreview: PendingVendorPreview | null = null;

export function savePendingVendorPreview(preview: Omit<PendingVendorPreview, "ts">): void {
  const entry: PendingVendorPreview = { ...preview, ts: Date.now() };
  memoryPreview = entry;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(entry));
    } catch {}
  }
}

export function readPendingVendorPreview(): PendingVendorPreview | null {
  if (memoryPreview && Date.now() - memoryPreview.ts < PREVIEW_TTL_MS) {
    return memoryPreview;
  }
  if (typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem(PREVIEW_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.name && Date.now() - Number(parsed.ts || 0) < PREVIEW_TTL_MS) {
          memoryPreview = parsed;
          return parsed;
        }
      }
    } catch {}
  }
  return null;
}
