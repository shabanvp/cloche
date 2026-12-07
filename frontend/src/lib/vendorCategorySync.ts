import {
  formatPackageDetailSummary,
  getCategoryCardByKey,
  getRegistrationConfigForCategory,
  type Step1CategoryKey,
  type VendorPackageItem,
  type VendorRegistrationDraft,
} from "./vendorRegistrationConfig";

function toInt(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return Math.round(val);
  const s = String(val ?? "").replace(/[^\d]/g, "");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function toNum(val: unknown): number | null {
  const s = String(val ?? "").replace(/[^\d.]/g, "");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function toArray(val: unknown): string[] {
  return Array.isArray(val) ? val.map((v) => String(v).trim()).filter(Boolean) : [];
}

function parseDeliveryDays(val: unknown): number {
  const raw = String(val || "").toLowerCase();
  if (!raw) return 30;
  const nums = raw.match(/\d+/g)?.map(Number).filter((n) => n > 0) || [];
  const last = nums[nums.length - 1];
  if (!last) return 30;
  if (raw.includes("week")) return last * 7;
  if (raw.includes("month")) return last * 30;
  return last;
}

export interface CategoryExtensionWrite {
  table: string;
  payload: Record<string, any>;
}

/**
 * Maps collected category-specific registration attributes to the corresponding
 * typed Supabase 1:1 category extension table (`venue_details`, `photographer_details`, etc.).
 */
export function buildCategoryExtensionWrite(
  vendorId: string,
  categoryKey: Step1CategoryKey,
  draft: VendorRegistrationDraft,
  minPrice: number | null
): CategoryExtensionWrite | null {
  const attrs = draft.customAttributes || {};
  const specs = (draft.specialties || []).map((s) => s.toLowerCase());
  const svcs = (draft.servicesOffered || []).map((s) => s.toLowerCase());
  const caps = toArray(attrs.capabilities).map((s) => s.toLowerCase());
  const delivs = toArray(attrs.deliverables).map((s) => s.toLowerCase());
  const combined = [...specs, ...svcs, ...caps, ...delivs];
  const hasWord = (word: string) => combined.some((item) => item.includes(word));
  const nowIso = new Date().toISOString();

  switch (categoryKey) {
    case "photographer": {
      const scope = String(attrs.mediaServiceScope || "").toLowerCase();
      const offersVideo =
        scope.includes("video") ||
        scope.includes("both") ||
        hasWord("cinematic") ||
        hasWord("film") ||
        hasWord("video");
      const offersPhoto =
        !scope || scope.includes("photo") || scope.includes("both") || hasWord("candid");
      return {
        table: "photographer_details",
        payload: {
          vendor_id: vendorId,
          candid_photography: offersPhoto ? hasWord("candid") || true : false,
          cinematic_video: offersVideo,
          drone_coverage:
            hasWord("drone") ||
            (draft.packages || []).some((p) => Boolean(p.details?.droneAddon)),
          delivery_days: parseDeliveryDays(attrs.deliveryTimeline || attrs.videographyDeliveryTimeline),
          album_pages: toInt(attrs.albumSheets),
          updated_at: nowIso,
        },
      };
    }

    case "venue":
      return {
        table: "venue_details",
        payload: {
          vendor_id: vendorId,
          max_capacity: toInt(attrs.maxCapacity),
          guest_rooms: toInt(attrs.roomsCount),
          veg_plate_price: toNum(attrs.vegPlatePrice),
          non_veg_plate_price: toNum(attrs.nonVegPlatePrice),
          rental_cost: minPrice ?? toNum(draft.startingPrice),
          parking_capacity: toInt(attrs.parkingCapacity) ?? (hasWord("parking") ? 50 : null),
          decor_policy: String(attrs.outsideDecoratorPolicy || "").slice(0, 100) || null,
          updated_at: nowIso,
        },
      };

    case "makeup": {
      const rawBrands = String(attrs.brandsUsed || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      return {
        table: "makeup_details",
        payload: {
          vendor_id: vendorId,
          hd_makeup_available: hasWord("hd"),
          airbrush_available: hasWord("airbrush"),
          trial_makeup_offered: hasWord("trial"),
          brands_used: rawBrands.length > 0 ? rawBrands : null,
          updated_at: nowIso,
        },
      };
    }

    case "caterer": {
      const pkgMinGuests = (draft.packages || [])
        .map((p) => toInt(p.details?.minGuests))
        .filter((n): n is number => n !== null);
      const pkgMaxGuests = (draft.packages || [])
        .map((p) => toInt(p.details?.maxGuests))
        .filter((n): n is number => n !== null);
      return {
        table: "catering_details",
        payload: {
          vendor_id: vendorId,
          min_cater_capacity: pkgMinGuests.length ? Math.min(...pkgMinGuests) : null,
          max_cater_capacity: pkgMaxGuests.length ? Math.max(...pkgMaxGuests) : toInt(attrs.dailyEventCapacity),
          cuisines_offered: draft.specialties || [],
          live_counters_available:
            hasWord("live") ||
            (draft.packages || []).some((p) => Boolean(p.details?.liveCountersIncluded)),
          updated_at: nowIso,
        },
      };
    }

    case "decorator":
    case "wedding_planner":
      return {
        table: "decorator_details",
        payload: {
          vendor_id: vendorId,
          themes_offered: draft.specialties || [],
          floral_decor: hasWord("floral") || hasWord("flower"),
          lighting_setup: hasWord("light"),
          stage_mandap_setup: hasWord("stage") || hasWord("mandap") || categoryKey === "wedding_planner",
          updated_at: nowIso,
        },
      };

    case "bridal_studio":
    case "groom_studio":
    case "wedding_studio":
      return {
        table: "bridal_wear_details",
        payload: {
          vendor_id: vendorId,
          outfit_types: draft.servicesOffered || [],
          rental_available:
            categoryKey === "bridal_studio" ||
            categoryKey === "groom_studio" ||
            categoryKey === "wedding_studio" ||
            String(attrs.businessModel || "").toLowerCase().includes("rental") ||
            hasWord("rental"),
          custom_stitching:
            hasWord("stitching") ||
            hasWord("tailor") ||
            hasWord("alteration") ||
            Boolean(attrs.alterationAvailability || attrs.bridalAlterationAvailability || attrs.groomAlterationAvailability),
          updated_at: nowIso,
        },
      };

    case "jewellery":
      return {
        table: "jewellery_details",
        payload: {
          vendor_id: vendorId,
          jewellery_types: draft.servicesOffered || [],
          rental_available:
            String(attrs.businessModel || "").toLowerCase().includes("rental") || hasWord("rental"),
          precious_stones: hasWord("diamond") || hasWord("polki") || hasWord("kundan") || hasWord("gold"),
          updated_at: nowIso,
        },
      };

    case "mehendi":
      return {
        table: "mehndi_details",
        payload: {
          vendor_id: vendorId,
          mehandi_styles: draft.specialties || [],
          bridal_package_price: minPrice ?? toNum(draft.startingPrice),
          guest_capacity_per_hour: toInt(attrs.dailyArtistCapacity),
          updated_at: nowIso,
        },
      };

    case "invitation": {
      const moqs = (draft.packages || [])
        .map((p) => toInt(p.details?.minOrderQty))
        .filter((n): n is number => n !== null);
      return {
        table: "invitation_details",
        payload: {
          vendor_id: vendorId,
          card_types: draft.servicesOffered || [],
          digital_invites: hasWord("digital") || hasWord("video") || hasWord("e-card"),
          boxed_invites: hasWord("box"),
          min_order_quantity: moqs.length ? Math.min(...moqs) : 50,
          updated_at: nowIso,
        },
      };
    }

    default:
      return null;
  }
}

/**
 * Formats package features/tagline so existing public profiles & card lists receive
 * full category-specific structured details cleanly without duplicates.
 */
export function buildPackagePersistenceFields(
  pkg: VendorPackageItem,
  categoryKey: Step1CategoryKey | ""
): { tagline: string | null; features: string[] } {
  const detailBullets = formatPackageDetailSummary(pkg, categoryKey);
  const customInclusions = Array.isArray(pkg.inclusions)
    ? pkg.inclusions.map((i) => String(i).trim()).filter(Boolean)
    : [];
  const merged = Array.from(new Set([...detailBullets, ...customInclusions]));
  const tagline = detailBullets.slice(0, 3).join(" • ") || null;
  return {
    tagline: tagline ? tagline.slice(0, 240) : null,
    features: merged,
  };
}

/**
 * Builds public-profile-compatible `vendor_profile_version_sections` payloads (`category_details` & `packages`)
 * matching `fetchPublicVendorProfileFromDb` in `src/lib/supabase.ts`.
 */
export function buildVersionSectionPayloads(
  categoryKey: Step1CategoryKey,
  draft: VendorRegistrationDraft,
  packages: VendorPackageItem[]
): {
  categoryDetailsSection: Record<string, any>;
  packagesSection: Record<string, any>;
} {
  const attrs = draft.customAttributes || {};
  const capabilities = toArray(attrs.capabilities);
  const deliverables = toArray(attrs.deliverables);
  const languages = toArray(attrs.languagesSupported);
  const catDef = getCategoryCardByKey(categoryKey);
  const cfg = getRegistrationConfigForCategory(categoryKey);

  const packageExtras: Record<string, any> = {};
  for (const pkg of packages) {
    if (!pkg?.id) continue;
    const d = pkg.details || {};
    packageExtras[pkg.id] = {
      coverageDuration: d.duration ? String(d.duration) : "",
      photographersCount: d.teamCount ? String(d.teamCount) : null,
      albumDetails: d.albumSpecs ? String(d.albumSpecs) : "",
      videoDetails: d.videoAddon ? String(d.videoAddon) : d.filmDuration ? String(d.filmDuration) : "",
      imageUrl: pkg.previewImage || "",
      priceOnRequest: Number(String(pkg.price || "").replace(/[^\d.]/g, "")) <= 0,
      details: d,
    };
  }

  const categoryDetails: Record<string, any> = {
    category_key: categoryKey,
    category_slug: catDef?.canonicalSlug || categoryKey,
    category_label: cfg.displayName,
    lead_person_name: String(attrs.leadPersonName || "").trim() || undefined,
    years_in_business: attrs.establishedYear ? String(attrs.establishedYear) : draft.yearsExperience,
    team_size: attrs.teamSize ? String(attrs.teamSize) : undefined,
    languages_spoken: languages.join(", ") || undefined,
    specialties: draft.specialties || [],
    capabilities,
    deliverables,
    store_presence: attrs.storePresence ? String(attrs.storePresence) : undefined,
    delivery_option: attrs.deliveryOption ? String(attrs.deliveryOption) : undefined,
    travel_policy: attrs.travelCharges ? String(attrs.travelCharges) : undefined,
    pricing_notes: draft.pricingNotes || undefined,
    // Storefront compatibility fields used by fetchPublicVendorProfileFromDb
    service_types: draft.servicesOffered || [],
    facilities: capabilities,
    featured_themes: categoryKey === "decorator" || categoryKey === "wedding_planner" ? draft.specialties : undefined,
    decor_services: categoryKey === "decorator" ? draft.servicesOffered : undefined,
    cuisine_types: categoryKey === "caterer" ? draft.specialties : undefined,
    venue_type: attrs.venueType ? String(attrs.venueType) : undefined,
    guest_capacity: attrs.maxCapacity ? `${attrs.maxCapacity} Guests` : undefined,
    min_guest_capacity: attrs.minCapacity ? String(attrs.minCapacity) : undefined,
    seating_capacity: attrs.seatingCapacity ? String(attrs.seatingCapacity) : undefined,
    floating_capacity: attrs.floatingCapacity ? String(attrs.floatingCapacity) : undefined,
    dining_capacity: attrs.diningCapacity ? String(attrs.diningCapacity) : undefined,
    rooms_count: attrs.roomsCount ? `${attrs.roomsCount} Rooms` : undefined,
    number_of_halls: attrs.hallsCount ? String(attrs.hallsCount) : undefined,
    has_indoor_space: String(attrs.spaceSetting || "").toLowerCase().includes("indoor"),
    has_outdoor_space: String(attrs.spaceSetting || "").toLowerCase().includes("outdoor"),
    has_bridal_room: capabilities.some((c) => c.toLowerCase().includes("bridal room")),
    has_groom_room: capabilities.some((c) => c.toLowerCase().includes("groom room")),
    outside_catering_policy: attrs.outsideCateringPolicy ? String(attrs.outsideCateringPolicy) : undefined,
    decoration_rules: attrs.outsideDecoratorPolicy ? String(attrs.outsideDecoratorPolicy) : undefined,
    event_timing_rules: attrs.eventTiming ? String(attrs.eventTiming) : undefined,
    advance_payment_policy: attrs.advancePayment ? String(attrs.advancePayment) : undefined,
    cancellation_policy: attrs.cancellationPolicy ? String(attrs.cancellationPolicy) : undefined,
    overtime_charges: attrs.additionalChargesPolicy ? String(attrs.additionalChargesPolicy) : undefined,
    veg_price: attrs.vegPlatePrice ? String(attrs.vegPlatePrice) : undefined,
    non_veg_price: attrs.nonVegPlatePrice ? String(attrs.nonVegPlatePrice) : undefined,
    mehendi_highlights: categoryKey === "mehendi" ? [...draft.specialties, ...capabilities] : undefined,
    decor_highlights: categoryKey === "decorator" ? [...draft.specialties, ...capabilities] : undefined,
    venue_highlights: categoryKey === "venue" ? capabilities : undefined,
    organic_henna_certified: categoryKey === "mehendi" ? capabilities.some((c) => c.toLowerCase().includes("natural")) : undefined,
    max_brides_per_day: attrs.dailyArtistCapacity ? String(attrs.dailyArtistCapacity) : undefined,
    rental_available:
      categoryKey === "bridal_studio" ||
      categoryKey === "groom_studio" ||
      categoryKey === "wedding_studio" ||
      String(attrs.businessModel || "").toLowerCase().includes("rental") ||
      capabilities.some((c) => c.toLowerCase().includes("rental")),
    media_service_scope: attrs.mediaServiceScope ? String(attrs.mediaServiceScope) : undefined,
    videography_description: attrs.videographyDescription ? String(attrs.videographyDescription) : undefined,
    bridal_collections: attrs.bridalCollections ? String(attrs.bridalCollections) : undefined,
    groom_collections: attrs.groomCollections ? String(attrs.groomCollections) : undefined,
    bridal_outfit_types: attrs.bridalOutfitTypes ? String(attrs.bridalOutfitTypes) : undefined,
    groom_outfit_types: attrs.groomOutfitTypes ? String(attrs.groomOutfitTypes) : undefined,
    rental_duration: attrs.rentalDuration ? String(attrs.rentalDuration) : undefined,
    available_sizes: attrs.availableSizes ? String(attrs.availableSizes) : undefined,
    alteration_availability: attrs.alterationAvailability ? String(attrs.alterationAvailability) : undefined,
    home_delivery_available:
      String(attrs.deliveryOption || "").toLowerCase().includes("delivery") ||
      String(attrs.deliveryOption || "").toLowerCase().includes("shipping") ||
      capabilities.some((c) => c.toLowerCase().includes("delivery")),
    home_trial_available: String(attrs.homeTrialsAvailable || "").toLowerCase().startsWith("yes"),
    custom_jewellery_available:
      categoryKey === "jewellery" && capabilities.some((c) => c.toLowerCase().includes("custom")),
    full_attributes: attrs,
  };

  // Remove undefined keys so payload stays clean
  Object.keys(categoryDetails).forEach((k) => {
    if (categoryDetails[k] === undefined) delete categoryDetails[k];
  });

  return {
    categoryDetailsSection: {
      categoryDetails,
      profile: {
        service_areas: draft.serviceArea,
        experience: draft.yearsExperience,
        storefront: {
          businessName: draft.businessName,
          tagline: draft.profileTitle,
          about: draft.businessDescription,
          storeHighlights: [...(draft.specialties || []), ...capabilities].slice(0, 12),
          businessInfo: {
            experienceYears: draft.yearsExperience,
            rentalAvailable: categoryDetails.rental_available ?? false,
            homeDeliveryAvailable: categoryDetails.home_delivery_available ?? false,
            homeTrialAvailable: categoryDetails.home_trial_available ?? false,
            customJewelleryAvailable: categoryDetails.custom_jewellery_available ?? false,
            guestCapacity: categoryDetails.guest_capacity || "",
          },
        },
      },
    },
    packagesSection: {
      packageExtras,
    },
  };
}
