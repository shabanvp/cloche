"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useMemo, useEffect } from "react";
import { savePendingVendorPreview } from "@/lib/vendorPreviewStore";
import {
  ArrowLeft,
  Search,
  Heart,
  Star,
  Users,
  MapPin,
  CheckCircle2,
  X,
} from "lucide-react";
import { BottomNavBar } from "@/components/BottomNavBar";
import { AutocompleteSearch } from "@/components/AutocompleteSearch";
import { Boutique } from "@/types";
import { normalizeCategory } from "@/lib/categories";
import { VendorCardImage } from "@/components/VendorCardImage";
import { PaginationControls } from "@/components/PaginationControls";
import { formatCategory, formatLocation, formatPrice, formatReviews } from "@/lib/format";
import { buildVendorProfileHref } from "@/lib/savedSync";
import { getSharedRawPublicVendors, setSharedRawPublicVendors } from "@/lib/publicVendorsClientCache";

// Authoritative category resolution using verified registered database category
function resolveCategory(boutique: Boutique): string {
  const norm = normalizeCategory((boutique as any).category || (boutique as any).category_id || boutique.tags);
  return formatCategory(norm?.title || (boutique as any).category || boutique.tags);
}

function resolveDetailHref(boutique: Boutique): string {
  const category = (boutique as any).category || (boutique as any).categorySlug || boutique.tags || "";
  return buildVendorProfileHref(String(category), String((boutique as any).slug || boutique.id));
}

const CATEGORY_FILTERS = [
  "All",
  "Photographers",
  "Makeup",
  "Decor",
  "Planners",
  "Catering",
  "Jewellery",
  "Bridal Wear",
  "Groom Wear",
  "Mehendi",
  "Venues",
  "Invitations",
] as const;

type CategoryFilter = (typeof CATEGORY_FILTERS)[number];

const KERALA_DISTRICT_ALIASES: Record<string, string[]> = {
  ernakulam: ["ernakulam", "kochi", "fort kochi", "aluva", "angamaly", "edappally", "kakkanad", "tripunithura", "maradu", "panampilly"],
  thiruvananthapuram: ["thiruvananthapuram", "trivandrum", "kovalam", "varkala", "attingal"],
  thrissur: ["thrissur", "trichur", "guruvayur", "chalakudy", "irinjalakuda", "kunnamkulam"],
  kozhikode: ["kozhikode", "calicut", "kappad", "vadakara", "beypore"],
  alappuzha: ["alappuzha", "alleppey", "cherthala", "kayamkulam"],
  kottayam: ["kottayam", "kumarakom", "pala", "changanassery"],
  kannur: ["kannur", "thalassery", "payyanur"],
  kollam: ["kollam", "quilon", "oachira", "ochira", "karunagappally"],
  palakkad: ["palakkad", "palghat", "mannarkkad", "mannaarkad", "pattambi"],
  malappuram: ["malappuram", "perinthalmanna", "perithalmanna", "koppam", "tirur", "manjeri", "kottakkal", "nilambur", "ponnani"],
  wayanad: ["wayanad", "kalpetta"],
  idukki: ["idukki", "munnar", "thodupuzha"],
  pathanamthitta: ["pathanamthitta", "thiruvalla", "aranmula", "konni"],
  kasaragod: ["kasaragod", "bekal", "kanhangad"],
};

function matchesDistrict(vendor: Boutique, districtName: string): boolean {
  const key = districtName.trim().toLowerCase();
  if (!key) return true;
  const aliases = KERALA_DISTRICT_ALIASES[key] || [key];
  const locText = `${vendor.city || ""} ${vendor.area || ""} ${(vendor as any).district || ""}`.toLowerCase();
  return aliases.some((alias) => locText.includes(alias));
}

interface VendorsListingProps {
  boutiques: Boutique[];
}

function normalizeImageUrl(value: any): string {
  if (!value) return "";
  const raw = String(value).trim();
  if (!raw) return "";

  let fullUrl = raw;
  if (!/^https?:\/\//i.test(raw) && !/^data:image\//i.test(raw)) {
    if (raw.startsWith("/") && !raw.startsWith("//")) {
      fullUrl = raw;
    } else {
      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "dycwsnzyd";
      const cleanPath = raw.replace(/^\/+/, "");
      fullUrl = `https://res.cloudinary.com/${cloudName}/image/upload/${cleanPath}`;
    }
  }

  // Inject Cloudinary auto-formatting and resizing parameters (w_600, f_auto, q_auto)
  if (fullUrl.includes("res.cloudinary.com") && fullUrl.includes("/image/upload/") && !fullUrl.includes("w_")) {
    fullUrl = fullUrl.replace("/image/upload/", "/image/upload/w_600,c_limit,f_auto,q_auto/");
  }

  return fullUrl;
}

