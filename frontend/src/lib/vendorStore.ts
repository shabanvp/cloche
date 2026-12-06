"use client";

import { normalizeCategory } from "./categories";

export function cleanVendorText(text: string | null | undefined): string {
  if (!text || typeof text !== "string") return "";
  return text
    .replace(/\s*VERIFIED_PROOF_\d+/gi, "")
    .replace(/\s*VERIFIED_PROOF/gi, "")
    .replace(/\s*DUMMY_\d+/gi, "")
    .replace(/\s*TEST_TOKEN_\d+/gi, "")
    .trim();
}

export interface VendorProfileData {
  id: string;
  user_id?: string;
  name: string;
  boutique_name: string;
  owner_name?: string;
  ownerName?: string;
  logo?: string;
  logo_url?: string;
  coverImage?: string;
  cover_image?: string;
  description?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  instagram?: string;
  facebook?: string;
  youtube?: string;
  tagline?: string;
  about?: string;
  color_theme?: string;
  colorTheme?: string;
  gallery_layout?: string;
  galleryLayout?: string;
  galleryImages?: string[];
  gallery_images?: string[];
  intro_video?: string;
  intro_video_url?: string;
  address?: string;
  city?: string;
  district?: string;
  location?: string;
  category: string;
  workingHours?: string;
  working_hours?: string;
  serviceAreas?: string;
  service_areas?: string;
  experience?: string;
  experience_years?: string;
  experienceYears?: string;
  plan?: string;
  planCode?: string;
  isSubscribed?: boolean;
  is_verified?: boolean;
  isVerified?: boolean;
  profile_completion_percentage?: number;
  cuisineTypes?: string[];
  cuisine_types?: string[];
  serviceTypes?: string[];
  service_types?: string[];
  serviceLocations?: string[];
  service_locations?: string[];
  guestCapacity?: string;
  guest_capacity?: string;
  cateringSpecialities?: string[];
  catering_specialities?: string[];
  storeHighlights?: string[];
  store_highlights?: string[];
  featuredCollections?: string[];
  featured_collections?: string[];
  rentalAvailable?: boolean;
  rental_available?: boolean;
  homeTrialAvailable?: boolean;
  home_trial_available?: boolean;
  homeDeliveryAvailable?: boolean;
  home_delivery_available?: boolean;
  customJewelleryAvailable?: boolean;
  custom_jewellery_available?: boolean;
  collectionsCount?: string;
  collections_count?: string;
  citiesServed?: string;
  cities_served?: string;
  actionButtons?: {
    callNow?: boolean;
    whatsapp?: boolean;
    viewCollection?: boolean;
    getQuote?: boolean;
    visitStore?: boolean;
  };
  action_buttons?: {
    callNow?: boolean;
    whatsapp?: boolean;
    viewCollection?: boolean;
    getQuote?: boolean;
    visitStore?: boolean;
  };
  openingTime?: string;
  opening_time?: string;
  closingTime?: string;
  closing_time?: string;
  workingDays?: string;
  working_days?: string;
  weeklyOff?: string;
  weekly_off?: string;
  holidayNotice?: string;
  holiday_notice?: string;
  rentalPolicy?: string;
  rental_policy?: string;
  returnPolicy?: string;
  return_policy?: string;
  cancellationPolicy?: string;
  cancellation_policy?: string;
  securityDepositPolicy?: string;
  security_deposit_policy?: string;
  damagePolicy?: string;
  damage_policy?: string;
  // Venue specific attributes (matching Supabase venue_details columns)
  facilities?: string[];
  venue_facilities?: string[];
  venueHighlights?: string[];
  venue_highlights?: string[];
  featuredHalls?: string[];
  featured_halls?: string[];
  yearsInBusiness?: string;
  years_in_business?: string;
  minGuestCapacity?: string;
  min_guest_capacity?: string;
  numberOfHalls?: string;
  number_of_halls?: string;
  indoorCapacity?: string;
  indoor_capacity?: string;
  outdoorCapacity?: string;
  outdoor_capacity?: string;
  diningCapacity?: string;
  dining_capacity?: string;
  parkingCapacity?: string;
  parking_capacity?: string;
  languagesSpoken?: string;
  languages_spoken?: string;
  contactActions?: string[];
  contact_actions?: string[];
  weeklyHolidays?: string;
  weekly_holidays?: string;
  publicHolidayAvailability?: string;
  public_holiday_availability?: string;
  venueVisitTimings?: string;
  venue_visit_timings?: string;
  advanceAppointmentRequired?: boolean | string;
  advance_appointment_required?: boolean | string;
  advanceBookingRequired?: string;
  advance_booking_required?: string;
  advancePaymentPolicy?: string;
  advance_payment_policy?: string;
  refundPolicy?: string;
  refund_policy?: string;
  overtimeCharges?: string;
  overtime_charges?: string;
  decorationRules?: string;
  decoration_rules?: string;
  outsideCateringPolicy?: string;
  outside_catering_policy?: string;
  outsidePhotographyPolicy?: string;
  outside_photography_policy?: string;
  noiseRestrictions?: string;
  noise_restrictions?: string;
  alcoholPolicy?: string;
  alcohol_policy?: string;
  eventTimingRules?: string;
  event_timing_rules?: string;
  hallImages?: string[];
  hall_images?: string[];

