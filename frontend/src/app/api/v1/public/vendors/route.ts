import { NextResponse } from "next/server";
import { getSupabaseConfig, getSupabaseConfigError, supabasePublicFetch } from "@/lib/supabase";
import { normalizeCategory } from "@/lib/categories";
import { mapPublicVendor } from "@/lib/vendorMapper";
import { getCachedPublicVendors, setCachedPublicVendors } from "@/lib/publicVendorsCache";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const CATEGORY_SYNONYMS: Record<string, string[]> = {
  venues: ["venues", "wedding-venue", "wedding-venues", "venue"],
  "wedding-venue": ["venues", "wedding-venue", "wedding-venues", "venue"],
  "wedding-venues": ["venues", "wedding-venue", "wedding-venues", "venue"],
  venue: ["venues", "wedding-venue", "wedding-venues", "venue"],
  makeup: ["makeup", "makeup-artist", "bridal-makeup", "makeup-artists"],
  "makeup-artists": ["makeup", "makeup-artist", "bridal-makeup", "makeup-artists"],
  "makeup-artist": ["makeup", "makeup-artist", "bridal-makeup", "makeup-artists"],
  "bridal-makeup": ["makeup", "makeup-artist", "bridal-makeup", "makeup-artists"],
  photographers: ["photographers", "photographer", "videographer", "videographers", "videography"],
  photographer: ["photographers", "photographer", "videographer", "videographers", "videography"],
  videographers: ["photographers", "photographer", "videographer", "videographers", "videography"],
  videographer: ["photographers", "photographer", "videographer", "videographers", "videography"],
  catering: ["catering", "caterer", "caterers", "catering-food", "catering-and-food"],
  caterer: ["catering", "caterer", "caterers", "catering-food", "catering-and-food"],
  "catering-food": ["catering", "caterer", "caterers", "catering-food", "catering-and-food"],
  "decor-planning": ["decorators", "decorator", "planners", "wedding-planner", "flower-decoration", "decor-planning", "decor"],
  decorators: ["decorators", "decorator", "planners", "wedding-planner", "flower-decoration", "decor-planning", "decor"],
  decorator: ["decorators", "decorator", "planners", "wedding-planner", "flower-decoration", "decor-planning", "decor"],
  "bridal-wear": ["bridal-studio", "bridal-wear", "bridal-boutique", "boutiques", "brides-story", "bridal_studio", "bridalwear"],
  "bridal-boutique": ["bridal-studio", "bridal-wear", "bridal-boutique", "boutiques", "brides-story", "bridal_studio", "bridalwear"],
  "bridal-studio": ["bridal-studio", "bridal-wear", "bridal-boutique", "boutiques", "brides-story", "bridal_studio", "bridalwear"],
  "brides-story": ["bridal-studio", "bridal-wear", "bridal-boutique", "boutiques", "brides-story", "bridal_studio", "bridalwear"],
  boutiques: ["bridal-studio", "bridal-wear", "bridal-boutique", "boutiques", "brides-story", "bridal_studio", "bridalwear"],
  jewellery: ["jewellery", "jewellery-store", "jewelry"],
  "jewellery-store": ["jewellery", "jewellery-store", "jewelry"],
  jewelry: ["jewellery", "jewellery-store", "jewelry"],
  "mehendi-artists": ["mehndi", "mehendi-artist", "mehendi-artists", "mehendi"],
  "mehendi-artist": ["mehndi", "mehendi-artist", "mehendi-artists", "mehendi"],
  mehendi: ["mehndi", "mehendi-artist", "mehendi-artists", "mehendi"],
  mehndi: ["mehndi", "mehendi-artist", "mehendi-artists", "mehendi"],
  invitations: ["invitations", "invitation-designer", "invitation", "digital-invitations", "e-invites"],
  invitation: ["invitations", "invitation-designer", "invitation", "digital-invitations", "e-invites"],
  "invitation-designer": ["invitations", "invitation-designer", "invitation", "digital-invitations", "e-invites"],
  "digital-invitations": ["invitations", "invitation-designer", "invitation", "digital-invitations", "e-invites"],
  "e-invites": ["invitations", "invitation-designer", "invitation", "digital-invitations", "e-invites"],
  "groom-wear": ["groom-studio", "groom-wear", "grooms-story", "groom_studio", "groomwear"],
  "groom-studio": ["groom-studio", "groom-wear", "grooms-story", "groom_studio", "groomwear"],
  "grooms-story": ["groom-studio", "groom-wear", "grooms-story", "groom_studio", "groomwear"],
  "wedding-studio": ["wedding-studio", "wedding-story", "wedding_studio"],
  "wedding-story": ["wedding-studio", "wedding-story", "wedding_studio"],
  "djs-bands": ["djs-bands", "entertainment", "wedding-entertainment-legacy", "choreographer"],
  entertainment: ["djs-bands", "entertainment", "wedding-entertainment-legacy", "choreographer"],
  "cake-designer": ["cake-designer", "cakes"],
  "car-rental": ["car-rental"],
};

