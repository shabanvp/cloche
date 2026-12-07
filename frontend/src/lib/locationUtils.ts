export interface VendorLocationInput {
  building?: string | null;
  road?: string | null;
  area?: string | null;
  landmark?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  googleMapsUrl?: string | null;
  googleMaps?: string | null;
  businessName?: string | null;
}

export interface PlaceSearchSuggestion {
  label: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  lat: number;
  lng: number;
  source: "nominatim" | "directory";
}

export const BUILT_IN_LOCATION_HUBS: PlaceSearchSuggestion[] = [
  { label: "Marine Drive, Kochi, Kerala", area: "Marine Drive", city: "Kochi", state: "Kerala", pincode: "682031", lat: 9.9816, lng: 76.2755, source: "directory" },
  { label: "MG Road, Ernakulam, Kochi, Kerala", area: "MG Road, Ernakulam", city: "Kochi", state: "Kerala", pincode: "682016", lat: 9.9672, lng: 76.2891, source: "directory" },
  { label: "Edappally, Kochi, Kerala", area: "Edappally", city: "Kochi", state: "Kerala", pincode: "682024", lat: 10.0261, lng: 76.3125, source: "directory" },
  { label: "Kakkanad, Kochi, Kerala", area: "Kakkanad", city: "Kochi", state: "Kerala", pincode: "682030", lat: 10.0159, lng: 76.3419, source: "directory" },
  { label: "Fort Kochi, Kochi, Kerala", area: "Fort Kochi", city: "Kochi", state: "Kerala", pincode: "682001", lat: 9.9658, lng: 76.2421, source: "directory" },
  { label: "Kowdiar, Thiruvananthapuram, Kerala", area: "Kowdiar", city: "Thiruvananthapuram", state: "Kerala", pincode: "695003", lat: 8.5241, lng: 76.9609, source: "directory" },
  { label: "MG Road, Thiruvananthapuram, Kerala", area: "MG Road", city: "Thiruvananthapuram", state: "Kerala", pincode: "695001", lat: 8.4962, lng: 76.9498, source: "directory" },
  { label: "Mavoor Road, Kozhikode, Kerala", area: "Mavoor Road", city: "Kozhikode", state: "Kerala", pincode: "673004", lat: 11.2588, lng: 75.7804, source: "directory" },
  { label: "Swaraj Round, Thrissur, Kerala", area: "Swaraj Round", city: "Thrissur", state: "Kerala", pincode: "680001", lat: 10.5276, lng: 76.2144, source: "directory" },
  { label: "Baker Junction, Kottayam, Kerala", area: "Baker Junction", city: "Kottayam", state: "Kerala", pincode: "686001", lat: 9.5916, lng: 76.5222, source: "directory" },
  { label: "Chinnakada, Kollam, Kerala", area: "Chinnakada", city: "Kollam", state: "Kerala", pincode: "691001", lat: 8.8879, lng: 76.5955, source: "directory" },
  { label: "Palakkad Town, Palakkad, Kerala", area: "Court Road", city: "Palakkad", state: "Kerala", pincode: "678001", lat: 10.7867, lng: 76.6548, source: "directory" },
  { label: "Perinthalmanna, Malappuram, Kerala", area: "Perinthalmanna", city: "Malappuram", state: "Kerala", pincode: "679322", lat: 10.9760, lng: 76.2254, source: "directory" },
  { label: "Kannur Town, Kannur, Kerala", area: "Fort Road", city: "Kannur", state: "Kerala", pincode: "670001", lat: 11.8745, lng: 75.3704, source: "directory" },
  { label: "Indiranagar, Bengaluru, Karnataka", area: "Indiranagar", city: "Bengaluru", state: "Karnataka", pincode: "560038", lat: 12.9784, lng: 77.6408, source: "directory" },
  { label: "T Nagar, Chennai, Tamil Nadu", area: "T Nagar", city: "Chennai", state: "Tamil Nadu", pincode: "600017", lat: 13.0418, lng: 80.2341, source: "directory" },
  { label: "Bandra West, Mumbai, Maharashtra", area: "Bandra West", city: "Mumbai", state: "Maharashtra", pincode: "400050", lat: 19.0596, lng: 72.8295, source: "directory" },
  { label: "Mehrauli, New Delhi, Delhi", area: "Mehrauli", city: "New Delhi", state: "Delhi", pincode: "110030", lat: 28.5245, lng: 77.1855, source: "directory" },
];

export function parseCoordinateNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  if (Math.abs(num) > 180) return null;
  return Number(num.toFixed(6));
}