  // Mehendi Artist specific attributes (matching Supabase mehndi_details columns)
  mehendiHighlights?: string[];
  mehendi_highlights?: string[];
  featuredPackages?: string[];
  featured_packages?: string[];
  maxBridesPerDay?: string;
  max_brides_per_day?: string;
  organicHennaCertified?: boolean;
  organic_henna_certified?: boolean;
  teamSize?: string;
  team_size?: string;
  outstationAvailable?: boolean;
  outstation_available?: boolean;
  stainCarePolicy?: string;
  stain_care_policy?: string;
  groupBookingPolicy?: string;
  group_booking_policy?: string;
  travelPolicy?: string;
  travel_policy?: string;

  // Wedding Decorator specific attributes (matching Supabase decor_details columns)
  decorHighlights?: string[];
  decor_highlights?: string[];
  featuredThemes?: string[];
  featured_themes?: string[];
  eventsCompleted?: string;
  events_completed?: string;
  decorServices?: string[];
  decor_services?: string[];
  setupTeardownPolicy?: string;
  setup_teardown_policy?: string;
  propertyDamagePolicy?: string;
  property_damage_policy?: string;
  siteSurveyAvailable?: boolean;
  site_survey_available?: boolean;
}

/**
 * Normalizes raw category string from DB/API into canonical category key.
 * Returns the raw string or "unrecognized" if unmapped (no silent fallback).
 */
export function normalizeVendorCategoryKey(rawCategory: string): string {
  if (!rawCategory) return "unrecognized";
  const norm = normalizeCategory(rawCategory);
  if (norm) {
    return norm.slug;
  }
  return rawCategory.toLowerCase().trim() || "unrecognized";
}

/**
 * Helper to display toast notifications across vendor pages.
 */
export function showVendorToast(message: string, type: "success" | "error" | "info" = "success") {
  if (typeof window !== "undefined") {
    console.log(`[VendorToast ${type}]:`, message);
    try {
      const event = new CustomEvent("vendor_toast", { detail: { message, type } });
      window.dispatchEvent(event);
    } catch (_) { }
  }
}

/**
 * Helper to sync updated vendor profile fields with database.
 * Returns an object with { success: boolean } to match calling client pages.
 */