function getMatchingSlugs(inputSlug: string): string[] {
  const norm = (inputSlug || "").toLowerCase().trim();
  if (CATEGORY_SYNONYMS[norm]) return CATEGORY_SYNONYMS[norm];
  for (const [key, synonyms] of Object.entries(CATEGORY_SYNONYMS)) {
    if (key === norm || synonyms.includes(norm) || norm.includes(key)) {
      return synonyms;
    }
  }
  return [norm];
}

let cachedCategories: { data: any[]; timestamp: number } | null = null;
const CAT_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function getCachedVendorCategories(): Promise<any[]> {
  const now = Date.now();
  if (cachedCategories && now - cachedCategories.timestamp < CAT_CACHE_TTL) {
    return cachedCategories.data;
  }
  try {
    const catRes = await supabasePublicFetch(`vendor_categories?select=id,name,slug`);
    if (catRes.error) throw catRes.error;
    const data = Array.isArray(catRes.data) ? catRes.data : [];
    cachedCategories = { data, timestamp: now };
    return data;
  } catch (err) {
    if (cachedCategories?.data) return cachedCategories.data;
    throw err;
  }
}

let cachedPublicVendorsMap = new Map<string, { payload: any; timestamp: number }>();
const PUBLIC_VENDORS_CACHE_TTL = 30 * 1000;