const VENDORS_LISTING_CACHE_KEY = "cloche_vendors_listing_v1";
const VENDORS_LISTING_TTL_MS = 60 * 1000;
let memoryVendorsListingCache: { items: Boutique[]; ts: number } | null = null;

function readVendorsListingCache(): Boutique[] | null {
  if (memoryVendorsListingCache && Date.now() - memoryVendorsListingCache.ts < VENDORS_LISTING_TTL_MS) {
    return memoryVendorsListingCache.items;
  }
  if (typeof window !== "undefined") {
    try {
      const raw = sessionStorage.getItem(VENDORS_LISTING_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && Date.now() - Number(parsed.ts || 0) < VENDORS_LISTING_TTL_MS) {
          memoryVendorsListingCache = parsed;
          return parsed.items;
        }
      }
    } catch {}
  }
  return null;
}

export function VendorsListing({ boutiques: initialBoutiques }: VendorsListingProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [activeDistrict, setActiveDistrict] = useState("");
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>("All");
  const [wishlist, setWishlist] = useState<Set<string | number>>(() => new Set());
  const [boutiquesList, setBoutiquesList] = useState<Boutique[]>(initialBoutiques);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const updateWishlistSet = () => {
      const { getWishlistItems } = require("@/lib/wishlistStore");
      const items = getWishlistItems();
      setWishlist(new Set(items.map((i: any) => String(i.id))));
    };

    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const paramDistrict = urlParams.get("district") || urlParams.get("city") || "";
      const paramSearch = urlParams.get("search") || "";
      if (paramDistrict.trim()) setActiveDistrict(paramDistrict.trim());
      if (paramSearch.trim()) setSearch(paramSearch.trim());

      const stateKey = `cloche_vl_state_${window.location.pathname}${window.location.search}`;
      let savedScrollY = 0;
      try {
        const savedStateRaw = sessionStorage.getItem(stateKey);
        if (savedStateRaw) {
          const st = JSON.parse(savedStateRaw);
          if (!paramSearch.trim() && typeof st.search === "string") setSearch(st.search);
          if (!paramDistrict.trim() && typeof st.activeDistrict === "string") setActiveDistrict(st.activeDistrict);
          if (st.activeFilter) setActiveFilter(st.activeFilter);
          if (typeof st.currentPage === "number" && st.currentPage > 0) setCurrentPage(st.currentPage);
          if (typeof st.scrollY === "number" && st.scrollY > 0) savedScrollY = st.scrollY;
        }
      } catch {}

      const mapListingVendor = (v: any): Boutique => {
        const norm = normalizeCategory(v.categorySlug || v.category_slug || v.category || v.tags);
        const catName = norm?.title || v.category || "Wedding Vendor";
        const catSlug = v.categorySlug || v.category_slug || norm?.slug || "";
        return {
          id: v.id,
          slug: v.slug || v.id,
          boutique_name: v.name || v.boutique_name || "Wedding Vendor",
          logo_url: v.profileImage || v.logo || v.logoUrl || v.logo_url || "",
          profile_image: v.profileImage || v.logo || v.logoUrl || v.logo_url || "",
          cover_image: v.coverImage || v.cover_image || "",
          image_url: v.profileImage || v.logo || v.logoUrl || v.logo_url || "",
          city: v.city || "",
          area: v.state || v.district || "",
          category: catName,
          categorySlug: catSlug,
          tags: catName,
          rating: Number(v.rating || 0),
          review_count: Number(v.reviewCount ?? v.review_count ?? 0),
          starting_price: v.startingPrice ?? v.starting_price ?? null,
          plan: v.plan || "Verified",
        } as Boutique;
      };

      const cachedItems = readVendorsListingCache();
      if (cachedItems && cachedItems.length > 0) {
        setBoutiquesList(cachedItems);
        setLoadError(false);
        setIsLoading(false);
        if (savedScrollY > 0) {
          requestAnimationFrame(() => window.scrollTo(0, savedScrollY));
        }
      } else {
        const sharedRaw = getSharedRawPublicVendors();
        if (sharedRaw && sharedRaw.length > 0) {
          const seeded = sharedRaw.map(mapListingVendor);
          setBoutiquesList(seeded);
          setLoadError(false);
          setIsLoading(false);
          if (savedScrollY > 0) {
            requestAnimationFrame(() => window.scrollTo(0, savedScrollY));
          }
        }
      }

      const saveListingState = () => {
        try {
          sessionStorage.setItem(
            stateKey,
            JSON.stringify({ scrollY: window.scrollY })
          );
        } catch {}
      };
      window.addEventListener("scroll", saveListingState, { passive: true });

      updateWishlistSet();
      window.addEventListener("cloche_wishlist_updated", updateWishlistSet);

      const loadRealDbVendors = async () => {
        try {
          let publicAvailable = false;
          let boutiquesAvailable = false;

          const [publicResult, boutiqueResult] = await Promise.all([
            (async () => {
              const rows: any[] = [];
              try {
                for (let offset = 0; ; offset += 100) {
                  const res = await fetch(`/api/v1/public/vendors?limit=100&offset=${offset}`);
                  const data = await res.json().catch(() => null);
                  if (!res.ok || !data?.success || !Array.isArray(data.data)) break;
                  publicAvailable = true;
                  rows.push(...data.data);
                  if (data.data.length < 100) break;
                }
              } catch (_) {}
              return rows;
            })(),
            (async () => {
              try {
                const bRes = await fetch("/api/boutiques");
                const bData = await bRes.json().catch(() => null);
                if (bRes.ok && Array.isArray(bData)) {
                  boutiquesAvailable = true;
                  return bData;
                }
              } catch (_) {}
              return [];
            })(),
          ]);

          const publicRows = publicResult;
          const boutiqueRows = boutiqueResult;
          if (publicRows.length > 0) {
            setSharedRawPublicVendors(publicRows);
          }

          if (!publicAvailable && !boutiquesAvailable) {
            if (!readVendorsListingCache()) {
              setLoadError(true);
              setBoutiquesList([]);
            }
            return;
          }

          const uniqueMap = new Map<string, Boutique>();
          publicRows.forEach((v) => {
            const mapped = mapListingVendor(v);
            uniqueMap.set(String(mapped.id), mapped);
          });
          boutiqueRows.forEach((b) => {
            const idKey = String(b.id);
            if (!uniqueMap.has(idKey)) {
              uniqueMap.set(idKey, mapListingVendor(b));
            }
          });

          const finalItems = Array.from(uniqueMap.values());
          const nextCache = { items: finalItems, ts: Date.now() };
          memoryVendorsListingCache = nextCache;
          try {
            sessionStorage.setItem(VENDORS_LISTING_CACHE_KEY, JSON.stringify(nextCache));
          } catch {}

          setLoadError(false);
          setBoutiquesList(finalItems);
        } catch (_) {
          if (!readVendorsListingCache()) {
            setLoadError(true);
            setBoutiquesList([]);
          }
        } finally {
          setIsLoading(false);
        }
      };

      loadRealDbVendors();
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("cloche_wishlist_updated", updateWishlistSet);
      }
    };
  }, [initialBoutiques]);

  const toggleWishlist = (e: React.MouseEvent, boutique: Boutique) => {
    e.preventDefault();
    e.stopPropagation();
    const { toggleWishlistItem } = require("@/lib/wishlistStore");
    const category = resolveCategory(boutique);
    toggleWishlistItem({
      id: boutique.id,
      name: boutique.boutique_name || (boutique as any).name,
      category: category,
      price: (boutique as any).starting_price || (boutique as any).startingPrice,
      image: boutique.image_url || boutique.logo_url || boutique.logo,
      location: boutique.city,
      rating: boutique.rating,
      href: resolveDetailHref(boutique),
    });
  };

  const filtered = useMemo(() => {
    let result = boutiquesList;

    if (activeFilter !== "All") {
      const categorySlugByFilter: Record<Exclude<CategoryFilter, "All">, string> = {
        Photographers: "photographers",
        Makeup: "makeup",
        Decor: "decor-planning",
        Planners: "wedding-planners",
        Catering: "caterers",
        Jewellery: "jewellery",
        "Bridal Wear": "bridal-studio",
        "Groom Wear": "groom-studio",
        Mehendi: "mehendi",
        Venues: "venues",
        Invitations: "invitation-designers",
      };
      const targetSlug = categorySlugByFilter[activeFilter];
      result = result.filter((b) => {
        const normalized = normalizeCategory((b as any).categorySlug || (b as any).category_slug || b.category || b.tags);
        return normalized?.slug === targetSlug;
      });
    }

    if (activeDistrict.trim()) {
      result = result.filter((b) => matchesDistrict(b, activeDistrict));
    }

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter((b) => {
        const name = (b.boutique_name || (b as any).name || "").toLowerCase();
        const city = (b.city || "").toLowerCase();
        const area = (b.area || "").toLowerCase();
        const tags = (b.tags || "").toLowerCase();
        return name.includes(q) || city.includes(q) || area.includes(q) || tags.includes(q);
      });
    }

    return result;
  }, [boutiquesList, activeFilter, activeDistrict, search]);

  // Reset to page 1 on search or filter change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter, activeDistrict, search]);

  // Pagination calculation
  const ITEMS_PER_PAGE = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const paginatedBoutiques = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  useEffect(() => {
    if (paginatedBoutiques.length === 0) return;
    const timer = setTimeout(() => {
      paginatedBoutiques.slice(0, 6).forEach((b) => {
        router.prefetch(resolveDetailHref(b));
      });
    }, 80);
    return () => clearTimeout(timer);
  }, [paginatedBoutiques, router]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] font-sans pb-24 md:pb-12 text-charcoal">
      {/* Search Header */}
      <header className="sticky top-0 z-30 w-full bg-[#FAF9F6]/95 backdrop-blur-md border-b border-gold/15 px-4 py-3 sm:px-6 md:px-8 lg:px-12">
        <div className="w-full flex items-center justify-start gap-3">
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white border border-gold/20 text-charcoal hover:bg-gold/10 transition-colors shadow-2xs shrink-0"
            aria-label="Back to home"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <AutocompleteSearch placeholder="Search vendors..." className="w-full max-w-sm sm:max-w-md md:w-[420px] lg:w-[480px]" onQueryChange={setSearch} />
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full px-4 sm:px-6 md:px-8 lg:px-12 pt-4 sm:pt-6">
        {/* Category Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4 scrollbar-none">
          {CATEGORY_FILTERS.map((cat) => {
            const isSelected = activeFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveFilter(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 border ${
                  isSelected
                    ? "bg-[#0F4C45] text-white border-[#0F4C45] shadow-xs"
                    : "bg-white text-charcoal/70 border-gold/20 hover:border-[#0F4C45] hover:text-[#0F4C45]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Active District Filter Chip */}
        {activeDistrict && (
          <div className="mb-4 flex flex-wrap items-center gap-2 px-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F4C45]/10 border border-[#0F4C45]/20 px-3.5 py-1 text-xs font-bold text-[#0F4C45]">
              <MapPin className="w-3.5 h-3.5" />
              District: {activeDistrict}
              <button
                type="button"
                onClick={() => setActiveDistrict("")}
                aria-label={`Clear ${activeDistrict} district filter`}
                className="ml-1 rounded-full p-0.5 hover:bg-[#0F4C45]/15 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          </div>
        )}

        {/* Results summary and Page indicator */}
        {filtered.length > 0 && (
          <div className="flex items-center justify-between text-xs text-charcoal/60 mb-4 px-1">
            <span>
              Showing <span className="font-semibold text-charcoal">{paginatedBoutiques.length}</span> of{" "}
              <span className="font-semibold text-charcoal">{filtered.length}</span> vendors
            </span>
            <span className="font-medium text-[#0F4C45]">
              Page {currentPage} of {totalPages}
            </span>
          </div>
        )}

        {/* Vendor Cards Listing Grid */}
        {isLoading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-gold/15 shadow-sm my-8" role="status">Loading vendors…</div>
        ) : loadError ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-amber-200 shadow-sm my-8" role="alert">
            <h3 className="text-lg font-serif font-bold text-charcoal">Vendor listings are unavailable</h3>
            <p className="text-xs text-charcoal/60 max-w-sm mx-auto">Please try again in a moment.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-gold/15 shadow-sm space-y-3 my-8">
            <div className="w-14 h-14 bg-[#0F4C45]/10 text-[#0F4C45] rounded-full flex items-center justify-center mx-auto">
              <Users className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-serif font-bold text-charcoal">No Vendors Found</h3>
            <p className="text-xs text-charcoal/60 max-w-sm mx-auto">
              {activeDistrict
                ? `No verified vendors listed in ${activeDistrict} under the current filters yet.`
                : "Try adjusting your search or filters."}
            </p>
            {(activeDistrict || activeFilter !== "All" || search.trim()) && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveDistrict("");
                    setActiveFilter("All");
                    setSearch("");
                  }}
                  className="px-5 py-2 rounded-full bg-[#0F4C45] text-white text-xs font-bold hover:bg-[#0B3B2D] transition-colors cursor-pointer"
                >
                  Show All Kerala Vendors
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {paginatedBoutiques.map((boutique, index) => {
              const isWishlisted = wishlist.has(boutique.id);
              const category = resolveCategory(boutique);
              const detailHref = resolveDetailHref(boutique);
              const isPriority = index < 4;

              // Strictly resolve LOGO image ONLY (Do NOT request or load cover images)
              const bName = boutique.boutique_name || (boutique as any).name || "Wedding Vendor";
              const locationText = formatLocation(`${boutique.city || "Kochi"}${boutique.area ? `, ${boutique.area}` : ""}`);
              const startingPrice = formatPrice((boutique as any).starting_price || (boutique as any).startingPrice);

              const overlayTag = category;

              return (
                <Link
                  key={boutique.id}
                  href={detailHref}
                  prefetch={true}
                  onMouseEnter={() => router.prefetch(detailHref)}
                  onTouchStart={() => router.prefetch(detailHref)}
                  onClick={() =>
                    savePendingVendorPreview({
                      href: detailHref,
                      name: bName,
                      category: overlayTag,
                      city: locationText,
                      image: (boutique as any).cover_image || boutique.coverImage || boutique.logo_url || "",
                      rating: Number(boutique.rating || 0),
                      reviewCount: Number((boutique as any).review_count || 0),
                      startingPrice,
                    })
                  }
                  className="bg-white rounded-2xl border border-gold/15 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between group"
                >
                  {/* Card Image Header - Single Main Image Container displaying Vendor LOGO */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0F4C45]">
                    <VendorCardImage vendorId={String(boutique.id)} businessName={bName} coverImage={(boutique as any).cover_image || boutique.coverImage || boutique.cover_url} profileImage={boutique.logo_url || boutique.logo || (boutique as any).profile_image || (boutique as any).profile_image_url || (boutique as any).profile_logo || boutique.image_url} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" priority={isPriority} className="group-hover:scale-105 transition-transform duration-500" />

                    {/* Bottom Overlay Category Badge */}
                    <span className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs text-charcoal text-[10px] font-bold px-2.5 py-1 rounded-md shadow-xs z-10">
                      {overlayTag}
                    </span>

                    {/* Wishlist Button */}
                    <button
                      type="button"
                      data-testid={`vendors-listing-heart-${boutique.id}`}
                      onClick={(e) => toggleWishlist(e, boutique)}
                      className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-charcoal shadow-sm backdrop-blur-md transition-transform active:scale-95 z-10 cursor-pointer"
                      aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                    >
                      <Heart
                        className={`h-4 w-4 transition-colors ${
                          isWishlisted ? "fill-rose-500 text-rose-500" : "text-charcoal/70 fill-none"
                        }`}
                      />
                    </button>
                  </div>

                  {/* Card Content */}
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-serif font-bold text-base text-charcoal group-hover:text-[#0F4C45] transition-colors truncate">
                          {bName}
                        </h3>
                        <CheckCircle2 className="h-4 w-4 text-[#0F4C45] shrink-0" />
                      </div>

                      <div className="flex items-center gap-1 text-xs text-charcoal/70">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 shrink-0" />
                        {Number(boutique.rating ?? 0) > 0 ? (
                          <>
                            <span className="font-bold text-charcoal">
                              {Number(boutique.rating).toFixed(1)}
                            </span>
                            <span className="text-charcoal/50">
                              ({formatReviews((boutique as any).review_count ?? (boutique as any).reviewCount)})
                            </span>
                          </>
                        ) : (
                          <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                            New
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-charcoal/60 flex items-center gap-1 truncate pt-0.5">
                        <MapPin className="h-3.5 w-3.5 text-charcoal/40 shrink-0" />
                        <span>{formatLocation(locationText)}</span>
                      </p>
                    </div>

                    <div className="pt-2 border-t border-gold/10 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-charcoal/50 block">Pricing</span>
                        <span className="text-sm font-bold text-[#0F4C45]">{startingPrice}</span>
                      </div>
                      <span className="text-xs font-bold text-[#0F4C45] group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                        View Profile &rarr;
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Dynamic Numbered Pagination Bar */}
        {filtered.length > 0 && (
          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={(page) => setCurrentPage(page)}
          />
        )}
      </main>

      <BottomNavBar activeTab="vendors" />
    </div>
  );
}