export async function syncVendorProfileWithDatabase(
  profileData: Partial<VendorProfileData> & Record<string, any>
): Promise<{ success: boolean; data?: any }> {
  if (typeof window !== "undefined") {
    try {
      const extraHeaders: Record<string, string> = { "Content-Type": "application/json" };
      try {
        const cookieStr = document.cookie;
        const match = cookieStr.match(/(?:^|;\s*)user_data=([^;]*)/);
        if (match) {
          const parsed = JSON.parse(decodeURIComponent(match[1]));
          if (parsed?.id) extraHeaders["x-user-id"] = parsed.id;
          if (parsed?.email) extraHeaders["x-user-email"] = parsed.email;
        }
        const tokenMatch = cookieStr.match(/(?:^|;\s*)auth_token=([^;]*)/);
        if (tokenMatch && tokenMatch[1]) extraHeaders["x-auth-token"] = tokenMatch[1];

        // Mobile fallback for auth headers from localStorage
        const activeRaw = localStorage.getItem("cloche_active_vendor_identity");
        if (activeRaw) {
          const activeVendor = JSON.parse(activeRaw);
          if (activeVendor?.id && !extraHeaders["x-user-id"]) extraHeaders["x-user-id"] = activeVendor.id;
          if (activeVendor?.email && !extraHeaders["x-user-email"]) extraHeaders["x-user-email"] = activeVendor.email;
          if (activeVendor?.user_id && !extraHeaders["x-user-id"]) extraHeaders["x-user-id"] = activeVendor.user_id;
        }
        const storedToken = localStorage.getItem("auth_token");
        if (storedToken && !extraHeaders["x-auth-token"]) extraHeaders["x-auth-token"] = storedToken;
      } catch (_) { }

      const payload = {
        profile: {
          business_name: profileData.boutique_name || profileData.name,
          boutique_name: profileData.boutique_name || profileData.name,
          about: profileData.description,
          city: profileData.city,
          address: profileData.address,
          state: profileData.district,
          logo: profileData.logo || profileData.logo_url,
          logo_url: profileData.logo_url || profileData.logo,
          coverImage: profileData.coverImage || profileData.cover_image,
          cover_image: profileData.cover_image || profileData.coverImage,
          working_hours: profileData.working_hours || profileData.workingHours,
          service_areas: profileData.service_areas || profileData.serviceAreas,
          experience_years: profileData.experience,
          tagline: profileData.tagline,
          ...profileData,
        },
        contact: {
          contact_name: profileData.owner_name || profileData.ownerName,
          phone: profileData.phone,
          whatsapp: profileData.whatsapp || profileData.phone,
          email: profileData.email,
        },
        address: {
          address_line1: profileData.address,
          city: profileData.city,
          state: profileData.district,
        },
        socialLinks: [
          { platform: "instagram", url: profileData.instagram || "" },
          { platform: "facebook", url: profileData.facebook || "" },
          { platform: "youtube", url: profileData.youtube || "" },
          { platform: "website", url: profileData.website || "" },
        ],
        storefront: {
          businessName: profileData.boutique_name || profileData.name,
          studioName: profileData.boutique_name || profileData.name,
          about: profileData.description,
          logo: profileData.logo || profileData.logo_url,
          coverImage: profileData.coverImage || profileData.cover_image,
          contactInfo: {
            phone: profileData.phone,
            whatsapp: profileData.whatsapp || profileData.phone,
            email: profileData.email,
            address: profileData.address,
            city: profileData.city,
            district: profileData.district,
            googleMaps: profileData.maps_url || profileData.googleMapsLocation,
          },
          workingHours: {
            openingTime: profileData.opening_time || profileData.openingTime,
            closingTime: profileData.closing_time || profileData.closingTime,
            workingDays: profileData.working_days || profileData.workingDays,
            weeklyOff: profileData.weekly_off || profileData.weeklyOff,
          },
          policies: {
            rentalDuration: profileData.rentalDuration,
            securityDeposit: profileData.securityDeposit,
            returnPolicy: profileData.returnPolicy,
            cancellationPolicy: profileData.cancellationPolicy,
            damagePolicy: profileData.damagePolicy,
          },
          socialLinks: {
            instagram: profileData.instagram,
            facebook: profileData.facebook,
            website: profileData.website,
          },
        },
        ...profileData,
      };

      console.log("[RUNTIME_TRACE 2b] syncVendorProfileWithDatabase extraHeaders:", extraHeaders, "payload.profile.about:", payload.profile?.about);

      const res = await fetch("/api/v1/vendor/profile", {
        method: "PUT",
        headers: extraHeaders,
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        inFlightProfileFetch = null;
        try {
          const raw = localStorage.getItem("cloche_active_vendor_identity");
          const existing = raw ? JSON.parse(raw) : {};
          const updated = {
            ...existing,
            ...profileData,
            logo: profileData.logo || profileData.logo_url || existing.logo || existing.logo_url,
            logo_url: profileData.logo || profileData.logo_url || existing.logo_url || existing.logo,
            coverImage: profileData.coverImage || profileData.cover_image || existing.coverImage || existing.cover_image,
            cover_image: profileData.coverImage || profileData.cover_image || existing.cover_image || existing.coverImage,
          };
          localStorage.setItem("cloche_active_vendor_identity", JSON.stringify(updated));
          window.dispatchEvent(new CustomEvent("cloche_vendor_profile_updated", { detail: updated }));
        } catch (_) { }

        await fetchAuthenticatedVendorFromDb();
        return { success: true };
      }
    } catch (e) {
      console.error("[vendorStore] Sync error:", e);
    }
  }
  return { success: false };
}

/**
 * Dynamic Calculation of Profile Completion Percentage
 */
export function calculateDynamicProfileCompletion(
  profile: Partial<VendorProfileData>,
  servicesCount: number = 0,
  packagesCount: number = 0,
  galleryCount: number = 0
): number {
  const fields = [
    Boolean(profile.boutique_name || profile.name),
    Boolean(profile.logo || profile.logo_url),
    Boolean(profile.coverImage || profile.cover_image),
    Boolean(profile.description && profile.description.length > 10),
    Boolean(profile.phone || profile.whatsapp),
    Boolean(profile.email),
    Boolean(profile.address),
    Boolean(profile.category),
    Boolean(profile.workingHours || profile.working_hours),
    Boolean(profile.instagram || profile.website),
    servicesCount > 0,
    packagesCount > 0 || galleryCount > 0,
  ];

  const completed = fields.filter(Boolean).length;
  const percentage = Math.round((completed / fields.length) * 100);
  return Math.max(10, Math.min(100, percentage));
}

let inFlightProfileFetch: Promise<VendorProfileData> | null = null;

/**
 * Fetches the authenticated vendor's live database record from Supabase DB via /api/v1/vendor/profile.
 * NEVER reads from hardcoded fallbacks or stale localStorage objects.
 */
export async function fetchAuthenticatedVendorFromDb(): Promise<VendorProfileData> {
  if (inFlightProfileFetch) {
    return inFlightProfileFetch;
  }

  inFlightProfileFetch = (async () => {
    if (typeof window !== "undefined") {
      try {
        const extraHeaders: Record<string, string> = { "Content-Type": "application/json" };
        try {
          const cookieStr = document.cookie;
          const match = cookieStr.match(/(?:^|;\s*)user_data=([^;]*)/);
          if (match) {
            const parsed = JSON.parse(decodeURIComponent(match[1]));
            if (parsed?.id) extraHeaders["x-user-id"] = parsed.id;
            if (parsed?.email) extraHeaders["x-user-email"] = parsed.email;
          }
          const tokenMatch = cookieStr.match(/(?:^|;\s*)auth_token=([^;]*)/);
          if (tokenMatch && tokenMatch[1]) extraHeaders["x-auth-token"] = tokenMatch[1];
        } catch (_) { }

        const res = await fetch("/api/v1/vendor/profile", {
          headers: extraHeaders,
          credentials: "include",
          cache: "no-store",
        });

        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data && json.data.vendor) {
            const v = json.data.vendor || {};
            const p = json.data.profile || {};
            const c = Array.isArray(json.data.contacts) && json.data.contacts.length > 0 ? json.data.contacts[0] : {};
            const a = Array.isArray(json.data.addresses) && json.data.addresses.length > 0 ? json.data.addresses[0] : {};
            const s = Array.isArray(json.data.socialLinks) ? json.data.socialLinks : [];

            const sf = (p && typeof p.storefront === "object" && p.storefront !== null) ? p.storefront : {};
            const sfWh = sf.workingHours || {};
            const sfPol = sf.policies || {};
            const sfCi = sf.contactInfo || {};
            const sfSl = sf.socialLinks || {};

            const instaLink = s.find((item: any) => item.platform === "instagram")?.url || sfSl.instagram || "";
            const facebookLink = s.find((item: any) => item.platform === "facebook")?.url || sfSl.facebook || "";
            const youtubeLink = s.find((item: any) => item.platform === "youtube")?.url || sfSl.youtube || "";
            const webLink = s.find((item: any) => item.platform === "website")?.url || sfSl.website || "";

            const bName = sf.studioName || p.business_name || v.boutique_name || v.name || "";
            const catObj = v.category;
            const catName = (typeof catObj === "object" && catObj !== null)
              ? (catObj.name || catObj.slug || "")
              : (typeof catObj === "string" ? catObj : (v.vendor_categories?.name || ""));

            const ownerNameVal = c.contact_name || v.owner_name || v.ownerName || p.owner_name || "";

            const catDetails = json.data.categoryDetails || {};
            const cuisineTypesVal = catDetails.cuisine_types || p.cuisine_types || p.cuisineTypes || [];
            const serviceTypesVal = catDetails.service_types || p.service_types || p.serviceTypes || [];
            const serviceLocationsVal = catDetails.service_locations || p.service_locations || p.serviceLocations || [];
            const guestCapacityVal = catDetails.guest_capacity || p.guest_capacity || p.guestCapacity || "";
            const cateringSpecialitiesVal = catDetails.catering_specialities || p.catering_specialities || p.cateringSpecialities || [];

            const galFromSf = Array.isArray(sf.gallery) ? sf.gallery.map((x: any) => typeof x === "string" ? x : x?.url || x?.image_url).filter(Boolean) : [];
            const galFromP = Array.isArray(p.galleryImages) && p.galleryImages.length > 0 ? p.galleryImages : Array.isArray(p.gallery_images) && p.gallery_images.length > 0 ? p.gallery_images : Array.isArray(json.data?.gallery) ? json.data.gallery : [];
            const resolvedGallery = galFromP.length > 0 ? galFromP : galFromSf;

            const resolvedVendor: VendorProfileData & Record<string, any> = {
              id: v.id || "",
              user_id: v.user_id || "",
              name: bName,
              boutique_name: bName,
              owner_name: ownerNameVal,
              ownerName: ownerNameVal,
              category: catName,
              logo: p.logo_url || v.logo_url || sf.logo || "",
              logo_url: p.logo_url || v.logo_url || sf.logo || "",
              coverImage: p.cover_image || v.cover_image || sf.coverImage || "",
              cover_image: p.cover_image || v.cover_image || sf.coverImage || "",
              description: p.about || v.description || sf.about || "",
              about: p.about || v.description || sf.about || "",
              tagline: p.tagline || v.tagline || sf.tagline || "",
              color_theme: p.color_theme || sf.theme || "emerald",
              colorTheme: p.color_theme || sf.theme || "emerald",
              gallery_layout: p.gallery_layout || "grid",
              galleryLayout: p.gallery_layout || "grid",
              galleryImages: resolvedGallery,
              gallery_images: resolvedGallery,
              intro_video: p.intro_video_url || p.intro_video || "",
              intro_video_url: p.intro_video_url || p.intro_video || "",
              phone: c.phone || sfCi.phone || v.phone || "",
              whatsapp: c.whatsapp || sfCi.whatsapp || v.whatsapp || c.phone || "",
              email: c.email || sfCi.email || v.email || "",
              city: p.city || a.city || v.city || sfCi.city || "",
              district: p.state || a.state || v.district || sfCi.district || "",
              address: a.address_line1 || p.address || sfCi.address || "",
              googleMapsLocation: sfCi.googleMaps || v.maps_url || v.google_maps_url || "",
              maps_url: sfCi.googleMaps || v.maps_url || v.google_maps_url || "",
              instagram: instaLink,
              facebook: facebookLink,
              youtube: youtubeLink,
              website: webLink,
              workingHours: v.working_hours || p.working_hours || sfWh.workingDays || "",
              working_hours: v.working_hours || p.working_hours || sfWh.workingDays || "",
              serviceAreas: v.service_areas || p.service_areas || "",
              service_areas: v.service_areas || p.service_areas || "",
              experience: v.experience_years || p.experience_years || "",
              experience_years: v.experience_years || p.experience_years || "",
              experienceYears: v.experience_years || p.experience_years || "",
              profile_completion_percentage: v.profile_completion_percentage || 0,
              cuisineTypes: Array.isArray(cuisineTypesVal) ? cuisineTypesVal : [],
              cuisine_types: Array.isArray(cuisineTypesVal) ? cuisineTypesVal : [],
              serviceTypes: Array.isArray(serviceTypesVal) ? serviceTypesVal : [],
              service_types: Array.isArray(serviceTypesVal) ? serviceTypesVal : [],
              serviceLocations: Array.isArray(serviceLocationsVal) ? serviceLocationsVal : [],
              service_locations: Array.isArray(serviceLocationsVal) ? serviceLocationsVal : [],
              guestCapacity: guestCapacityVal,
              guest_capacity: guestCapacityVal,
              cateringSpecialities: Array.isArray(cateringSpecialitiesVal) ? cateringSpecialitiesVal : [],
              catering_specialities: Array.isArray(cateringSpecialitiesVal) ? cateringSpecialitiesVal : [],
              storeHighlights: p.store_highlights || p.storeHighlights || sf.storeHighlights || [],
              store_highlights: p.store_highlights || p.storeHighlights || sf.storeHighlights || [],
              featuredCollections: p.featured_collections || p.featuredCollections || sf.featuredCollections || [],
              featured_collections: p.featured_collections || p.featuredCollections || sf.featuredCollections || [],
              rentalAvailable: Boolean(p.rental_available ?? p.rentalAvailable ?? true),
              rental_available: Boolean(p.rental_available ?? p.rentalAvailable ?? true),
              homeTrialAvailable: Boolean(p.home_trial_available ?? p.homeTrialAvailable ?? false),
              home_trial_available: Boolean(p.home_trial_available ?? p.homeTrialAvailable ?? false),
              homeDeliveryAvailable: Boolean(p.home_delivery_available ?? p.homeDeliveryAvailable ?? true),
              home_delivery_available: Boolean(p.home_delivery_available ?? p.homeDeliveryAvailable ?? true),
              customJewelleryAvailable: Boolean(p.custom_jewellery_available ?? p.customJewelleryAvailable ?? true),
              custom_jewellery_available: Boolean(p.custom_jewellery_available ?? p.customJewelleryAvailable ?? true),
              collectionsCount: p.collections_count || p.collectionsCount || "50+ Sets",
              collections_count: p.collections_count || p.collectionsCount || "50+ Sets",
              citiesServed: p.cities_served || p.citiesServed || "Kochi, Calicut, Trivandrum",
              cities_served: p.cities_served || p.citiesServed || "Kochi, Calicut, Trivandrum",
              actionButtons: p.action_buttons || p.actionButtons || { callNow: true, whatsapp: true, viewCollection: true, getQuote: true, visitStore: true },
              action_buttons: p.action_buttons || p.actionButtons || { callNow: true, whatsapp: true, viewCollection: true, getQuote: true, visitStore: true },
              openingTime: p.opening_time || p.openingTime || sfWh.openingTime || "10:00 AM",
              opening_time: p.opening_time || p.openingTime || sfWh.openingTime || "10:00 AM",
              closingTime: p.closing_time || p.closingTime || sfWh.closingTime || "08:00 PM",
              closing_time: p.closing_time || p.closingTime || sfWh.closingTime || "08:00 PM",
              workingDays: p.working_days || p.workingDays || sfWh.workingDays || "Monday - Saturday",
              working_days: p.working_days || p.workingDays || sfWh.workingDays || "Monday - Saturday",
              weeklyOff: p.weekly_off || p.weeklyOff || sfWh.weeklyOff || "Sunday",
              weekly_off: p.weekly_off || p.weeklyOff || sfWh.weeklyOff || "Sunday",
              holidayNotice: p.holiday_notice || p.holidayNotice || "Open on festive wedding dates by appointment",
              holiday_notice: p.holiday_notice || p.holidayNotice || "Open on festive wedding dates by appointment",
              // Venue specific extension attributes
              yearStarted: catDetails.years_in_business || p.years_in_business || sf.yearStarted || "",
              years_in_business: catDetails.years_in_business || p.years_in_business || sf.yearStarted || "",
              venueType: catDetails.venue_type || p.venue_type || sf.venueType || "",
              venue_type: catDetails.venue_type || p.venue_type || sf.venueType || "",
              roomsCount: catDetails.rooms_count || p.rooms_count || sf.roomsCount || "",
              rooms_count: catDetails.rooms_count || p.rooms_count || sf.roomsCount || "",
              parkingCapacity: catDetails.parking_capacity || p.parking_capacity || sf.parkingCapacity || "",
              parking_capacity: catDetails.parking_capacity || p.parking_capacity || sf.parkingCapacity || "",
              hasIndoorSpace: catDetails.has_indoor_space ?? p.has_indoor_space ?? sf.hasIndoorSpace ?? true,
              hasOutdoorSpace: catDetails.has_outdoor_space ?? p.has_outdoor_space ?? sf.hasOutdoorSpace ?? true,
              hasRooftopSpace: catDetails.has_rooftop_space ?? p.has_rooftop_space ?? sf.hasRooftopSpace ?? false,
              hasBridalRoom: catDetails.has_bridal_room ?? p.has_bridal_room ?? sf.hasBridalRoom ?? true,
              hasGroomRoom: catDetails.has_groom_room ?? p.has_groom_room ?? sf.hasGroomRoom ?? true,
              vegPrice: catDetails.veg_price || p.veg_price || sf.vegPrice || "",
              veg_price: catDetails.veg_price || p.veg_price || sf.vegPrice || "",
              nonVegPrice: catDetails.non_veg_price || p.non_veg_price || sf.nonVegPrice || "",
              non_veg_price: catDetails.non_veg_price || p.non_veg_price || sf.nonVegPrice || "",
              decorStartingPrice: catDetails.decor_starting_price || p.decor_starting_price || sf.decorStartingPrice || "",
              decor_starting_price: catDetails.decor_starting_price || p.decor_starting_price || sf.decorStartingPrice || "",
              contactForPricing: Boolean(catDetails.contact_for_pricing ?? p.contact_for_pricing ?? sf.contactForPricing ?? false),
              facilities: catDetails.facilities || p.facilities || sf.facilities || [],
              venue_facilities: catDetails.facilities || p.facilities || sf.facilities || [],
              policySwitches: catDetails.policy_switches || p.policy_switches || sf.policySwitches || {},
              policy_switches: catDetails.policy_switches || p.policy_switches || sf.policySwitches || {},
              decorationPolicy: catDetails.decoration_rules || p.decoration_rules || sf.decorationPolicy || "",
              cancellationPolicyText: catDetails.cancellation_policy || p.cancellation_policy || sf.cancellationPolicyText || "",
              faqs: catDetails.faqs || p.faqs || sf.faqs || [],
              faq_items: catDetails.faqs || p.faqs || sf.faqs || [],
              availabilityNote: catDetails.availability_note || p.availability_note || sf.availabilityNote || "",
              blockedDates: catDetails.blocked_dates || p.blocked_dates || sf.blockedDates || "",
              contactPreferences: catDetails.contact_preferences || p.contact_preferences || sf.contactPreferences || {},
              contact_preferences: catDetails.contact_preferences || p.contact_preferences || sf.contactPreferences || {},
              // Decor & Event Planning specific extension attributes
              decorSpecialities: catDetails.decor_specialities || p.decor_specialities || [],
              decor_specialities: catDetails.decor_specialities || p.decor_specialities || [],
              eventTypesHandled: catDetails.event_types_handled || p.event_types_handled || [],
              event_types_handled: catDetails.event_types_handled || p.event_types_handled || [],
              eventScaleCapacity: catDetails.event_scale_capacity || p.event_scale_capacity || "Mid-Size & Large Scale (100 - 1500+ Guests)",
              event_scale_capacity: catDetails.event_scale_capacity || p.event_scale_capacity || "Mid-Size & Large Scale (100 - 1500+ Guests)",
              featuredThemes: catDetails.featured_themes || p.featured_themes || [],
              featured_themes: catDetails.featured_themes || p.featured_themes || [],
              setupTeardownPolicy: catDetails.setup_teardown_policy || p.setup_teardown_policy || "",
              setup_teardown_policy: catDetails.setup_teardown_policy || p.setup_teardown_policy || "",
              propsOwnership: catDetails.props_ownership || p.props_ownership || "Owned In-House Production & Custom Props Studio",
              props_ownership: catDetails.props_ownership || p.props_ownership || "Owned In-House Production & Custom Props Studio",
              decorHighlights: catDetails.decor_highlights || p.decor_highlights || [],
              decor_highlights: catDetails.decor_highlights || p.decor_highlights || [],
              decorServices: catDetails.decor_services || p.decor_services || [],
              decor_services: catDetails.decor_services || p.decor_services || [],

              // Catering specific extension attributes
              dietaryOptions: catDetails.dietary_options || p.dietary_options || [],
              dietary_options: catDetails.dietary_options || p.dietary_options || [],
              serviceStyles: catDetails.service_styles || p.service_styles || [],
              service_styles: catDetails.service_styles || p.service_styles || [],
              minGuests: catDetails.min_guests || p.min_guests || "100",
              min_guests: catDetails.min_guests || p.min_guests || "100",
              maxGuests: catDetails.max_guests || p.max_guests || "3000",
              max_guests: catDetails.max_guests || p.max_guests || "3000",
              featuredDishes: catDetails.featured_dishes || p.featured_dishes || [],
              featured_dishes: catDetails.featured_dishes || p.featured_dishes || [],
              menuCategories: catDetails.menu_categories || p.menu_categories || [],
              menu_categories: catDetails.menu_categories || p.menu_categories || [],
              staffingDetails: catDetails.staffing_details || p.staffing_details || "Uniformed Waitstaff & Live Counter Chefs Included",
              staffing_details: catDetails.staffing_details || p.staffing_details || "Uniformed Waitstaff & Live Counter Chefs Included",

              // Makeup Artist specific extension attributes
              makeupStyles: catDetails.makeup_styles || p.makeup_styles || [],
              makeup_styles: catDetails.makeup_styles || p.makeup_styles || [],
              brandsUsed: catDetails.brands_used || p.brands_used || [],
              brands_used: catDetails.brands_used || p.brands_used || [],
              trialPolicy: catDetails.trial_policy || p.trial_policy || "Paid Trial Available (Deductible upon booking)",
              trial_policy: catDetails.trial_policy || p.trial_policy || "Paid Trial Available (Deductible upon booking)",
              locationAvailability: catDetails.location_availability || p.location_availability || "Both On-Location & Studio",
              location_availability: catDetails.location_availability || p.location_availability || "Both On-Location & Studio",
              travelRadius: catDetails.travel_radius || p.travel_radius || "Worldwide & Destination Weddings",
              travel_radius: catDetails.travel_radius || p.travel_radius || "Worldwide & Destination Weddings",
              teamSize: catDetails.team_size || p.team_size || "Artist + 2 Senior Assistants for Hair & Draping",
              team_size: catDetails.team_size || p.team_size || "Artist + 2 Senior Assistants for Hair & Draping",
              beforeAfterGallery: catDetails.before_after_gallery || p.before_after_gallery || [],
              before_after_gallery: catDetails.before_after_gallery || p.before_after_gallery || [],
              featuredLooks: catDetails.featured_looks || p.featured_looks || [],
              featured_looks: catDetails.featured_looks || p.featured_looks || [],

              // Mehendi Artist specific extension attributes
              mehendiStyles: catDetails.mehendi_styles || p.mehendi_styles || [],
              mehendi_styles: catDetails.mehendi_styles || p.mehendi_styles || [],
              mehendiServiceTypes: catDetails.service_types || p.service_types || [],
              mehendi_service_types: catDetails.service_types || p.service_types || [],
              avgApplicationTime: catDetails.avg_application_time || p.avg_application_time || "4 Hours for Full Bridal",
              avg_application_time: catDetails.avg_application_time || p.avg_application_time || "4 Hours for Full Bridal",
              artistsCount: catDetails.artists_count || p.artists_count || "Team of 4 Professional Henna Artists",
              artists_count: catDetails.artists_count || p.artists_count || "Team of 4 Professional Henna Artists",
              designCollections: catDetails.design_collections || p.design_collections || [],
              design_collections: catDetails.design_collections || p.design_collections || [],
              featuredDesigns: catDetails.featured_designs || p.featured_designs || [],
              featured_designs: catDetails.featured_designs || p.featured_designs || [],
              stainCarePolicy: catDetails.stain_care_policy || p.stain_care_policy || "100% Organic Henna Cones • Deep Color Guarantee",
              stain_care_policy: catDetails.stain_care_policy || p.stain_care_policy || "100% Organic Henna Cones • Deep Color Guarantee",
              organicHennaCertified: Boolean(catDetails.organic_henna_certified ?? p.organic_henna_certified ?? true),
              organic_henna_certified: Boolean(catDetails.organic_henna_certified ?? p.organic_henna_certified ?? true),

              storefront: sf,
              plan: v.plan || (v.isVerified ? "Verified Partner" : "Registered Partner"),
              planCode: v.planCode || "free",
              isSubscribed: Boolean(v.isSubscribed),
              is_verified: Boolean(v.isVerified),
              isVerified: Boolean(v.isVerified),
            };

            if (typeof window !== "undefined") {
              localStorage.setItem("cloche_active_vendor_identity", JSON.stringify(resolvedVendor));
            }
            return resolvedVendor;
          }
        } else {
          const errJson = await res.json().catch(() => ({}));
          console.error("[vendorStore] Profile API error:", res.status, errJson);
          if (res.status === 401 || res.status === 403) {
            return {
              id: "",
              name: "",
              boutique_name: "",
              category: "",
              district: "",
              city: "",
              profile_completion_percentage: 0,
            };
          }
        }
      } catch (err) {
        console.error("[vendorStore] Failed to fetch authenticated vendor profile from DB:", err);
      } finally {
        inFlightProfileFetch = null;
      }
    }

    return getActiveVendorIdentity();
  })();

  return inFlightProfileFetch;
}

/**
 * Clears cached active vendor identity and user session caches on logout.
 */
export function clearActiveVendorIdentity() {
  inFlightProfileFetch = null;
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem("cloche_active_vendor_identity");
      localStorage.removeItem("cloche_user_data");
      localStorage.removeItem("cloche_registered_vendors");
      localStorage.removeItem("cloche_partner_logged_in");
      localStorage.removeItem("auth_token");
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith("sb-") && key.includes("-auth-token")) {
          localStorage.removeItem(key);
        }
      });
      sessionStorage.clear();
    } catch (e) { }
  }
}

/**
 * Retrieves current active vendor identity from session storage / auth
 */
export function getActiveVendorIdentity(): VendorProfileData {
  const emptyVendor: VendorProfileData = {
    id: "",
    name: "",
    boutique_name: "",
    category: "",
    district: "",
    city: "",
    profile_completion_percentage: 0,
  };

  if (typeof window === "undefined") {
    return emptyVendor;
  }

  try {
    const rawActive = localStorage.getItem("cloche_active_vendor_identity");
    if (rawActive) {
      const parsed = JSON.parse(rawActive);
      if (parsed && parsed.id) {
        return parsed;
      }
    }
  } catch (e) { }

  return emptyVendor;
}