export function isValidLatLng(lat: number | null, lng: number | null): boolean {
  return (
    lat !== null &&
    lng !== null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

/**
 * Extracts latitude and longitude from common Google Maps URL formats or "lat, lng" pairs.
 */
export function parseGoogleMapsCoordinates(input?: string | null): { lat: number; lng: number } | null {
  const raw = String(input || "").trim();
  if (!raw) return null;

  const patterns = [
    /@(-?\d{1,3}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/,
    /[?&](?:q|query|ll|center|destination)=(-?\d{1,3}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/i,
    /!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/,
    /^\s*(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/,
  ];

  for (const regex of patterns) {
    const match = raw.match(regex);
    if (match?.[1] && match?.[2]) {
      const lat = parseCoordinateNumber(match[1]);
      const lng = parseCoordinateNumber(match[2]);
      if (isValidLatLng(lat, lng) && lat !== null && lng !== null && Math.abs(lat) <= 90) {
        return { lat, lng };
      }
    }
  }
  return null;
}

export function formatStructuredAddress(input: VendorLocationInput): string {
  const streetParts = [
    input.building,
    input.road,
    input.area,
    input.landmark,
  ]
    .map((s) => String(s || "").trim())
    .filter(Boolean);

  const fallbackLines = [input.addressLine1, input.addressLine2]
    .map((s) => String(s || "").trim())
    .filter(Boolean);

  const primaryParts = streetParts.length > 0 ? streetParts : fallbackLines;
  const tailParts = [input.city, input.state, input.pincode]
    .map((s) => String(s || "").trim())
    .filter(Boolean);

  const combined = primaryParts.length > 0
    ? [...primaryParts, ...tailParts]
    : [String(input.address || "").trim(), ...tailParts].filter(Boolean);

  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const part of combined) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(part);
    }
  }
  return deduped.join(", ");
}

export function resolveVendorCoordinates(input: VendorLocationInput): { lat: number; lng: number } | null {
  const lat = parseCoordinateNumber(input.latitude);
  const lng = parseCoordinateNumber(input.longitude);
  if (isValidLatLng(lat, lng) && lat !== null && lng !== null && Math.abs(lat) <= 90) {
    return { lat, lng };
  }
  const fromUrl = parseGoogleMapsCoordinates(input.googleMapsUrl || input.googleMaps);
  if (fromUrl) return fromUrl;
  return null;
}

/**
 * Returns a Google Maps URL that opens Directions mode directly with the vendor's saved location as destination.
 */
export function buildGoogleMapsDirectionsUrl(input: VendorLocationInput): string {
  const coords = resolveVendorCoordinates(input);
  if (coords) {
    return `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`;
  }

  const rawMapsUrl = String(input.googleMapsUrl || input.googleMaps || "").trim();
  const formattedAddress = formatStructuredAddress(input);
  const destinationQuery = formattedAddress || String(input.businessName || "").trim();

  if (destinationQuery) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destinationQuery)}`;
  }

  if (/^https?:\/\//i.test(rawMapsUrl)) {
    return rawMapsUrl;
  }

  return "";
}

/**
 * Returns a pin / search Google Maps URL and embed iframe URL suitable for interactive map display.
 */
export function buildGoogleMapsPinUrl(input: VendorLocationInput): string {
  const coords = resolveVendorCoordinates(input);
  if (coords) {
    return `https://www.google.com/maps?q=${coords.lat},${coords.lng}`;
  }
  const rawMapsUrl = String(input.googleMapsUrl || input.googleMaps || "").trim();
  if (/^https?:\/\//i.test(rawMapsUrl)) {
    return rawMapsUrl;
  }
  const query = formatStructuredAddress(input) || String(input.businessName || "").trim();
  return query ? `https://www.google.com/maps?q=${encodeURIComponent(query)}` : "";
}

export function buildGoogleMapsEmbedUrl(input: VendorLocationInput): string {
  const coords = resolveVendorCoordinates(input);
  if (coords) {
    return `https://maps.google.com/maps?q=${coords.lat},${coords.lng}&z=15&output=embed`;
  }
  const query = formatStructuredAddress(input) || String(input.businessName || "").trim();
  if (!query) return "";
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=14&output=embed`;
}

export function findBuiltInLocationMatches(query: string): PlaceSearchSuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return BUILT_IN_LOCATION_HUBS.slice(0, 6);
  const tokens = q.split(/[\s,]+/).filter(Boolean);
  return BUILT_IN_LOCATION_HUBS.filter((hub) => {
    const haystack = `${hub.label} ${hub.area} ${hub.city} ${hub.state} ${hub.pincode}`.toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  }).slice(0, 6);
}
