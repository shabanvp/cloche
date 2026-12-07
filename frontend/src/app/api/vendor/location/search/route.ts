import { NextResponse } from "next/server";
import { requireAuthenticatedPhotographer } from "@/lib/photographerAuth";
import {
  findBuiltInLocationMatches,
  type PlaceSearchSuggestion,
} from "@/lib/locationUtils";

export async function GET(req: Request) {
  const { response } = await requireAuthenticatedPhotographer(req);
  if (response) return response;

  const { searchParams } = new URL(req.url);
  const query = String(searchParams.get("q") || "").trim();

  if (!query || query.length < 2) {
    return NextResponse.json({
      success: true,
      data: findBuiltInLocationMatches(query),
    });
  }

  const builtIn = findBuiltInLocationMatches(query);
  const results: PlaceSearchSuggestion[] = [...builtIn];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&countrycodes=in&q=${encodeURIComponent(
      query
    )}`;
    const res = await fetch(nomUrl, {
      headers: {
        "User-Agent": "ClocheWeddingMarketplace/1.0 (partner-portal)",
        Accept: "application/json",
      },
      signal: controller.signal,
    }).catch(() => null);
    clearTimeout(timer);

    if (res && res.ok) {
      const json = (await res.json().catch(() => [])) as any[];
      if (Array.isArray(json)) {
        for (const item of json) {
          const lat = Number(item.lat);
          const lng = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
          const addr = item.address || {};
          const area =
            addr.suburb ||
            addr.neighbourhood ||
            addr.road ||
            addr.town ||
            addr.village ||
            "";
          const city =
            addr.city ||
            addr.town ||
            addr.state_district ||
            addr.county ||
            "";
          const state = addr.state || "";
          const pincode = addr.postcode || "";
          const label = String(item.display_name || [area, city, state].filter(Boolean).join(", "));
          const alreadyExists = results.some(
            (r) => Math.abs(r.lat - lat) < 0.002 && Math.abs(r.lng - lng) < 0.002
          );
          if (!alreadyExists) {
            results.push({
              label,
              area: String(area),
              city: String(city),
              state: String(state),
              pincode: String(pincode),
              lat: Number(lat.toFixed(6)),
              lng: Number(lng.toFixed(6)),
              source: "nominatim",
            });
          }
        }
      }
    }
  } catch {
    // Non-fatal fallback to built-in Kerala & metro directory
  }

  return NextResponse.json({
    success: true,
    data: results.slice(0, 6),
  });
}
