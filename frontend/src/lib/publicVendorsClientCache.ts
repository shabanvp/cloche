"use client";

const RAW_PUBLIC_VENDORS_KEY = "cloche_raw_public_vendors_v1";
const RAW_PUBLIC_VENDORS_TTL_MS = 60 * 1000;

let memoryRawVendors: { items: any[]; ts: number } | null = null;

export function setSharedRawPublicVendors(items: any[]): void {
  if (!Array.isArray(items) || items.length === 0) return;
  const entry = { items, ts: Date.now() };
  memoryRawVendors = entry;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(RAW_PUBLIC_VENDORS_KEY, JSON.stringify(entry));
    } catch {}
  }
}

export function getSharedRawPublicVendors(): any[] | null {
  if (memoryRawVendors && Date.now() - memoryRawVendors.ts < RAW_PUBLIC_VENDORS_TTL_MS) {
    return memoryRawVendors.items;
  }
  if (typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem(RAW_PUBLIC_VENDORS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && Date.now() - Number(parsed.ts || 0) < RAW_PUBLIC_VENDORS_TTL_MS) {
          memoryRawVendors = parsed;
          return parsed.items;
        }
      }
    } catch {}
  }
  return null;
}

const CATEGORY_FILTER_TOKENS: Record<string, string[]> = {
  venues: ["venue"],
  photographers: ["photo", "video"],
  makeup: ["makeup"],
  "makeup-artists": ["makeup"],
  "bridal-wear": ["bridal", "boutique"],
  "bridal-studio": ["bridal", "boutique"],
  "groom-wear": ["groom"],
  "groom-studio": ["groom"],
  "wedding-studio": ["wedding-studio", "wedding-story", "wedding studio"],
  catering: ["cater"],
  "decor-planning": ["decor", "planner", "flower"],
  jewellery: ["jewel"],
  "mehendi-artists": ["mehendi", "mehndi"],
  mehendi: ["mehendi", "mehndi"],
  invitations: ["invit", "e-invite", "card"],
};

export function getSharedRawVendorsForCategory(categorySlug: string): any[] | null {
  const all = getSharedRawPublicVendors();
  if (!all) return null;
  const norm = (categorySlug || "").toLowerCase().trim();
  if (!norm || norm === "all") return all;
  const tokens = CATEGORY_FILTER_TOKENS[norm] || [norm.replace(/-/g, " ")];
  return all.filter((item) => {
    const slug = String(item?.categorySlug || item?.category_slug || "").toLowerCase();
    const cat = String(item?.category || "").toLowerCase();
    return tokens.some((t) => slug.includes(t) || cat.includes(t));
  });
}
