"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Compass,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Search,
} from "lucide-react";
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsPinUrl,
  formatStructuredAddress,
  isValidLatLng,
  parseCoordinateNumber,
  parseGoogleMapsCoordinates,
  type PlaceSearchSuggestion,
} from "@/lib/locationUtils";
import { getVendorPortalCategoryMeta } from "@/lib/vendorPortalMeta";
import type { PhotographerProfileData } from "../types";

interface Props {
  profile: PhotographerProfileData | null;
  onRefresh: () => Promise<void>;
  showToast: (msg: string, type?: "success" | "error") => void;
}

const DEFAULT_MAP_CENTER = { lat: 9.9816, lng: 76.2999 }; // Kochi, Kerala

function latLngToWorldPixel(lat: number, lng: number, zoom: number) {
  const scale = 256 * Math.pow(2, zoom);
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const x = ((lng + 180) / 360) * scale;
  const y =
    (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function worldPixelToLatLng(px: number, py: number, zoom: number) {
  const scale = 256 * Math.pow(2, zoom);
  const lng = (px / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * py) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return {
    lat: Number(Math.max(-85.0511, Math.min(85.0511, lat)).toFixed(6)),
    lng: Number(Math.max(-180, Math.min(180, lng)).toFixed(6)),
  };
}

export function VendorLocationSection({ profile, onRefresh, showToast }: Props) {
  const portalMeta = getVendorPortalCategoryMeta(
    profile?.categorySlug,
    profile?.categoryName
  );

  const initialLat = parseCoordinateNumber(profile?.latitude);
  const initialLng = parseCoordinateNumber(profile?.longitude);
  const hasSavedPin = isValidLatLng(initialLat, initialLng);

  const [building, setBuilding] = useState(
    profile?.building || profile?.addressLine1 || ""
  );
  const [road, setRoad] = useState(profile?.road || "");
  const [area, setArea] = useState(profile?.area || profile?.addressLine2 || "");
  const [landmark, setLandmark] = useState(profile?.landmark || "");
  const [city, setCity] = useState(profile?.city || "");
  const [stateName, setStateName] = useState(profile?.state || "");
  const [pincode, setPincode] = useState(profile?.pincode || "");
  const [googleMapsUrl, setGoogleMapsUrl] = useState(
    profile?.googleMapsUrl || ""
  );
  const [latitude, setLatitude] = useState<number | null>(
    hasSavedPin ? initialLat : null
  );
  const [longitude, setLongitude] = useState<number | null>(
    hasSavedPin ? initialLng : null
  );

  // Map picker UI state
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(
    hasSavedPin && initialLat !== null && initialLng !== null
      ? { lat: initialLat, lng: initialLng }
      : DEFAULT_MAP_CENTER
  );
  const [zoom, setZoom] = useState(hasSavedPin ? 15 : 12);
  const [mapMode, setMapMode] = useState<"picker" | "google">("picker");
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<PlaceSearchSuggestion[]>([]);
  const [locatingGps, setLocatingGps] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const mapBoxRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState({ width: 640, height: 320 });
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    moved: boolean;
    startCenter: { lat: number; lng: number };
  }>({
    active: false,
    startX: 0,
    startY: 0,
    moved: false,
    startCenter: DEFAULT_MAP_CENTER,
  });

  useEffect(() => {
    const el = mapBoxRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect?.width && rect?.height) {
        setBoxSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const formattedAddress = useMemo(
    () =>
      formatStructuredAddress({
        building,
        road,
        area,
        landmark,
        city,
        state: stateName,
        pincode,
      }),
    [building, road, area, landmark, city, stateName, pincode]
  );

  const directionsUrl = useMemo(
    () =>
      buildGoogleMapsDirectionsUrl({
        latitude,
        longitude,
        googleMapsUrl,
        address: formattedAddress,
        city,
        state: stateName,
        businessName: profile?.businessName,
      }),
    [
      latitude,
      longitude,
      googleMapsUrl,
      formattedAddress,
      city,
      stateName,
      profile?.businessName,
    ]
  );

  const embedUrl = useMemo(
    () =>
      buildGoogleMapsEmbedUrl({
        latitude,
        longitude,
        googleMapsUrl,
        address: formattedAddress,
        city,
        state: stateName,
        businessName: profile?.businessName,
      }),
    [
      latitude,
      longitude,
      googleMapsUrl,
      formattedAddress,
      city,
      stateName,
      profile?.businessName,
    ]
  );

  const applyCoordinates = (lat: number, lng: number, recenter = true) => {
    const cleanLat = Number(lat.toFixed(6));
    const cleanLng = Number(lng.toFixed(6));
    setLatitude(cleanLat);
    setLongitude(cleanLng);
    setGoogleMapsUrl(`https://www.google.com/maps?q=${cleanLat},${cleanLng}`);
    if (recenter) {
      setMapCenter({ lat: cleanLat, lng: cleanLng });
      if (zoom < 14) setZoom(15);
    }
  };

  const handlePlaceSearch = async (queryOverride?: string) => {
    const q = (queryOverride ?? searchQuery).trim();
    if (q.length < 2) {
      showToast("Enter an area, street, landmark, or city to search.", "error");
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(
        `/api/vendor/location/search?q=${encodeURIComponent(q)}`,
        { credentials: "include" }
      );
      const json = await res.json().catch(() => null);
      const list = Array.isArray(json?.data) ? json.data : [];
      setSuggestions(list);
      if (list.length === 0) {
        showToast("No matching locations found. Try adjusting your search or drop pin on the map.", "error");
      }
    } catch {
      showToast("Could not search location right now.", "error");
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSuggestion = (item: PlaceSearchSuggestion) => {
    applyCoordinates(item.lat, item.lng, true);
    if (item.area && !area.trim()) setArea(item.area);
    if (item.city && !city.trim()) setCity(item.city);
    if (item.state && !stateName.trim()) setStateName(item.state);
    if (item.pincode && !pincode.trim()) setPincode(item.pincode);
    setSearchQuery(item.label);
    setSuggestions([]);
    showToast("Map pin updated from selected location", "success");
  };

  const handleLocateGps = () => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      showToast("Geolocation is not supported in this browser.", "error");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        applyCoordinates(pos.coords.latitude, pos.coords.longitude, true);
        showToast("Map pin set to current GPS coordinates", "success");
      },
      () => {
        setLocatingGps(false);
        showToast("Unable to access GPS location. You can drop a pin on the map instead.", "error");
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const handleMapsUrlChange = (val: string) => {
    setGoogleMapsUrl(val);
    const parsed = parseGoogleMapsCoordinates(val);
    if (parsed) {
      setLatitude(parsed.lat);
      setLongitude(parsed.lng);
      setMapCenter(parsed);
      if (zoom < 14) setZoom(15);
    }
  };

  const handleMapPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      startCenter: { ...mapCenter },
    };
  };

  const handleMapPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      drag.moved = true;
      const centerPx = latLngToWorldPixel(
        drag.startCenter.lat,
        drag.startCenter.lng,
        zoom
      );
      const nextLatLng = worldPixelToLatLng(
        centerPx.x - dx,
        centerPx.y - dy,
        zoom
      );
      setMapCenter(nextLatLng);
    }
  };

  const handleMapPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    dragStateRef.current.active = false;
    if (!drag.moved && mapBoxRef.current) {
      const rect = mapBoxRef.current.getBoundingClientRect();
      const offsetX = e.clientX - rect.left - rect.width / 2;
      const offsetY = e.clientY - rect.top - rect.height / 2;
      const centerPx = latLngToWorldPixel(mapCenter.lat, mapCenter.lng, zoom);
      const picked = worldPixelToLatLng(
        centerPx.x + offsetX,
        centerPx.y + offsetY,
        zoom
      );
      applyCoordinates(picked.lat, picked.lng, false);
    }
  };

  // Compute slippy map tiles visible around mapCenter
  const tileData = useMemo(() => {
    const centerPx = latLngToWorldPixel(mapCenter.lat, mapCenter.lng, zoom);
    const leftPx = centerPx.x - boxSize.width / 2;
    const topPx = centerPx.y - boxSize.height / 2;
    const startTileX = Math.floor(leftPx / 256);
    const endTileX = Math.floor((leftPx + boxSize.width) / 256);
    const startTileY = Math.floor(topPx / 256);
    const endTileY = Math.floor((topPx + boxSize.height) / 256);
    const maxTiles = Math.pow(2, zoom);

    const tiles: Array<{ key: string; url: string; left: number; top: number }> = [];
    for (let ty = startTileY; ty <= endTileY; ty++) {
      if (ty < 0 || ty >= maxTiles) continue;
      for (let tx = startTileX; tx <= endTileX; tx++) {
        const wrappedX = ((tx % maxTiles) + maxTiles) % maxTiles;
        tiles.push({
          key: `${zoom}-${tx}-${ty}`,
          url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`,
          left: tx * 256 - leftPx,
          top: ty * 256 - topPx,
        });
      }
    }

    let markerPos: { x: number; y: number } | null = null;
    if (
      latitude !== null &&
      longitude !== null &&
      isValidLatLng(latitude, longitude)
    ) {
      const mPx = latLngToWorldPixel(latitude, longitude, zoom);
      markerPos = { x: mPx.x - leftPx, y: mPx.y - topPx };
    }

    return { tiles, markerPos };
  }, [mapCenter, zoom, boxSize, latitude, longitude]);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!city.trim() && !building.trim() && !formattedAddress) {
      showToast("Please enter at least your shop address or city.", "error");
      return;
    }
    setSaving(true);
    try {
      const addressLine1 =
        [building.trim(), road.trim()].filter(Boolean).join(", ") ||
        city.trim();
      const addressLine2 = [area.trim(), landmark.trim()]
        .filter(Boolean)
        .join(", ");
      const computedPinUrl = buildGoogleMapsPinUrl({
        latitude,
        longitude,
        googleMapsUrl,
        address: formattedAddress,
        city,
        state: stateName,
      });

      const res = await fetch("/api/vendor/photographer/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          building: building.trim(),
          road: road.trim(),
          area: area.trim(),
          landmark: landmark.trim(),
          addressLine1,
          addressLine2,
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
          latitude: latitude !== null ? Number(latitude.toFixed(6)) : null,
          longitude: longitude !== null ? Number(longitude.toFixed(6)) : null,
          googleMapsUrl: googleMapsUrl.trim() || computedPinUrl,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error || "Failed to save location settings.");
      }
      await onRefresh();
      setSavedNotice("Location & Google Maps directions saved to your live profile.");
      showToast(
        "Shop location & Google Maps directions updated on your storefront!",
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to update location.", "error");
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-[#E5E7EB] bg-[#FFFFFF]/50 px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:border-[#0F4C45] focus:bg-white transition-colors";
  const labelCls = "block text-xs font-medium text-[#4B5563] mb-1.5";

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#0F4C45]">
            Location &amp; Google Maps
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Set your exact shop address and map pin so couples can view your location and open Google Maps directions directly from your {portalMeta.categoryLabel} profile.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          data-testid="save-location-btn"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F4C45] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3B2D] disabled:opacity-50 shrink-0 cursor-pointer"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          {saving ? "Saving..." : "Save Location Details"}
        </button>
      </div>

      {savedNotice && (
        <div
          data-testid="location-saved-banner"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Map Search + Interactive Pin Picker */}
      <div className="rounded-2xl border-2 border-[#C8A96A]/65 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#0F4C45] flex items-center gap-2">
              <Compass className="w-4.5 h-4.5 text-[#0F4C45]" />
              Search Location &amp; Adjust Map Pin
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Search a street or locality, drag the map, and click anywhere on the map to drop or adjust your exact storefront pin.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setMapMode("picker")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                mapMode === "picker"
                  ? "bg-[#0F4C45] text-white"
                  : "text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              Pin Adjuster
            </button>
            <button
              type="button"
              onClick={() => setMapMode("google")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                mapMode === "google"
                  ? "bg-[#0F4C45] text-white"
                  : "text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              Google Maps Preview
            </button>
          </div>
        </div>

        {/* Search Input + Actions */}
        <div className="relative flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handlePlaceSearch();
                }
              }}
              placeholder="Search street, area, landmark or city (e.g. MG Road, Kochi)..."
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#FFFFFF]/60 pl-10 pr-4 py-2.5 text-sm text-[#111827] focus:outline-none focus:border-[#0F4C45] focus:bg-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={searching}
              onClick={() => handlePlaceSearch()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B3B2D] disabled:opacity-50 cursor-pointer"
            >
              {searching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              Search Map
            </button>
            <button
              type="button"
              disabled={locatingGps}
              onClick={handleLocateGps}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-semibold text-[#111827] hover:border-[#0F4C45] cursor-pointer"
            >
              {locatingGps ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Crosshair className="w-3.5 h-3.5 text-[#0F4C45]" />
              )}
              Use GPS
            </button>
          </div>
        </div>

        {/* Search Results Dropdown */}
        {suggestions.length > 0 && (
          <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] divide-y divide-[#C8A96A]/25 overflow-hidden">
            {suggestions.map((item, idx) => (
              <button
                key={`${item.lat}-${item.lng}-${idx}`}
                type="button"
                onClick={() => handleSelectSuggestion(item)}
                className="w-full text-left px-4 py-2.5 text-xs hover:bg-white flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 text-[#111827] font-medium truncate">
                  <MapPin className="w-3.5 h-3.5 text-[#0F4C45] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="text-[11px] font-semibold text-[#0F4C45] shrink-0">
                  Select Pin
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Map Canvas or Google Maps Embed */}
        {mapMode === "picker" ? (
          <div className="relative rounded-2xl border-2 border-[#C8A96A]/65 overflow-hidden bg-[#F3F4F6]">
            <div
              ref={mapBoxRef}
              data-testid="interactive-map-picker"
              onPointerDown={handleMapPointerDown}
              onPointerMove={handleMapPointerMove}
              onPointerUp={handleMapPointerUp}
              className="relative w-full h-72 sm:h-80 cursor-crosshair select-none touch-none overflow-hidden"
              style={{
                backgroundImage:
                  "radial-gradient(circle, rgba(15,76,69,0.08) 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            >
              {tileData.tiles.map((t) => (
                <img
                  key={t.key}
                  src={t.url}
                  alt=""
                  draggable={false}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                  style={{ left: t.left, top: t.top, width: 256, height: 256 }}
                  className="absolute max-w-none pointer-events-none select-none"
                />
              ))}

              {/* Pin Marker */}
              {tileData.markerPos && (
                <div
                  style={{
                    left: tileData.markerPos.x,
                    top: tileData.markerPos.y,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-full pointer-events-none z-10 flex flex-col items-center"
                >
                  <div className="px-2 py-0.5 rounded-md bg-[#0F4C45] text-white text-[10px] font-semibold shadow mb-1 whitespace-nowrap">
                    {profile?.businessName || "Your Location Pin"}
                  </div>
                  <div className="w-8 h-8 rounded-full bg-[#0F4C45] border-2 border-white shadow-lg flex items-center justify-center text-[#C8A96A]">
                    <MapPin className="w-4.5 h-4.5 fill-[#C8A96A] text-[#0F4C45]" />
                  </div>
                </div>
              )}
            </div>

            {/* Map Controls Overlay */}
            <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5">
              <button
                type="button"
                aria-label="Zoom in map"
                onClick={() => setZoom((z) => Math.min(18, z + 1))}
                className="w-8 h-8 rounded-lg bg-white/95 border border-[#E5E7EB] shadow flex items-center justify-center text-[#111827] hover:bg-white cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Zoom out map"
                onClick={() => setZoom((z) => Math.max(4, z - 1))}
                className="w-8 h-8 rounded-lg bg-white/95 border border-[#E5E7EB] shadow flex items-center justify-center text-[#111827] hover:bg-white cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#FFFFFF] border-t border-[#E5E7EB] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
              <span>
                {latitude !== null && longitude !== null
                  ? `Pinned Coordinates: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
                  : "Click anywhere on the map to set your shop pin, or search an address above."}
              </span>
              {formattedAddress && (
                <button
                  type="button"
                  onClick={() => handlePlaceSearch(formattedAddress)}
                  className="text-[#0F4C45] font-semibold hover:underline cursor-pointer"
                >
                  Find Pin from Entered Address
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-[#C8A96A]/65 overflow-hidden bg-[#FFFFFF]">
            {embedUrl ? (
              <iframe
                title="Google Maps Location Preview"
                src={embedUrl}
                className="w-full h-72 sm:h-80 border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-[#6B7280] px-4 text-center">
                Enter your address or drop a map pin to preview Google Maps here.
              </div>
            )}
          </div>
        )}

        {/* Exact Coordinates & Google Maps URL */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div>
            <label className={labelCls}>Latitude</label>
            <input
              type="number"
              step="0.000001"
              value={latitude ?? ""}
              onChange={(e) => {
                const v = parseCoordinateNumber(e.target.value);
                setLatitude(v);
                if (v !== null && longitude !== null) {
                  setMapCenter({ lat: v, lng: longitude });
                }
              }}
              placeholder="e.g. 9.981600"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Longitude</label>
            <input
              type="number"
              step="0.000001"
              value={longitude ?? ""}
              onChange={(e) => {
                const v = parseCoordinateNumber(e.target.value);
                setLongitude(v);
                if (latitude !== null && v !== null) {
                  setMapCenter({ lat: latitude, lng: v });
                }
              }}
              placeholder="e.g. 76.275500"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Google Maps Share / Pin Link</label>
            <input
              type="url"
              value={googleMapsUrl}
              onChange={(e) => handleMapsUrlChange(e.target.value)}
              placeholder="Paste Google Maps link (coordinates auto-detected)"
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Full Address Details */}
      <div className="rounded-2xl border-2 border-[#C8A96A]/65 bg-white p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-serif text-lg font-semibold text-[#0F4C45]">
            Shop / Studio Full Address Details
          </h3>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Provide clear building, road, and area details displayed directly on your public profile.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Shop / Building Name &amp; Floor</label>
            <input
              type="text"
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              placeholder="e.g. 2nd Floor, Heritage Arcade"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Road / Street Name</label>
            <input
              type="text"
              value={road}
              onChange={(e) => setRoad(e.target.value)}
              placeholder="e.g. Shanmugham Road, Marine Drive"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Area / Locality</label>
            <input
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g. Ernakulam South"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Nearby Landmark (Optional)</label>
            <input
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="e.g. Opposite Subhash Park"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>City / Town *</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Kochi"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>State *</label>
            <input
              type="text"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="e.g. Kerala"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>PIN Code</label>
            <input
              type="text"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="e.g. 682031"
              className={inputCls}
            />
          </div>
        </div>

        {/* Live Storefront Preview Strip */}
        {(formattedAddress || directionsUrl) && (
          <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F4C45]">
                Public Storefront Location Preview
              </p>
              <p className="text-xs sm:text-sm font-medium text-[#111827]">
                {formattedAddress || "Coordinates pinned on Google Maps"}
              </p>
            </div>
            {directionsUrl && (
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F4C45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3B2D] shrink-0"
              >
                <Navigation className="w-3.5 h-3.5" />
                Test Get Directions
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