export async function GET(req: Request) {
  const startTime = Date.now();
  try {
    const reqUrl = new URL(req.url);
    const { searchParams } = reqUrl;
    const vendorIdParam = searchParams.get("id") || "";
    const cacheKey = reqUrl.searchParams.toString();
    if (!vendorIdParam) {
      const hit = cachedPublicVendorsMap.get(cacheKey);
      if (hit && Date.now() - hit.timestamp < PUBLIC_VENDORS_CACHE_TTL) {
        return NextResponse.json(hit.payload, {
          status: 200,
          headers: {
            "Cache-Control": "public, max-age=15, s-maxage=30, stale-while-revalidate=120",
          },
        });
      }
    }
    const cacheKey = reqUrl.searchParams.toString();
    if (!vendorIdParam) {
      const cached = getCachedPublicVendors(cacheKey);
      if (cached) {
        return NextResponse.json(cached, {
          status: 200,
          headers: {
            "Cache-Control": "no-store, max-age=0",
          },
        });
      }
    }
    const categorySlug = searchParams.get("category") || searchParams.get("categorySlug") || searchParams.get("category_slug") || "";
    const city = searchParams.get("city") || "";
    const search = searchParams.get("search") || "";
    const minRating = Number(searchParams.get("rating") || 0);
    const limit = Number(searchParams.get("limit") || 100);
    const offset = Number(searchParams.get("offset") || 0);

    const { url, serviceKey, anonKey } = getSupabaseConfig();
    const configError = !url || (!serviceKey && !anonKey)
      ? getSupabaseConfigError({ anon: true }) || "Missing Supabase credentials."
      : null;

    if (configError) {
      return NextResponse.json(
        { success: false, statusCode: 503, error: { code: "CONFIG_ERROR", message: configError } },
        { status: 503 }
      );
    }

    // A vendor is public only after both account approval and profile publication.
    let filter = `deleted_at=is.null&status=eq.active&publication_status=eq.published`;

    // Add category filter if provided
    if (categorySlug && categorySlug.toLowerCase() !== "all") {
      const targetNorm = normalizeCategory(categorySlug);
      const targetCanonicalSlug = targetNorm?.slug || categorySlug.toLowerCase().trim();
      const matchingSlugs = getMatchingSlugs(targetCanonicalSlug);
      const allCats = await getCachedVendorCategories();
      const matchedCatIds = allCats
        .filter((c: any) => {
          const cNorm = normalizeCategory(c.id || c.slug || c.name);
          if (cNorm && targetNorm && cNorm.slug === targetNorm.slug) return true;
          const rawSlug = (c.slug || "").toLowerCase();
          const cleanSlug = rawSlug.replace(/-\d+$/, "");
          const cName = (c.name || "").toLowerCase();
          return (
            matchingSlugs.includes(rawSlug) ||
            matchingSlugs.includes(cleanSlug) ||
            matchingSlugs.some((ms) => rawSlug.includes(ms) || cleanSlug.includes(ms) || cName.includes(ms.replace(/-/g, " ")))
          );
        })
        .map((c: any) => c.id);

      if (matchedCatIds.length > 0) {
        filter += `&category_id=in.(${matchedCatIds.map((id: string) => encodeURIComponent(id)).join(",")})`;
      } else {
        filter += `&category_id=eq.00000000-0000-0000-0000-000000000000`;
      }
    }

    if (vendorIdParam) {
      filter += `&id=eq.${encodeURIComponent(vendorIdParam)}`;
    }

    // Public read-only query; uses server service role when valid and safely falls back to anon key.
    // Keep both the publication gate and selected columns explicit; never return raw Supabase rows to callers.
    const endpoint = `vendors?${filter}&select=id,vendor_code,status,publication_status,is_verified,created_at,vendor_categories(id,name,slug),vendor_profiles(id,vendor_id,business_name,slug,tagline,about,city,state,rating,review_count,starting_price,logo_media_id,cover_media_id,logo_media:media!logo_media_id(cdn_url),cover_media:media!cover_media_id(cdn_url)),vendor_services(id,name,base_price,pricing_type),vendor_gallery(id,media(cdn_url)),vendor_social_links(platform,url),catering_details(*)&order=created_at.desc&limit=${limit}&offset=${offset}`;

    const res = await supabasePublicFetch(endpoint);
    console.log(`[DB:FETCH] public_vendors filter=${filter} rows=${Array.isArray(res.data) ? res.data.length : 0} ms=${Date.now() - startTime}`);

    if (res.error || !Array.isArray(res.data)) {
      console.error("[PUBLIC_VENDORS_API] Supabase query failed:", res.error?.message || "Invalid response");
      return NextResponse.json(
        { success: false, statusCode: 502, error: { code: "VENDOR_QUERY_FAILED", message: "Vendor listings are temporarily unavailable." } },
        { status: 502 }
      );
    }

    let items = res.data.map((v: any) => {
      const profile =
        Array.isArray(v.vendor_profiles) && v.vendor_profiles.length > 0
          ? v.vendor_profiles[0]
          : v.vendor_profiles && typeof v.vendor_profiles === "object"
            ? v.vendor_profiles
            : {};
      const gallery = Array.isArray(v.vendor_gallery) ? v.vendor_gallery : [];
      const services = Array.isArray(v.vendor_services) ? v.vendor_services : [];
      const socialList = Array.isArray(v.vendor_social_links) ? v.vendor_social_links : [];
      const cateringDetail = Array.isArray(v.catering_details) && v.catering_details.length > 0 ? v.catering_details[0] : {};

      const galleryCover = gallery.length > 0 ? (gallery[0]?.media?.cdn_url || "") : "";
      const coverImg = profile.cover_media?.cdn_url || profile.cover_image || galleryCover || "";
      const logoImg = profile.logo_media?.cdn_url || profile.logo_url || coverImg || "";
      const validServicePrices = services.map((s: any) => Number(s.base_price || 0)).filter((p: number) => Number.isFinite(p) && p > 0);
      const startingPrice = validServicePrices.length > 0 ? Math.min(...validServicePrices) : (profile.starting_price || 0);

      const instagram = socialList.find((s: any) => s.platform === "instagram")?.url || "";
      const facebook = socialList.find((s: any) => s.platform === "facebook")?.url || "";
      const youtube = socialList.find((s: any) => s.platform === "youtube")?.url || "";
      const website = socialList.find((s: any) => s.platform === "website")?.url || "";

      const mapped = mapPublicVendor({
        ...v,
        vendor_profiles: profile,
        vendor_services: services,
        id: v.id,
        vendorCode: v.vendor_code,
        slug: profile.slug || v.vendor_code || v.id,
        name: profile.business_name,
        city: profile.city,
        district: profile.district,
        state: profile.state,
        rating: profile.rating,
        reviewCount: profile.review_count,
        startingPrice: startingPrice > 0 ? startingPrice : profile.starting_price,
        logo: logoImg,
        coverImage: coverImg,
      });

      return {
        id: v.id,
        vendorCode: v.vendor_code,
        slug: mapped.slug,
        name: profile.business_name || "Unnamed Vendor",
        category: mapped.category,
        categorySlug: mapped.categorySlug,
        city: mapped.city,
        district: mapped.district,
        state: mapped.state,
        rating: mapped.rating,
        reviewCount: mapped.reviewCount,
        startingPrice: mapped.startingPrice,
        logo: logoImg,
        logoUrl: logoImg,
        profileImage: logoImg,
        coverImage: coverImg,
        about: profile.about || "",
        tagline: profile.tagline || "",
        instagram,
        facebook,
        youtube,
        website,
        cuisineTypes: cateringDetail.cuisine_types || cateringDetail.cuisines_offered || profile.cuisine_types || [],
        serviceTypes: cateringDetail.service_types || profile.service_types || [],
        serviceLocations: cateringDetail.service_locations || profile.service_locations || [],
        guestCapacity:
          cateringDetail.guest_capacity ||
          (cateringDetail.min_cater_capacity && cateringDetail.max_cater_capacity
            ? `${cateringDetail.min_cater_capacity} - ${cateringDetail.max_cater_capacity} Guests`
            : cateringDetail.max_cater_capacity
              ? `Up to ${cateringDetail.max_cater_capacity} Guests`
              : "") ||
          profile.guest_capacity ||
          "",
        cateringSpecialities: cateringDetail.catering_specialities || profile.catering_specialities || [],
        isVerified: Boolean(v.is_verified),
        membershipBadge: "Verified",
      };
    });

    // In-memory filters for search and rating
    if (city) {
      items = items.filter((item: any) => item.city.toLowerCase().includes(city.toLowerCase()));
    }
    if (search) {
      items = items.filter(
        (item: any) =>
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          item.category.toLowerCase().includes(search.toLowerCase()) ||
          item.city.toLowerCase().includes(search.toLowerCase())
      );
    }
    if (minRating > 0) {
      items = items.filter((item: any) => item.rating >= minRating);
    }

    const payload = {
      success: true,
      statusCode: 200,
      data: items,
      count: items.length,
    };
    if (!vendorIdParam) {
      if (cachedPublicVendorsMap.size > 40) cachedPublicVendorsMap.clear();
      cachedPublicVendorsMap.set(cacheKey, { payload, timestamp: Date.now() });
    }

    const payload = {
      success: true,
      statusCode: 200,
      data: items,
      count: items.length,
    };
    if (!vendorIdParam) {
      setCachedPublicVendors(cacheKey, payload);
    }

    return NextResponse.json(
      payload,
      {
        status: 200,
        headers: {
          "Cache-Control": vendorIdParam
            ? "no-store, max-age=0"
            : "public, max-age=15, s-maxage=30, stale-while-revalidate=120",
        },
      }
    );
  } catch (err: any) {
    console.error("[PUBLIC_VENDORS_API] Error:", err);
    return NextResponse.json(
      { success: false, statusCode: 502, error: { code: "VENDOR_QUERY_FAILED", message: "Vendor listings are temporarily unavailable." } },
      { status: 502 }
    );
  }
}
