import type { Step1CategoryKey, VendorPackageItem } from "./vendorRegistrationConfig";

export type PricingStructureMode =
  | "services_and_packages"
  | "starting_price_and_packages"
  | "per_unit_or_custom";

export interface CategoryServiceOption {
  label: string;
  icon: "camera" | "film" | "album" | "users" | "sparkles" | "check";
}

export interface CategoryFieldDef {
  id: string;
  label: string;
  type: "text" | "number" | "select" | "textarea";
  placeholder?: string;
  options?: string[];
  required?: boolean;
  colSpan?: 1 | 2;
  helperText?: string;
}

export interface CategoryFieldSectionDef {
  id: string;
  title: string;
  subtitle?: string;
  fields: CategoryFieldDef[];
}

export interface CategoryMultiSelectGroupDef {
  id: string;
  title: string;
  subtitle?: string;
  options: string[];
  allowCustom?: boolean;
}

export interface PackageFieldDef {
  id: string;
  label: string;
  type: "text" | "number" | "select" | "boolean";
  placeholder?: string;
  options?: string[];
}

export interface VendorCategoryRegistrationConfig {
  categoryKey: Step1CategoryKey;
  displayName: string;
  businessDetails: {
    subtitle: string;
    businessNameLabel: string;
    businessNamePlaceholder: string;
    leadPersonLabel?: string;
    leadPersonPlaceholder?: string;
    profileTitleLabel: string;
    profileTitlePlaceholder: string;
    descriptionPlaceholder: string;
    experienceOptions: string[];
    specialtiesLabel: string;
    specialtiesRequired?: boolean;
    specialtyOptions: string[];
    allowCustomSpecialties: boolean;
    detailSections: CategoryFieldSectionDef[];
    capabilityGroups: CategoryMultiSelectGroupDef[];
  };
  servicesAndPricing: {
    subtitle: string;
    pricingMode: PricingStructureMode;
    servicesLabel: string;
    serviceOptions: CategoryServiceOption[];
    allowCustomServices: boolean;
    startingPriceLabel: string;
    startingPricePlaceholder: string;
    pricingNotesLabel: string;
    pricingNotesPlaceholder: string;
    rateGuideFields?: CategoryFieldDef[];
    packagesEnabled: boolean;
    isProductCatalog?: boolean;
    packagesLabel: string;
    packageEntitySingular: string;
    packagesHelpText: string;
    packagePriceLabel: string;
    inclusionsLabel: string;
    inclusionPlaceholder: string;
    startingPriceRequired: boolean;
    packageFields: PackageFieldDef[];
    starterPackages: VendorPackageItem[];
  };
  portfolio: {
    coverRecommendation: string;
    maxGalleryPhotos: number;
    supportsVideoLink: boolean;
    videoLabel: string;
    videoPlaceholder: string;
    photoCategories: string[];
  };
  verification?: {
    businessProofHint?: string;
  };
}

export const EXPERIENCE_OPTIONS: string[] = [
  "Less than 1 year",
  "1–3 years",
  "3–5 years",
  "5–8 years",
  "8+ years",
  "10+ years",
  "15+ years",
];

const LANGUAGE_OPTIONS = [
  "Malayalam",
  "English",
  "Hindi",
  "Tamil",
  "Kannada",
  "Telugu",
];

export const CATEGORY_REGISTRATION_CONFIGS: Record<
  Step1CategoryKey,
  VendorCategoryRegistrationConfig
> = {
  /* =========================================================================
     1. PHOTOGRAPHER (Prompt Section 3)
     ========================================================================= */
  photographer: {
    categoryKey: "photographer",
    displayName: "Photographer",
    businessDetails: {
      subtitle: "Share your photography studio profile, style specializations, equipment, and deliverables.",
      businessNameLabel: "Photography studio / business name",
      businessNamePlaceholder: "Studio Royale Photography",
      leadPersonLabel: "Lead photographer / artist name",
      leadPersonPlaceholder: "e.g. Arjun Menon",
      profileTitleLabel: "Profile title",
      profileTitlePlaceholder: "Candid & Editorial Wedding Photography Experts",
      descriptionPlaceholder:
        "Capturing your most meaningful moments with artistry, warmth and timeless storytelling.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Photography styles",
      specialtyOptions: [
        "Candid",
        "Traditional",
        "Cinematic Still Photography",
        "Fine Art",
        "Documentary",
        "Editorial",
        "Portrait",
        "Natural Light",
        "Kerala Traditional Photography",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "service-scope",
          title: "What services do you offer?",
          subtitle: "Choose whether you offer Photography, Videography, or Both Photography and Videography.",
          fields: [
            {
              id: "mediaServiceScope",
              label: "What services do you offer?",
              type: "select",
              options: ["Photography", "Videography", "Both Photography and Videography"],
              colSpan: 2,
            },
          ],
        },
        {
          id: "studio-capacity",
          title: "Team, Languages & Booking Capacity",
          subtitle: "Help couples understand your crew availability and turnaround.",
          fields: [
            { id: "establishedYear", label: "Established year", type: "number", placeholder: "e.g. 2016" },
            { id: "teamSize", label: "Total team size", type: "number", placeholder: "e.g. 8" },
            { id: "photographersCount", label: "Number of photographers", type: "number", placeholder: "e.g. 4" },
            { id: "dailyEventCapacity", label: "Daily event capacity", type: "number", placeholder: "e.g. 2" },
            {
              id: "advanceBooking",
              label: "Advance booking window",
              type: "select",
              options: ["Up to 12+ months", "6-12 months", "3-6 months", "1-3 months", "Flexible / Short notice"],
            },
            { id: "deliveryTimeline", label: "Standard delivery timeline", type: "text", placeholder: "e.g. 3-4 weeks" },
            { id: "albumSizes", label: "Album sizes offered", type: "text", placeholder: "e.g. 12x36 in, 12x18 in Layflat" },
            { id: "albumSheets", label: "Typical album sheets", type: "text", placeholder: "e.g. 40-60 sheets" },
            { id: "travelCharges", label: "Outstation / travel charges", type: "text", placeholder: "e.g. Actuals beyond 50 km", colSpan: 2 },
          ],
        },
        {
          id: "videography-details",
          title: "Videography & Wedding Film Details (Optional)",
          subtitle: "Complete this section if you offer Wedding Films, Cinematic Videos, or Full Coverage.",
          fields: [
            {
              id: "videographyDescription",
              label: "Videography style & storytelling description",
              type: "textarea",
              placeholder: "Describe your 4K cinema gear, colour grading, drone coverage, and wedding film editing process.",
              colSpan: 2,
            },
            { id: "videographyDeliveryTimeline", label: "Film delivery timeline", type: "text", placeholder: "e.g. 4-6 weeks for teaser + full film" },
            { id: "videographyFilmDuration", label: "Standard feature film length", type: "text", placeholder: "e.g. 25-40 min cinema film + 3 min teaser" },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "languagesSupported",
          title: "Languages Supported",
          options: LANGUAGE_OPTIONS,
          allowCustom: true,
        },
        {
          id: "capabilities",
          title: "Equipment & Coverage Capabilities",
          options: [
            "Indoor Photography",
            "Outdoor Photography",
            "Drone Photography",
            "Multiple-Camera Coverage",
            "Team & Assistant Availability",
            "Travel & Destination Availability",
          ],
          allowCustom: true,
        },
        {
          id: "videographyOfferings",
          title: "Videography & Film Formats (Optional)",
          options: [
            "Wedding Films",
            "Cinematic Wedding Videos",
            "Highlight Videos",
            "Full Wedding Coverage",
            "Pre-Wedding Films",
            "4K Aerial Drone Coverage",
            "Same-Day Edits",
          ],
          allowCustom: true,
        },
        {
          id: "deliverables",
          title: "Deliverables Offered",
          options: [
            "Edited Photographs",
            "Photo Albums",
            "Raw Photographs (where offered)",
            "Highlight Photographs",
            "Wedding Films",
            "Highlight Videos",
            "Full Ceremony Film",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Select the photography & optional videography services you offer and build tailored wedding packages.",
      pricingMode: "services_and_packages",
      servicesLabel: "Photography & Videography Services Offered",
      serviceOptions: [
        { label: "Wedding Photography", icon: "camera" },
        { label: "Engagement Photography", icon: "camera" },
        { label: "Reception Photography", icon: "camera" },
        { label: "Pre-wedding Photography", icon: "camera" },
        { label: "Post-wedding Photography", icon: "camera" },
        { label: "Bridal Photography", icon: "sparkles" },
        { label: "Groom Photography", icon: "users" },
        { label: "Candid Photography", icon: "users" },
        { label: "Traditional Photography", icon: "camera" },
        { label: "Destination Wedding Photography", icon: "sparkles" },
        { label: "Wedding Films", icon: "film" },
        { label: "Cinematic Wedding Videos", icon: "film" },
        { label: "Highlight Videos", icon: "film" },
        { label: "Full Wedding Coverage", icon: "film" },
        { label: "Drone Coverage", icon: "camera" },
        { label: "Pre-wedding Films", icon: "film" },
        { label: "Birthday Photography", icon: "camera" },
        { label: "Maternity & Newborn Photography", icon: "sparkles" },
        { label: "Family Photography", icon: "users" },
        { label: "Corporate & Product Photography", icon: "check" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Starting Photography / Videography Price (from)",
      startingPricePlaceholder: "45000",
      pricingNotesLabel: "Additional Service Prices & Videography Notes",
      pricingNotesPlaceholder: "e.g. Extra photographer ₹12,000/day, Cinematic Film add-on ₹25,000, Drone session ₹10,000",
      packagesEnabled: true,
      packagesLabel: "Photography & Videography Packages",
      packageEntitySingular: "Package",
      packagesHelpText: "Add transparent photography, videography, or combined packages with coverage duration, team size, album or film specs.",
      packagePriceLabel: "Package Price (₹)",
      inclusionsLabel: "Additional Package Inclusions",
      inclusionPlaceholder: "e.g. Online private gallery, Same-day highlights",
      startingPriceRequired: false,
      packageFields: [
        {
          id: "serviceFocus",
          label: "Package type",
          type: "select",
          options: ["Photography Package", "Videography Package", "Combined Photo + Video Package"],
        },
        { id: "duration", label: "Event coverage duration", type: "text", placeholder: "e.g. 1 Day (8 hrs)" },
        { id: "teamCount", label: "Number of crew members", type: "number", placeholder: "e.g. 2" },
        { id: "editedCount", label: "Edited photos / film count", type: "text", placeholder: "e.g. 400+ Photos or 1 Teaser + Full Film" },
        { id: "albumSpecs", label: "Album size & sheets (if photo)", type: "text", placeholder: "e.g. 12x36 Canvera, 40 sheets" },
        { id: "filmDuration", label: "Film duration (if video)", type: "text", placeholder: "e.g. 25 min Cinema Film + 3 min Highlight" },
        { id: "videoAddon", label: "Video add-ons", type: "text", placeholder: "e.g. Optional Highlight Film (+₹20,000)" },
        { id: "droneAddon", label: "Drone add-ons", type: "text", placeholder: "e.g. Included / Optional (+₹8,000)" },
        { id: "deliveryTime", label: "Delivery time", type: "text", placeholder: "e.g. 3-4 Weeks" },
        { id: "travelPolicy", label: "Travel charges", type: "text", placeholder: "e.g. Free within city" },
        { id: "includesCandid", label: "Candid photography included", type: "boolean" },
        { id: "includesTraditional", label: "Traditional photography included", type: "boolean" },
        { id: "includesHighlightFilm", label: "Highlight / wedding film included", type: "boolean" },
      ],
      starterPackages: [
        {
          id: "starter-silver",
          name: "Silver Package",
          price: "45000",
          description: "Ideal for intimate ceremonies and single-day wedding celebrations.",
          inclusions: ["Online High-Res Gallery", "Pre-event Consultation"],
          isPopular: true,
          previewImage: "/images/photographers-cover-new.jpg",
          details: {
            duration: "1 Day (8 hours)",
            teamCount: "2",
            editedCount: "300 Photos",
            albumSpecs: "12x36 Premium Album (30 sheets)",
            deliveryTime: "3 Weeks",
            travelPolicy: "Included within city",
            includesCandid: true,
            includesTraditional: true,
          },
        },
        {
          id: "starter-gold",
          name: "Gold Package",
          price: "85000",
          description: "Comprehensive wedding storytelling with senior candid and traditional coverage.",
          inclusions: ["All Edited High-Res Photos", "Curated Wedding Highlights", "Couple Portraits"],
          isPopular: false,
          previewImage: "/images/photographers-cover.png",
          details: {
            duration: "2 Days Full Coverage",
            teamCount: "3",
            editedCount: "600+ Photos",
            albumSpecs: "12x36 Luxury Layflat (50 sheets)",
            videoAddon: "Highlight Reel Optional",
            droneAddon: "Included",
            deliveryTime: "4 Weeks",
            travelPolicy: "Actuals for outstation",
            includesCandid: true,
            includesTraditional: true,
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended size: 1920 x 600 px | Max size: 5 MB",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
      videoLabel: "Wedding Film / Portfolio Video Link (Optional)",
      videoPlaceholder: "Paste your YouTube or Vimeo wedding film link",
      photoCategories: [
        "Wedding Photographs",
        "Bridal Photographs",
        "Engagement Photographs",
        "Candid Photographs",
        "Traditional Photographs",
        "Pre-wedding Photographs",
        "Destination Weddings",
        "Album Samples",
        "Wedding Films",
        "Cinematic Highlights",
      ],
    },
  },

  /* =========================================================================
     2. WEDDING VENUE (Prompt Section 4)
     ========================================================================= */
  venue: {
    categoryKey: "venue",
    displayName: "Wedding Venue",
    businessDetails: {
      subtitle: "Provide your venue type, halls, guest capacities, facilities, and booking policies.",
      businessNameLabel: "Venue name",
      businessNamePlaceholder: "Bolgatty Palace Heritage Lawns",
      profileTitleLabel: "Venue tagline",
      profileTitlePlaceholder: "Waterfront Heritage Lawns & Grand Ballroom",
      descriptionPlaceholder:
        "Describe your property architecture, ambiance, lawns, halls, and signature wedding hospitality.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Event spaces & venue styles",
      specialtyOptions: [
        "Banquet Hall",
        "Outdoor Lawn",
        "Heritage Courtyard",
        "Beachfront Resort",
        "Convention Auditorium",
        "Luxury Resort",
        "Poolside Deck",
        "Traditional Mandapam",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "venue-specs",
          title: "Venue Specifications & Location Details",
          fields: [
            {
              id: "venueType",
              label: "Venue type",
              type: "select",
              options: [
                "Banquet Hall",
                "Luxury Resort & Hotel",
                "Heritage Palace / Courtyard",
                "Auditorium / Convention Centre",
                "Outdoor Lawn / Garden",
                "Beachfront Venue",
                "Boutique Villa / Retreat",
              ],
            },
            { id: "establishedYear", label: "Established year", type: "number", placeholder: "e.g. 2012" },
            { id: "hallsCount", label: "Number of halls & event spaces", type: "number", placeholder: "e.g. 3" },
            {
              id: "spaceSetting",
              label: "Indoor / Outdoor availability",
              type: "select",
              options: ["Both Indoor & Outdoor", "Indoor Only", "Outdoor Only"],
            },
            { id: "fullAddress", label: "Full street address", type: "text", placeholder: "Road, Landmark, Pincode", colSpan: 2 },
            { id: "mapLink", label: "Google Maps location URL", type: "text", placeholder: "https://maps.google.com/...", colSpan: 2 },
          ],
        },
        {
          id: "venue-capacity",
          title: "Capacity & Guest Accommodation",
          fields: [
            { id: "minCapacity", label: "Minimum guest capacity", type: "number", placeholder: "e.g. 100" },
            { id: "maxCapacity", label: "Maximum guest capacity", type: "number", placeholder: "e.g. 1500" },
            { id: "seatingCapacity", label: "Theatre / Ceremony seating capacity", type: "number", placeholder: "e.g. 800" },
            { id: "floatingCapacity", label: "Floating crowd capacity", type: "number", placeholder: "e.g. 1200" },
            { id: "diningCapacity", label: "Dining hall capacity", type: "number", placeholder: "e.g. 400" },
            { id: "roomsCount", label: "Number of guest rooms", type: "number", placeholder: "e.g. 24" },
          ],
        },
        {
          id: "venue-policies",
          title: "Venue Policies & Booking Terms",
          fields: [
            {
              id: "outsideCateringPolicy",
              label: "Outside catering policy",
              type: "select",
              options: ["Allowed (No extra fee)", "Allowed with kitchen/royalty fee", "In-house catering only"],
            },
            {
              id: "outsideDecoratorPolicy",
              label: "Outside decorator policy",
              type: "select",
              options: ["Outside decorators allowed", "Empaneled decorators only", "In-house decor only"],
            },
            { id: "eventTiming", label: "Permitted event timing", type: "text", placeholder: "e.g. 6:00 AM - 11:00 PM" },
            { id: "advancePayment", label: "Advance booking payment", type: "text", placeholder: "e.g. 30% on confirmation" },
            { id: "cancellationPolicy", label: "Cancellation / reschedule policy", type: "text", placeholder: "e.g. 50% refund 60 days prior", colSpan: 2 },
            { id: "additionalChargesPolicy", label: "Additional charges policy (Power, Cleaning, Sound)", type: "text", placeholder: "e.g. Generator fuel & late-hour overtime extra", colSpan: 2 },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "capabilities",
          title: "Venue Facilities & Amenities",
          options: [
            "Accommodation Available",
            "Parking",
            "Air Conditioning",
            "Generator / Power Backup",
            "Stage Included",
            "Kitchen & Catering Area",
            "Bridal Room",
            "Groom Room",
            "Garden / Lawn",
            "Lift & Accessibility",
            "Clean Restrooms",
            "Sound & Lighting Facilities",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Configure venue spaces, starting rentals, per-plate options, and hall packages.",
      pricingMode: "starting_price_and_packages",
      servicesLabel: "Venue Facilities & Offerings Included",
      serviceOptions: [
        { label: "Indoor Banquet Hall", icon: "sparkles" },
        { label: "Outdoor Lawn / Garden", icon: "sparkles" },
        { label: "Guest Accommodation", icon: "users" },
        { label: "In-house Catering", icon: "check" },
        { label: "Valet & Private Parking", icon: "check" },
        { label: "Bridal & Groom Changing Suites", icon: "users" },
        { label: "Stage & Basic Sound Setup", icon: "sparkles" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Starting Venue Rental Price (from)",
      startingPricePlaceholder: "75000",
      pricingNotesLabel: "Taxes, Royalty & Additional Venue Charges",
      pricingNotesPlaceholder: "e.g. GST extra as applicable; valet attendants available on request",
      rateGuideFields: [
        { id: "vegPlatePrice", label: "Veg catering per plate (if in-house)", type: "number", placeholder: "e.g. 850" },
        { id: "nonVegPlatePrice", label: "Non-Veg catering per plate (if in-house)", type: "number", placeholder: "e.g. 1150" },
      ],
      packagesEnabled: true,
      packagesLabel: "Halls, Spaces & Rental Packages",
      packageEntitySingular: "Venue Space / Package",
      packagesHelpText: "Add individual halls, lawns, or full-property packages with capacity and pricing basis.",
      packagePriceLabel: "Rental Price (₹)",
      inclusionsLabel: "Included Facilities",
      inclusionPlaceholder: "e.g. AC Hall, 200 Chairs, Bridal Room, Power Backup",
      startingPriceRequired: false,
      packageFields: [
        { id: "hallOrSpaceName", label: "Hall or space name", type: "text", placeholder: "e.g. Grand Crystal Ballroom" },
        { id: "guestCapacity", label: "Guest capacity", type: "text", placeholder: "e.g. 600 Seated / 900 Floating" },
        {
          id: "pricingBasis",
          label: "Pricing basis",
          type: "select",
          options: ["Full Day Rental", "Half Day / Session", "Per Event", "Per Plate Package"],
        },
        { id: "duration", label: "Rental duration", type: "text", placeholder: "e.g. 12 Hours" },
        { id: "extraCharges", label: "Additional services & charges", type: "text", placeholder: "e.g. Overtime ₹8,000/hr after 11 PM" },
      ],
      starterPackages: [
        {
          id: "starter-venue-hall",
          name: "Main Banquet Hall Package",
          price: "95000",
          description: "Air-conditioned wedding auditorium & dining area with bridal suites.",
          inclusions: ["Central AC", "Bridal & Groom Suites", "Generator Backup", "Dedicated Parking"],
          isPopular: true,
          details: {
            hallOrSpaceName: "Main Heritage Hall",
            guestCapacity: "500-800 Guests",
            pricingBasis: "Full Day Rental",
            duration: "6:00 AM - 10:00 PM",
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended: Wide facade / ballroom photo (1920 x 600 px | Max 5 MB)",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
      videoLabel: "Venue Video Walkthrough Link (Optional)",
      videoPlaceholder: "Paste YouTube or Vimeo venue tour link",
      photoCategories: [
        "Exterior",
        "Interior",
        "Wedding Stages",
        "Dining Areas",
        "Rooms",
        "Gardens",
        "Parking",
      ],
    },
  },

  /* =========================================================================
     3. BRIDAL STUDIO (Dedicated Bridal Dress & Outfit Rentals)
     ========================================================================= */
  bridal_studio: {
    categoryKey: "bridal_studio",
    displayName: "Bridal Studio",
    businessDetails: {
      subtitle: "Showcase your bridal rental collections, dress sizes, rental duration, and fitting services.",
      businessNameLabel: "Bridal studio / boutique name",
      businessNamePlaceholder: "Zari & Silk Bridal Studio",
      leadPersonLabel: "Head stylist / boutique owner name",
      leadPersonPlaceholder: "e.g. Ananya Varma",
      profileTitleLabel: "Bridal studio tagline",
      profileTitlePlaceholder: "Designer Bridal Lehenga, Silk Saree & Wedding Gown Rentals",
      descriptionPlaceholder:
        "Highlight your bridal rental collections, hygiene & dry-cleaning standards, size range, and alteration support.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Bridal dress & outfit types",
      specialtyOptions: [
        "Bridal Lehengas",
        "Bridal Sarees & Kanjeevarams",
        "Christian Wedding Gowns",
        "Nikah & Reception Outfits",
        "Kerala Kasavu Bridal Wear",
        "Engagement & Sangeet Lehengas",
        "Haldi & Mehendi Outfits",
        "Bridal Veils & Dupattas",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "bridal-rental-details",
          title: "Bridal Collections, Sizing & Rental Policies",
          fields: [
            { id: "bridalCollections", label: "Featured bridal collections", type: "text", placeholder: "e.g. Royal Zardozi, Pastel Organza, Heritage Kasavu", colSpan: 2 },
            { id: "rentalDuration", label: "Standard rental duration", type: "text", placeholder: "e.g. 3 to 5 Days (extendable)" },
            { id: "availableSizes", label: "Available bridal sizes", type: "text", placeholder: "e.g. XS, S, M, L, XL, XXL & Plus Sizes" },
            {
              id: "alterationAvailability",
              label: "Alteration & customisation availability",
              type: "select",
              options: [
                "Complimentary custom fit alterations included",
                "Paid custom fitting & sleeve additions available",
                "Minor sizing adjustments only",
                "Made-to-measure bespoke rental also offered",
              ],
            },
            { id: "securityDepositPolicy", label: "Refundable security deposit policy", type: "text", placeholder: "e.g. 30-50% refundable upon return" },
            {
              id: "storePresence",
              label: "Storefront availability",
              type: "select",
              options: ["Both Physical Showroom & Online", "Physical Showroom Only", "By Appointment Studio"],
            },
            {
              id: "homeTrialsAvailable",
              label: "Trial options",
              type: "select",
              options: ["In-store trials", "Home & in-store trials", "Virtual + in-store trials"],
            },
            { id: "showroomAddress", label: "Store location / showroom address", type: "text", placeholder: "Building, Street, City", colSpan: 2 },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "capabilities",
          title: "Bridal Studio Services",
          options: [
            "Outfit Rental",
            "Custom Size Alterations",
            "Complimentary Dry Cleaning",
            "Bridal Styling Consultation",
            "Jewellery & Veil Pairing",
            "Home Trial Available",
            "Courier Pickup & Return",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Select your bridal outfit categories and build transparent bridal rental packages.",
      pricingMode: "starting_price_and_packages",
      servicesLabel: "Bridal Outfit & Collection Offerings",
      serviceOptions: [
        { label: "Bridal Lehengas on Rent", icon: "sparkles" },
        { label: "Wedding Gowns on Rent", icon: "sparkles" },
        { label: "Silk Bridal Sarees", icon: "sparkles" },
        { label: "Nikah & Reception Couture", icon: "sparkles" },
        { label: "Haldi & Mehendi Ensembles", icon: "check" },
        { label: "Custom Fit Alterations", icon: "check" },
        { label: "Bridal Dupatta & Veil Styling", icon: "check" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Starting Bridal Rental Price (from)",
      startingPricePlaceholder: "8500",
      pricingNotesLabel: "Deposit, Alteration & Extension Pricing Notes",
      pricingNotesPlaceholder: "e.g. 4-day rental includes custom blouse fitting and dry-cleaning; extension ₹1,500/day",
      packagesEnabled: true,
      isProductCatalog: true,
      packagesLabel: "Bridal Rental Packages & Outfits",
      packageEntitySingular: "Bridal Outfit / Package",
      packagesHelpText: "Add bridal dress rental packages or individual designer lehengas/gowns with sizes, duration, and alteration details.",
      packagePriceLabel: "Rental Price (₹)",
      inclusionsLabel: "Outfit & Package Inclusions",
      inclusionPlaceholder: "e.g. Custom blouse alteration, Cancan & dupatta styling, Dry cleaning",
      startingPriceRequired: false,
      packageFields: [
        {
          id: "productCategory",
          label: "Bridal outfit type",
          type: "select",
          options: ["Bridal Lehenga", "Bridal Saree", "Wedding Gown", "Nikah Ensemble", "Reception Dress", "Haldi / Mehendi Set", "Bridal Accessories"],
        },
        { id: "outfitCollection", label: "Collection name", type: "text", placeholder: "e.g. Maharani Heritage Edit" },
        { id: "sizes", label: "Available sizes", type: "text", placeholder: "e.g. XS, S, M, L, XL" },
        { id: "duration", label: "Rental duration", type: "text", placeholder: "e.g. 4 Days" },
        { id: "securityDeposit", label: "Security deposit (₹)", type: "number", placeholder: "e.g. 8000" },
        { id: "alterationCharges", label: "Alteration & customisation", type: "text", placeholder: "e.g. Complimentary custom fitting" },
      ],
      starterPackages: [
        {
          id: "starter-bridal-1",
          name: "Royal Zardozi Bridal Lehenga Rental",
          price: "15000",
          description: "Hand-embroidered bridal lehenga with custom-fitted blouse and double dupatta.",
          inclusions: ["Custom Fit Alteration", "Double Dupatta Styling", "Dry Cleaning Included"],
          isPopular: true,
          details: {
            productCategory: "Bridal Lehenga",
            outfitCollection: "Heritage Bridal Edit",
            sizes: "XS, S, M, L, XL",
            duration: "4 Days",
            securityDeposit: "10000",
            alterationCharges: "Complimentary custom fitting",
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended: Bridal studio showroom & lehenga lookbook banner (1920 x 600 px)",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
      videoLabel: "Bridal Collection Lookbook Video (Optional)",
      videoPlaceholder: "Paste YouTube or Instagram lookbook link",
      photoCategories: [
        "Bridal Collections",
        "Lehengas",
        "Bridal Sarees",
        "Wedding Gowns",
        "Nikah & Reception",
        "Bridal Accessories",
      ],
    },
  },

  /* =========================================================================
     4. GROOM STUDIO (Dedicated Groom Outfit Rentals)
     ========================================================================= */
  groom_studio: {
    categoryKey: "groom_studio",
    displayName: "Groom Studio",
    businessDetails: {
      subtitle: "Showcase your sherwani, suit, tuxedo, and ceremonial groom outfit rentals.",
      businessNameLabel: "Groom studio / menswear business name",
      businessNamePlaceholder: "Raja Menswear & Groom Studio",
      leadPersonLabel: "Master tailor / studio manager name",
      leadPersonPlaceholder: "e.g. Vikramaditya Menon",
      profileTitleLabel: "Groom studio tagline",
      profileTitlePlaceholder: "Luxury Sherwanis, Jodhpuri Bandhgalas & Bespoke Tuxedos on Rent",
      descriptionPlaceholder:
        "Highlight your groom collections, custom tailored fittings, footwear & safa pairings, and rental hygiene care.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Groom outfit types",
      specialtyOptions: [
        "Designer Sherwanis",
        "Jodhpuri Bandhgalas",
        "Tuxedos & 3-Piece Suits",
        "Indo-Western Ensembles",
        "Traditional Kurta & Mundu",
        "Groom Haldi & Sangeet Kurtas",
        "Safas, Mojris & Groom Accessories",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "groom-rental-details",
          title: "Groom Collections, Sizing & Rental Policies",
          fields: [
            { id: "groomCollections", label: "Featured groom collections", type: "text", placeholder: "e.g. Royal Ivory Sherwanis, Classic Black Tuxedos", colSpan: 2 },
            { id: "rentalDuration", label: "Standard rental duration", type: "text", placeholder: "e.g. 3 to 4 Days" },
            { id: "availableSizes", label: "Available chest / collar sizes", type: "text", placeholder: "e.g. 36 to 46, Custom Fitting Included" },
            {
              id: "alterationAvailability",
              label: "Alteration & customisation availability",
              type: "select",
              options: [
                "Complimentary sleeve & waist tailoring included",
                "Paid customisation & monogramming available",
                "Minor length adjustments included",
                "Made-to-measure bespoke tailoring also offered",
              ],
            },
            { id: "securityDepositPolicy", label: "Refundable security deposit policy", type: "text", placeholder: "e.g. ₹5,000 - ₹10,000 refundable" },
            {
              id: "storePresence",
              label: "Storefront availability",
              type: "select",
              options: ["Physical Showroom & Online", "Physical Showroom Only", "By Appointment Studio"],
            },
            {
              id: "deliveryOption",
              label: "Pickup & delivery",
              type: "select",
              options: ["In-store Pickup & Return", "Doorstep Delivery & Pickup", "Pan-Kerala Courier Available"],
            },
            { id: "showroomAddress", label: "Store location / showroom address", type: "text", placeholder: "Building, Street, City", colSpan: 2 },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "capabilities",
          title: "Groom Studio Services",
          options: [
            "Outfit Rental",
            "Tailored Alterations",
            "Groom & Best-Man Group Combos",
            "Safa & Stole Tying Support",
            "Mojri & Brooch Pairing",
            "Steam Press & Dry Cleaning",
            "Doorstep Delivery",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Select your groom outfit lines and build clear groom rental packages.",
      pricingMode: "starting_price_and_packages",
      servicesLabel: "Groom Outfits & Services Offered",
      serviceOptions: [
        { label: "Sherwanis on Rent", icon: "users" },
        { label: "Suits & Tuxedos on Rent", icon: "users" },
        { label: "Jodhpuri Bandhgalas", icon: "users" },
        { label: "Indo-Western Outfits", icon: "sparkles" },
        { label: "Haldi & Sangeet Kurta Sets", icon: "check" },
        { label: "Groom Accessories (Safa, Stole, Mojri)", icon: "check" },
        { label: "Tailored Alterations", icon: "check" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Starting Groom Rental Price (from)",
      startingPricePlaceholder: "5500",
      pricingNotesLabel: "Deposit, Alteration & Groomsmen Discount Notes",
      pricingNotesPlaceholder: "e.g. Custom sleeve & trouser fitting included; group discount on 4+ groomsmen outfits",
      packagesEnabled: true,
      isProductCatalog: true,
      packagesLabel: "Groom Rental Packages & Outfits",
      packageEntitySingular: "Groom Outfit / Package",
      packagesHelpText: "Add groom rental packages, sherwanis, or tuxedos with sizes, duration, and alteration details.",
      packagePriceLabel: "Rental Price (₹)",
      inclusionsLabel: "Outfit & Package Inclusions",
      inclusionPlaceholder: "e.g. Matching stole, Custom fitting, Dry cleaning",
      startingPriceRequired: false,
      packageFields: [
        {
          id: "productCategory",
          label: "Groom outfit type",
          type: "select",
          options: ["Sherwani", "Tuxedo / 3-Piece Suit", "Jodhpuri Bandhgala", "Indo-Western Set", "Kurta Pajama Set", "Groom Accessories"],
        },
        { id: "outfitCollection", label: "Collection name", type: "text", placeholder: "e.g. Royal Ivory Maharaja Edit" },
        { id: "sizes", label: "Available sizes", type: "text", placeholder: "e.g. 38, 40, 42, 44" },
        { id: "duration", label: "Rental duration", type: "text", placeholder: "e.g. 4 Days" },
        { id: "securityDeposit", label: "Security deposit (₹)", type: "number", placeholder: "e.g. 5000" },
        { id: "alterationCharges", label: "Alteration & customisation", type: "text", placeholder: "e.g. Included" },
      ],
      starterPackages: [
        {
          id: "starter-groom-1",
          name: "Ivory Raw Silk Sherwani Rental",
          price: "9500",
          description: "Handcrafted ivory sherwani complete with stole, kurta, and complimentary fitting.",
          inclusions: ["Custom Waist & Sleeve Fit", "Matching Stole & Brooch", "Steam Press Included"],
          isPopular: true,
          details: {
            productCategory: "Sherwani",
            outfitCollection: "Nawab Heritage Collection",
            sizes: "38, 40, 42, 44",
            duration: "4 Days",
            securityDeposit: "6000",
            alterationCharges: "Complimentary custom fit",
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended: Groom studio menswear lookbook banner (1920 x 600 px)",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
      videoLabel: "Groom Collection Reel Link (Optional)",
      videoPlaceholder: "Paste YouTube or Vimeo showcase link",
      photoCategories: [
        "Groom Collections",
        "Sherwanis",
        "Suits & Tuxedos",
        "Jodhpuri Suits",
        "Indo-Western",
        "Groom Accessories",
      ],
    },
  },

  /* =========================================================================
     5. WEDDING STUDIO (Combined Bridal & Groom Clothing Rentals — Independent Sections)
     ========================================================================= */
  wedding_studio: {
    categoryKey: "wedding_studio",
    displayName: "Wedding Studio",
    businessDetails: {
      subtitle: "Manage both Bridal and Groom rental collections independently under one Wedding Studio storefront.",
      businessNameLabel: "Wedding studio / business name",
      businessNamePlaceholder: "Aurelia Wedding Studio",
      leadPersonLabel: "Creative director / studio owner name",
      leadPersonPlaceholder: "e.g. Nandini & Karthik",
      profileTitleLabel: "Wedding studio tagline",
      profileTitlePlaceholder: "Coordinated Bridal & Groom Couture Rentals Under One Roof",
      descriptionPlaceholder:
        "Describe your combined bridal and groom collections, colour-coordinated couple ensembles, sizing range, and fittings.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Bridal & groom highlights",
      specialtyOptions: [
        "Bridal Lehengas",
        "Bridal Sarees & Gowns",
        "Groom Sherwanis",
        "Groom Suits & Tuxedos",
        "Coordinated Couple Ensembles",
        "Haldi & Mehendi Couple Sets",
        "Kerala Traditional Couple Attire",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "wedding-bridal-section",
          title: "Bridal Collection & Rental Details",
          subtitle: "Independently manage your bridal outfits, sizing, rental duration, and alterations.",
          fields: [
            { id: "bridalCollections", label: "Bridal collections", type: "text", placeholder: "e.g. Velvet Lehengas, Kanjeevarams, Bridal Gowns", colSpan: 2 },
            { id: "bridalOutfitTypes", label: "Bridal outfit types offered", type: "text", placeholder: "e.g. Lehengas, Gowns, Sarees, Nikah Ensembles" },
            { id: "bridalRentalDuration", label: "Bridal rental duration", type: "text", placeholder: "e.g. 4 Days" },
            { id: "bridalAvailableSizes", label: "Bridal available sizes", type: "text", placeholder: "e.g. XS, S, M, L, XL, XXL" },
            {
              id: "bridalAlterationAvailability",
              label: "Bridal alteration & customisation",
              type: "select",
              options: ["Complimentary custom fit", "Paid bespoke alterations", "Standard sizing adjustments", "Both rental & made-to-measure"],
            },
          ],
        },
        {
          id: "wedding-groom-section",
          title: "Groom Collection & Rental Details",
          subtitle: "Independently manage your groom sherwanis, suits, sizing, and alterations.",
          fields: [
            { id: "groomCollections", label: "Groom collections", type: "text", placeholder: "e.g. Zardozi Sherwanis, Classic Tuxedos, Jodhpuri Suits", colSpan: 2 },
            { id: "groomOutfitTypes", label: "Groom outfit types offered", type: "text", placeholder: "e.g. Sherwanis, Tuxedos, Suits, Indo-Western" },
            { id: "groomRentalDuration", label: "Groom rental duration", type: "text", placeholder: "e.g. 4 Days" },
            { id: "groomAvailableSizes", label: "Groom available sizes", type: "text", placeholder: "e.g. 36 to 46" },
            {
              id: "groomAlterationAvailability",
              label: "Groom alteration & customisation",
              type: "select",
              options: ["Complimentary custom tailoring", "Paid bespoke alterations", "Standard sleeve/waist adjustment", "Both rental & bespoke tailoring"],
            },
          ],
        },
        {
          id: "wedding-studio-ops",
          title: "Studio Location, Trials & Rental Operations",
          fields: [
            {
              id: "storePresence",
              label: "Online & physical store availability",
              type: "select",
              options: ["Both Physical Showroom & Online", "Physical Showroom Only", "Online Studio Only"],
            },
            {
              id: "businessModel",
              label: "Sales & rental mode",
              type: "select",
              options: ["Rental Focused", "Both Rental & Sales", "Custom Couture + Rentals"],
            },
            {
              id: "homeTrialsAvailable",
              label: "Couple fitting & home trials",
              type: "select",
              options: ["In-store couple trials", "Yes - Home & in-store trials", "Virtual + in-store trials"],
            },
            {
              id: "deliveryOption",
              label: "Delivery & shipping",
              type: "select",
              options: ["Pickup & Doorstep City Delivery", "In-store Pickup & Return", "Pan-India Shipping Available"],
            },
            { id: "showroomAddress", label: "Showroom location / address", type: "text", placeholder: "Floor, Street, City", colSpan: 2 },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "bridalCapabilities",
          title: "Bridal Studio Services",
          options: [
            "Bridal Lehenga & Gown Rental",
            "Custom Bridal Blouse Fitting",
            "Dupatta & Veil Styling",
            "Bridal Hygiene & Dry Cleaning",
          ],
          allowCustom: true,
        },
        {
          id: "groomCapabilities",
          title: "Groom Studio Services",
          options: [
            "Sherwani & Tuxedo Rental",
            "Tailored Groom Alterations",
            "Safa, Stole & Mojri Pairing",
            "Coordinated Couple Colour Matching",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Configure both bridal and groom rental lines and manage separate rental packages for each.",
      pricingMode: "starting_price_and_packages",
      servicesLabel: "Bridal & Groom Rental Services Offered",
      serviceOptions: [
        { label: "Bridal Lehengas & Sarees on Rent", icon: "sparkles" },
        { label: "Bridal Wedding Gowns on Rent", icon: "sparkles" },
        { label: "Groom Sherwanis on Rent", icon: "users" },
        { label: "Groom Suits & Tuxedos on Rent", icon: "users" },
        { label: "Coordinated Couple Wedding Sets", icon: "sparkles" },
        { label: "Bridal Custom Fit Alterations", icon: "check" },
        { label: "Groom Tailored Alterations", icon: "check" },
        { label: "Couple Accessories Styling", icon: "check" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Starting Rental Price (from)",
      startingPricePlaceholder: "8500",
      pricingNotesLabel: "Bridal & Groom Deposit, Alteration & Couple Combo Notes",
      pricingNotesPlaceholder: "e.g. Special discount on combined bridal + groom rental booking; complimentary fittings for both",
      packagesEnabled: true,
      isProductCatalog: true,
      packagesLabel: "Bridal & Groom Rental Packages",
      packageEntitySingular: "Bridal / Groom Rental Package",
      packagesHelpText: "Add Bridal Collection packages, Groom Collection packages, or Couple Ensembles independently.",
      packagePriceLabel: "Rental Price (₹)",
      inclusionsLabel: "Package & Outfit Inclusions",
      inclusionPlaceholder: "e.g. Custom fitting, Matching stole/dupatta, Dry cleaning",
      startingPriceRequired: false,
      packageFields: [
        {
          id: "collectionSide",
          label: "Collection side",
          type: "select",
          options: ["Bridal Collection", "Groom Collection", "Couple Ensemble"],
        },
        {
          id: "productCategory",
          label: "Outfit type",
          type: "select",
          options: [
            "Bridal Lehenga",
            "Bridal Saree",
            "Wedding Gown",
            "Groom Sherwani",
            "Suit / Tuxedo",
            "Kurta & Indo-Western",
            "Couple Coordinated Set",
            "Accessories",
          ],
        },
        { id: "sizes", label: "Available sizes", type: "text", placeholder: "e.g. XS-XXL / 36-46" },
        { id: "rentalPrice", label: "Rental price (₹)", type: "number", placeholder: "e.g. 12000" },
        { id: "duration", label: "Rental duration", type: "text", placeholder: "e.g. 4 Days" },
        { id: "securityDeposit", label: "Security deposit (₹)", type: "number", placeholder: "e.g. 10000" },
        { id: "alterationCharges", label: "Alteration & customisation", type: "text", placeholder: "e.g. Complimentary custom fit" },
      ],
      starterPackages: [
        {
          id: "starter-wedding-bridal-1",
          name: "Royal Bridal Lehenga Rental",
          price: "15000",
          description: "Hand-embroidered bridal lehenga with complimentary blouse alteration & styling.",
          inclusions: ["Bridal Custom Fitting", "Double Dupatta", "Dry Cleaning Included"],
          isPopular: true,
          details: {
            collectionSide: "Bridal Collection",
            productCategory: "Bridal Lehenga",
            sizes: "XS, S, M, L, XL",
            rentalPrice: "15000",
            duration: "4 Days",
            securityDeposit: "10000",
            alterationCharges: "Complimentary custom fit",
          },
        },
        {
          id: "starter-wedding-groom-1",
          name: "Heritage Groom Sherwani Rental",
          price: "11000",
          description: "Bespoke silk sherwani ensemble with tailored sleeve/waist fitting and stole.",
          inclusions: ["Groom Tailoring Included", "Stole & Safa Option", "Dry Cleaning Included"],
          isPopular: false,
          details: {
            collectionSide: "Groom Collection",
            productCategory: "Groom Sherwani",
            sizes: "38, 40, 42, 44",
            rentalPrice: "11000",
            duration: "4 Days",
            securityDeposit: "8000",
            alterationCharges: "Complimentary tailoring",
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended: Bridal & groom couple couture banner (1920 x 600 px)",
      maxGalleryPhotos: 24,
      supportsVideoLink: true,
      videoLabel: "Couple Collection Lookbook Video (Optional)",
      videoPlaceholder: "Paste YouTube or Vimeo showcase link",
      photoCategories: [
        "Bridal Collections",
        "Groom Collections",
        "Couple Ensembles",
        "Lehengas & Sarees",
        "Sherwanis & Suits",
        "Accessories",
      ],
    },
  },

  /* =========================================================================
     5. DECORATOR (Prompt Section 7)
     ========================================================================= */
  decorator: {
    categoryKey: "decorator",
    displayName: "Decorator",
    businessDetails: {
      subtitle: "Share your event design philosophy, production crew, floral/lighting capabilities, and stage themes.",
      businessNameLabel: "Decoration business name",
      businessNamePlaceholder: "Aurelia Floral & Mandap Creations",
      leadPersonLabel: "Creative director / lead designer",
      leadPersonPlaceholder: "e.g. Meera Krishnan",
      profileTitleLabel: "Profile title",
      profileTitlePlaceholder: "Bespoke Wedding Stage, Mandap & Luxury Floral Designers",
      descriptionPlaceholder:
        "Tell couples about your signature decor style, fresh floral craft, structural design, and lighting artistry.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Decoration styles",
      specialtyOptions: [
        "Traditional Kerala Decoration",
        "Luxury Royal Decoration",
        "Minimal Ivory Decoration",
        "Floral Mandap",
        "Beach & Coastal Decor",
        "Garden & Bohemian",
        "Contemporary Chic",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "decor-team-ops",
          title: "Production Crew & Logistics",
          fields: [
            { id: "teamSize", label: "Decor & rigging team size", type: "number", placeholder: "e.g. 15" },
            { id: "eventsCompleted", label: "Weddings styled so far (optional)", type: "number", placeholder: "e.g. 120" },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "capabilities",
          title: "Production & Material Capabilities",
          options: [
            "Fresh Flowers",
            "Artificial / Silk Flowers",
            "LED & Architectural Lighting",
            "Chandeliers",
            "Fabric Decoration",
            "Custom Structures",
            "Custom Themes",
            "3D Preview Before Event",
            "Site Inspection",
            "Setup and Dismantling",
            "Weather Backup Arrangements",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Select the wedding areas you style and add structured stage & venue decor packages.",
      pricingMode: "services_and_packages",
      servicesLabel: "Decoration Services Offered",
      serviceOptions: [
        { label: "Wedding Stage", icon: "sparkles" },
        { label: "Mandap", icon: "sparkles" },
        { label: "Reception", icon: "sparkles" },
        { label: "Engagement", icon: "sparkles" },
        { label: "Haldi", icon: "sparkles" },
        { label: "Mehendi", icon: "sparkles" },
        { label: "Floral Decoration", icon: "sparkles" },
        { label: "Entrance Decoration", icon: "check" },
        { label: "Table Decoration", icon: "check" },
        { label: "Lighting Decoration", icon: "check" },
        { label: "Garden Decoration", icon: "sparkles" },
        { label: "Beach Decoration", icon: "sparkles" },
        { label: "Traditional Kerala Decoration", icon: "sparkles" },
        { label: "Luxury Decoration", icon: "sparkles" },
        { label: "Minimal Decoration", icon: "check" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Starting Decor Package Price (from)",
      startingPricePlaceholder: "35000",
      pricingNotesLabel: "Transport, Scaffolding & Exotic Flower Notes",
      pricingNotesPlaceholder: "e.g. Transport varies outside city limits; imported orchids quoted based on season",
      packagesEnabled: true,
      packagesLabel: "Decoration Packages",
      packageEntitySingular: "Decoration Package",
      packagesHelpText: "Specify decoration theme, stage dimensions, floral & lighting coverage, and transport.",
      packagePriceLabel: "Package Price (₹)",
      inclusionsLabel: "Additional Decor Elements",
      inclusionPlaceholder: "e.g. Welcome Signage, Bride & Groom Chairs",
      startingPriceRequired: false,
      packageFields: [
        { id: "theme", label: "Decoration theme", type: "text", placeholder: "e.g. Royal Ivory & Jasmine" },
        { id: "stageSize", label: "Stage size", type: "text", placeholder: "e.g. 24 x 12 ft" },
        { id: "floralDetails", label: "Floral arrangements", type: "text", placeholder: "e.g. Fresh Roses, Jasmine & Hydrangeas" },
        { id: "backdropDetails", label: "Backdrop styling", type: "text", placeholder: "e.g. Custom Wooden Arch & Drapes" },
        { id: "lightingDetails", label: "Lighting included", type: "text", placeholder: "e.g. Warm Fairy Lights & Uplighting" },
        { id: "seatingDetails", label: "Stage / Couple seating", type: "text", placeholder: "e.g. Vintage Royal Sofa" },
        { id: "entranceTableDetails", label: "Entrance & table decoration", type: "text", placeholder: "e.g. Floral Arch + 15 Centerpieces" },
        { id: "travelPolicy", label: "Transport charges", type: "text", placeholder: "e.g. Included up to 30 km" },
        { id: "setupDismantling", label: "Setup & dismantling included", type: "boolean" },
      ],
      starterPackages: [
        {
          id: "starter-decor-1",
          name: "Signature Floral Stage & Entrance",
          price: "65000",
          description: "Elegant stage decor with fresh florals, entrance arch, and ambient lighting.",
          inclusions: ["Bridal Seating Couch", "Welcome Board", "On-site Coordinator"],
          isPopular: true,
          details: {
            theme: "Classic Floral & Ivory",
            stageSize: "24 x 12 ft",
            floralDetails: "Fresh Seasonal Blooms & Foliage",
            backdropDetails: "Pleated Silk & Custom Floral Frame",
            lightingDetails: "Warm Wash & Chandelier Accents",
            entranceTableDetails: "Floral Entrance Arch Included",
            travelPolicy: "Included within city",
            setupDismantling: true,
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended: Wide wedding stage panorama (1920 x 600 px | Max 5 MB)",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
      videoLabel: "Decor Transformation Video Link (Optional)",
      videoPlaceholder: "Paste YouTube or Vimeo link of a completed wedding decor setup",
      photoCategories: [
        "Wedding Stages",
        "Reception Stages",
        "Floral Decorations",
        "Entrance Decorations",
        "Outdoor Decorations",
        "Lighting Arrangements",
        "Completed Projects",
      ],
    },
  },

  /* =========================================================================
     6. MAKEUP ARTIST (Prompt Section 8)
     ========================================================================= */
  makeup: {
    categoryKey: "makeup",
    displayName: "Makeup Artist",
    businessDetails: {
      subtitle: "Share your bridal artistry background, styles, premium brands used, and travel availability.",
      businessNameLabel: "Makeup studio / brand name",
      businessNamePlaceholder: "Glow Atelier by Ananya",
      leadPersonLabel: "Lead makeup artist name",
      leadPersonPlaceholder: "e.g. Ananya Nair",
      profileTitleLabel: "Profile title",
      profileTitlePlaceholder: "Luxury HD & Airbrush Bridal Makeup Studio",
      descriptionPlaceholder:
        "Describe your signature bridal skin-finish, hygiene standards, hairstyling & saree draping expertise.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Makeup styles",
      specialtyOptions: [
        "HD",
        "Airbrush",
        "Natural",
        "Traditional",
        "Glam",
        "Soft Glam",
        "Matte",
        "Dewy",
        "Minimal",
        "Editorial",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "makeup-ops",
          title: "Team, Languages & Cosmetics",
          fields: [
            { id: "teamSize", label: "Team & hair/draping assistants", type: "number", placeholder: "e.g. 4" },
            { id: "brandsUsed", label: "Key makeup brands used", type: "text", placeholder: "e.g. Charlotte Tilbury, MAC, NARS, Dior, Huda Beauty" },
            { id: "travelCharges", label: "Outstation / venue travel policy", type: "text", placeholder: "e.g. Travel extra beyond city limits", colSpan: 2 },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "languagesSupported",
          title: "Languages Supported",
          options: LANGUAGE_OPTIONS,
          allowCustom: true,
        },
        {
          id: "capabilities",
          title: "Additional Services & Studio Policies",
          options: [
            "Hair Styling",
            "Saree Draping",
            "Eyelashes Included",
            "Skin Preparation",
            "Makeup Trial",
            "Waterproof Makeup",
            "Studio Service",
            "On-Location Service",
            "Travel Available",
            "Early Morning Availability",
            "Destination Makeup",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Choose the bridal & occasion makeup services you offer and build clear look packages.",
      pricingMode: "services_and_packages",
      servicesLabel: "Makeup Services Offered",
      serviceOptions: [
        { label: "Bridal Makeup", icon: "sparkles" },
        { label: "Engagement Makeup", icon: "sparkles" },
        { label: "Reception Makeup", icon: "sparkles" },
        { label: "Haldi Makeup", icon: "sparkles" },
        { label: "Mehendi Makeup", icon: "sparkles" },
        { label: "Nikah Makeup", icon: "sparkles" },
        { label: "Christian Bridal Makeup", icon: "sparkles" },
        { label: "Hindu Bridal Makeup", icon: "sparkles" },
        { label: "Muslim Bridal Makeup", icon: "sparkles" },
        { label: "Kerala Traditional Bridal Makeup", icon: "sparkles" },
        { label: "Party Makeup", icon: "users" },
        { label: "Family Makeup", icon: "users" },
        { label: "Bridesmaid Makeup", icon: "users" },
        { label: "Groom Makeup", icon: "users" },
        { label: "Pre-wedding Makeup", icon: "camera" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Starting Bridal Makeup Price (from)",
      startingPricePlaceholder: "18000",
      pricingNotesLabel: "Trial Fees, Early Morning & Add-on Prices",
      pricingNotesPlaceholder: "e.g. Trial ₹3,500 (adjusted on confirmation), Guest makeup ₹4,500/person",
      packagesEnabled: true,
      packagesLabel: "Makeup Packages",
      packageEntitySingular: "Makeup Package",
      packagesHelpText: "Include makeup technique, hair/draping inclusions, brands, and travel details.",
      packagePriceLabel: "Package Price (₹)",
      inclusionsLabel: "Additional Inclusions",
      inclusionPlaceholder: "e.g. Mink Eyelashes, Jewellery Setting, Touch-up Kit",
      startingPriceRequired: false,
      packageFields: [
        {
          id: "makeupStyle",
          label: "Makeup style",
          type: "select",
          options: ["HD Bridal Makeup", "Airbrush Bridal Makeup", "Dewy / Natural Glam", "Traditional Bridal", "Soft Glam"],
        },
        { id: "functionsCount", label: "Number of functions", type: "number", placeholder: "e.g. 1" },
        { id: "peopleCount", label: "Number of people", type: "number", placeholder: "e.g. 1" },
        { id: "productsUsed", label: "Products / brands used", type: "text", placeholder: "e.g. MAC, NARS, Charlotte Tilbury" },
        { id: "travelPolicy", label: "Travel charges", type: "text", placeholder: "e.g. Complimentary within 15 km" },
        { id: "includesHair", label: "Hair styling included", type: "boolean" },
        { id: "includesDraping", label: "Saree draping included", type: "boolean" },
        { id: "includesTrial", label: "Makeup trial included", type: "boolean" },
      ],
      starterPackages: [
        {
          id: "starter-makeup-hd",
          name: "HD Signature Bridal Look",
          price: "22000",
          description: "Complete luxury HD bridal makeup, hairstyling, lashes, and saree draping.",
          inclusions: ["False Eyelashes", "Jewellery & Veil Setting", "International Luxury Kit"],
          isPopular: true,
          details: {
            makeupStyle: "HD Bridal Makeup",
            functionsCount: "1",
            peopleCount: "1",
            productsUsed: "Charlotte Tilbury, NARS, MAC",
            travelPolicy: "Venue travel extra beyond city",
            includesHair: true,
            includesDraping: true,
            includesTrial: false,
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended: Editorial bridal close-up portrait (1920 x 600 px | Max 5 MB)",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
      videoLabel: "Bridal Transformation / Reel Video Link (Optional)",
      videoPlaceholder: "Paste YouTube or Vimeo link",
      photoCategories: [
        "Bridal Looks",
        "Engagement Looks",
        "Reception Looks",
        "Traditional Makeup",
        "Natural Makeup",
        "Glam Makeup",
        "Transformations",
      ],
    },
  },

  /* =========================================================================
     7. MEHENDI ARTIST (Prompt Section 9)
     ========================================================================= */
  mehendi: {
    categoryKey: "mehendi",
    displayName: "Mehendi Artist",
    businessDetails: {
      subtitle: "Share your henna style expertise, natural ingredients, team size, and daily capacity.",
      businessNameLabel: "Mehendi studio / business name",
      businessNamePlaceholder: "Zoya Bridal Henna Artistry",
      leadPersonLabel: "Lead mehendi artist name",
      leadPersonPlaceholder: "e.g. Zoya Fathima",
      profileTitleLabel: "Profile title",
      profileTitlePlaceholder: "Intricate Organic Bridal Henna & Portrait Mehendi Artists",
      descriptionPlaceholder:
        "Describe your henna stain artistry, organic paste preparation, custom bridal storytelling, and group event speed.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Core henna styles",
      specialtyOptions: [
        "Bridal",
        "Arabic",
        "Traditional Indian",
        "Rajasthani",
        "Indo-Arabic",
        "Minimal",
        "Contemporary",
        "Portrait",
        "Couple",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "mehendi-ops",
          title: "Artists, Henna Quality & Booking Capacity",
          fields: [
            { id: "teamSize", label: "Team size (number of artists)", type: "number", placeholder: "e.g. 5" },
            { id: "dailyArtistCapacity", label: "Artists available per day", type: "number", placeholder: "e.g. 5" },
            {
              id: "hennaDetails",
              label: "Henna type & ingredients (where verified)",
              type: "text",
              placeholder: "e.g. 100% Organic Sojat Henna, Eucalyptus & Clove Essential Oil",
              colSpan: 2,
            },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "capabilities",
          title: "Design Customisation & Service Modes",
          options: [
            "Custom Initials",
            "Personalised Portraits",
            "Natural Chemical-Free Henna Verified",
            "Home Service",
            "Studio Service",
            "Destination Service",
            "Group Bookings",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Select the design types you offer, enter quick rates per hand/arm/feet, and build bridal/group packages.",
      pricingMode: "per_unit_or_custom",
      servicesLabel: "Design Types Offered",
      serviceOptions: [
        { label: "Bridal Mehendi", icon: "sparkles" },
        { label: "Arabic", icon: "sparkles" },
        { label: "Traditional Indian", icon: "sparkles" },
        { label: "Rajasthani", icon: "sparkles" },
        { label: "Indo-Arabic", icon: "sparkles" },
        { label: "Minimal", icon: "check" },
        { label: "Contemporary", icon: "check" },
        { label: "Portrait Mehendi", icon: "sparkles" },
        { label: "Couple Mehendi", icon: "users" },
        { label: "Engagement Mehendi", icon: "sparkles" },
        { label: "Guest and Family Mehendi", icon: "users" },
        { label: "Full-Hand Designs", icon: "check" },
        { label: "Feet Designs", icon: "check" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Bridal Mehendi Starting Price (from)",
      startingPricePlaceholder: "5500",
      pricingNotesLabel: "Application Time & Outstation Additional Charges",
      pricingNotesPlaceholder: "e.g. Travel extra for outstation; custom portrait sketch surcharge ₹1,500",
      rateGuideFields: [
        { id: "pricePerHand", label: "Per hand starting rate (₹)", type: "number", placeholder: "e.g. 500" },
        { id: "pricePerSide", label: "Per side guest rate (₹)", type: "number", placeholder: "e.g. 300" },
        { id: "fullHandPrice", label: "Full hand design rate (₹)", type: "number", placeholder: "e.g. 2500" },
        { id: "armPrice", label: "Up to elbow / arm rate (₹)", type: "number", placeholder: "e.g. 3500" },
        { id: "feetPrice", label: "Bridal feet design rate (₹)", type: "number", placeholder: "e.g. 2000" },
        { id: "groupBookingRate", label: "Group / guest hourly rate (₹)", type: "text", placeholder: "e.g. ₹2,000/hr per artist" },
      ],
      packagesEnabled: true,
      packagesLabel: "Bridal & Group Mehendi Packages",
      packageEntitySingular: "Mehendi Package",
      packagesHelpText: "Create structured bridal or family group henna packages with coverage & application duration.",
      packagePriceLabel: "Package Price (₹)",
      inclusionsLabel: "Package Inclusions",
      inclusionPlaceholder: "e.g. Complimentary Groom Hand Strip, Stain Care After-Balm",
      startingPriceRequired: false,
      packageFields: [
        {
          id: "packageScope",
          label: "Package type",
          type: "select",
          options: ["Bridal Package", "Engagement Package", "Group Booking", "Guest Event Counter"],
        },
        { id: "designCoverage", label: "Design coverage", type: "text", placeholder: "e.g. Both hands up to elbow + feet" },
        { id: "duration", label: "Estimated application time", type: "text", placeholder: "e.g. 4-5 Hours" },
        { id: "teamCount", label: "Artists assigned", type: "number", placeholder: "e.g. 2" },
        { id: "travelPolicy", label: "Additional / travel charges", type: "text", placeholder: "e.g. Included locally" },
      ],
      starterPackages: [
        {
          id: "starter-mehendi-1",
          name: "Royal Bridal Full-Coverage Package",
          price: "7500",
          description: "Intricate bridal full-elbow & feet henna with organic stain care.",
          inclusions: ["Organic Sojat Henna Cones", "Hidden Bride & Groom Initials", "Stain Care Kit"],
          isPopular: true,
          details: {
            packageScope: "Bridal Package",
            designCoverage: "Both hands up to elbows + mid-calf feet",
            duration: "4-5 Hours",
            teamCount: "2",
            travelPolicy: "Included within city",
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended: High-detail bridal henna stain photo (1920 x 600 px | Max 5 MB)",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
      videoLabel: "Mehendi Timelapse / Reel Link (Optional)",
      videoPlaceholder: "Paste YouTube or Vimeo link",
      photoCategories: [
        "Bridal Designs",
        "Arabic Designs",
        "Traditional Designs",
        "Minimal Designs",
        "Portrait Designs",
        "Feet Designs",
      ],
    },
  },

  /* =========================================================================
     8. JEWELLERY (Prompt Section 10)
     ========================================================================= */
  jewellery: {
    categoryKey: "jewellery",
    displayName: "Jewellery",
    businessDetails: {
      subtitle: "Configure your bridal jewellery brand, showroom presence, sales/rental options, and certification.",
      businessNameLabel: "Jewellery house / brand name",
      businessNamePlaceholder: "Malabar Royal Heritage Jewellers",
      leadPersonLabel: "Showroom name",
      leadPersonPlaceholder: "e.g. Malabar Flagship Showroom",
      profileTitleLabel: "Profile title",
      profileTitlePlaceholder: "Fine Bridal Gold, Temple Heritage & Kundan Jewellery",
      descriptionPlaceholder:
        "Share your heritage craftsmanship, hallmark purity assurance, bridal rental collections, and custom styling.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Jewellery specializations",
      specialtyOptions: [
        "Bridal Jewellery Sets",
        "Kerala Gold & Temple Jewellery",
        "Antique Heritage",
        "Kundan & Polki",
        "Diamond Jewellery",
        "Bridal Jewellery Rentals",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "jewellery-store-ops",
          title: "Showroom, Delivery & Certification Policies",
          fields: [
            {
              id: "storePresence",
              label: "Online store & physical showroom",
              type: "select",
              options: ["Online Store & Physical Showroom", "Physical Showroom Only", "Online Store Only"],
            },
            {
              id: "businessModel",
              label: "Sales & rental option",
              type: "select",
              options: ["Both Sales & Rental", "Sales Only", "Rental Only"],
            },
            {
              id: "deliveryOption",
              label: "Delivery availability",
              type: "select",
              options: ["Insured Delivery Available", "Showroom Pickup Only", "City Courier & Showroom Pickup"],
            },
            {
              id: "warrantyPolicy",
              label: "Warranty / certification standard",
              type: "text",
              placeholder: "e.g. BIS 916 Hallmark, IGI Certified Diamonds",
            },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "capabilities",
          title: "Business Options & Services",
          options: [
            "Sales",
            "Rental",
            "Both Sales and Rental",
            "Custom Jewellery",
            "Bridal Styling Services",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Select the jewellery categories you offer and add individual product/set listings.",
      pricingMode: "starting_price_and_packages",
      servicesLabel: "Product Categories Offered",
      serviceOptions: [
        { label: "Bridal Jewellery Sets", icon: "sparkles" },
        { label: "Necklaces", icon: "sparkles" },
        { label: "Chokers", icon: "sparkles" },
        { label: "Long Necklaces", icon: "sparkles" },
        { label: "Temple Jewellery", icon: "sparkles" },
        { label: "Gold Jewellery", icon: "check" },
        { label: "Diamond Jewellery", icon: "sparkles" },
        { label: "Antique Jewellery", icon: "sparkles" },
        { label: "Kundan", icon: "sparkles" },
        { label: "Polki", icon: "sparkles" },
        { label: "Earrings", icon: "check" },
        { label: "Jhumkas", icon: "check" },
        { label: "Bangles", icon: "check" },
        { label: "Bracelets", icon: "check" },
        { label: "Maang Tikka", icon: "sparkles" },
        { label: "Waist Belts", icon: "check" },
        { label: "Nose Rings", icon: "check" },
        { label: "Anklets", icon: "check" },
        { label: "Groom Accessories", icon: "users" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Starting Set / Rental Price (from)",
      startingPricePlaceholder: "12000",
      pricingNotesLabel: "Deposit, Hallmark Making Charges & Rental Notes",
      pricingNotesPlaceholder: "e.g. Gold prices linked to live market rate; rental deposit refunded immediately upon return",
      packagesEnabled: true,
      isProductCatalog: true,
      packagesLabel: "Jewellery Product & Set Listings",
      packageEntitySingular: "Jewellery Piece / Set",
      packagesHelpText: "Add key bridal sets or signature jewellery pieces with material, purity, sale & rental rates.",
      packagePriceLabel: "Sale / Primary Price (₹)",
      inclusionsLabel: "Included Accessories / Details",
      inclusionPlaceholder: "e.g. Velvet Storage Box, BIS Certificate Card",
      startingPriceRequired: false,
      packageFields: [
        {
          id: "productCategory",
          label: "Product category",
          type: "select",
          options: [
            "Bridal Jewellery Set",
            "Necklace / Choker",
            "Temple Jewellery",
            "Kundan / Polki Set",
            "Diamond Piece",
            "Earrings / Jhumkas",
            "Bangles / Waist Belt",
            "Groom Accessories",
          ],
        },
        { id: "material", label: "Material", type: "text", placeholder: "e.g. 22K Gold / 92.5 Silver Gold-Plated" },
        { id: "purity", label: "Purity (where applicable)", type: "text", placeholder: "e.g. 916 Hallmark" },
        { id: "weight", label: "Approximate weight", type: "text", placeholder: "e.g. 120g Set" },
        { id: "gemstoneDetails", label: "Gemstone details", type: "text", placeholder: "e.g. Kemp Rubies, Uncut Polki, Pearls" },
        { id: "certification", label: "Certification", type: "text", placeholder: "e.g. BIS Hallmark / IGI Certified" },
        { id: "rentalPrice", label: "Rental price (₹ if rented)", type: "number", placeholder: "e.g. 12000" },
        { id: "duration", label: "Rental duration", type: "text", placeholder: "e.g. 4 Days" },
        { id: "securityDeposit", label: "Security deposit (₹)", type: "number", placeholder: "e.g. 15000" },
        { id: "setContents", label: "Set contents", type: "text", placeholder: "e.g. Choker + Haram + Jhumkas + Maang Tikka" },
        {
          id: "availability",
          label: "Availability",
          type: "select",
          options: ["Sale Only", "Rental Only", "Sale & Rental", "Custom Order"],
        },
        { id: "warranty", label: "Warranty / Buyback (optional)", type: "text", placeholder: "e.g. 100% Gold Exchange Guarantee" },
      ],
      starterPackages: [
        {
          id: "starter-jewellery-1",
          name: "Palakka & Kasu Mala Bridal Set",
          price: "25000",
          description: "Complete traditional Kerala bridal necklace & earring ensemble.",
          inclusions: ["Authentic Kemp Stones", "Protective Jewellery Case"],
          isPopular: true,
          details: {
            productCategory: "Temple Jewellery",
            material: "22K Gold / Gold-Plated Silver",
            purity: "916 / Hallmark Verified",
            setContents: "Choker, Long Haram, Jhumkas, Maang Tikka",
            availability: "Sale & Rental",
            rentalPrice: "15000",
            duration: "4 Days",
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended: Close-up bridal jewellery flatlay or editorial portrait (1920 x 600 px)",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
      videoLabel: "Jewellery Collection Showcase Video (Optional)",
      videoPlaceholder: "Paste YouTube or Vimeo showcase link",
      photoCategories: [
        "Bridal Jewellery",
        "Necklace Collections",
        "Earrings",
        "Traditional Jewellery",
        "Modern Jewellery",
        "Complete Sets",
      ],
    },
  },

  /* =========================================================================
     9. INVITATION (Prompt Section 11)
     ========================================================================= */
  invitation: {
    categoryKey: "invitation",
    displayName: "Invitation",
    businessDetails: {
      subtitle: "Highlight your stationery & digital invite craft, printing techniques, customisation, and shipping.",
      businessNameLabel: "Business / studio name",
      businessNamePlaceholder: "Atelier Paper & Gold Invitations",
      leadPersonLabel: "Designer / printer name",
      leadPersonPlaceholder: "e.g. Devika Varma",
      profileTitleLabel: "Profile title",
      profileTitlePlaceholder: "Luxury Boxed Wedding Cards, Foil Printing & Digital E-Invites",
      descriptionPlaceholder:
        "Share your paper craft, typography, custom illustration approach, digital animation work, and shipping support.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Design & production styles",
      specialtyOptions: [
        "Traditional",
        "Modern",
        "Minimal",
        "Luxury",
        "Foil Printing",
        "Embossing",
        "Laser-Cut",
        "Acrylic",
        "Handmade",
        "Photo Invitations",
        "Animated Invitations",
        "Multilingual Invitations",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "invite-ops",
          title: "Showroom, Samples & Delivery",
          fields: [
            {
              id: "storePresence",
              label: "Online services & showroom",
              type: "select",
              options: ["Online Orders & Physical Showroom", "Online Only (Digital + Courier)", "Physical Print Showroom Only"],
            },
            {
              id: "deliveryOption",
              label: "Delivery & shipping reach",
              type: "select",
              options: ["Worldwide Courier", "Pan-India Courier", "Local & Kerala Shipping"],
            },
            {
              id: "sampleAvailability",
              label: "Sample availability",
              type: "select",
              options: ["Physical Sample Kit & Digital Proofs", "Digital Proofs Only", "In-Showroom Samples Only"],
            },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "capabilities",
          title: "Customisation Elements Supported",
          options: [
            "Names & Monograms",
            "Wedding Date",
            "Venue & Map Details",
            "Multiple Languages",
            "Custom Colours",
            "Custom Fonts & Calligraphy",
            "Couple Photographs",
            "Custom Messages & Verses",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Select the invitation formats you create and list printed or digital card designs with MOQ & pricing.",
      pricingMode: "starting_price_and_packages",
      servicesLabel: "Invitation Types Offered",
      serviceOptions: [
        { label: "Wedding Invitations", icon: "sparkles" },
        { label: "Engagement Invitations", icon: "check" },
        { label: "Reception Invitations", icon: "check" },
        { label: "Nikah Invitations", icon: "sparkles" },
        { label: "Traditional Invitations", icon: "sparkles" },
        { label: "Save-the-Date", icon: "film" },
        { label: "Digital Invitations", icon: "film" },
        { label: "Video Invitations", icon: "film" },
        { label: "E-Cards", icon: "film" },
        { label: "Invitation Boxes", icon: "sparkles" },
        { label: "Thank-You Cards", icon: "check" },
        { label: "Wedding Stationery", icon: "check" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Starting Price (per card or digital invite)",
      startingPricePlaceholder: "120",
      pricingNotesLabel: "Shipping, Plate Setup & Urgent Delivery Notes",
      pricingNotesPlaceholder: "e.g. Digital video invites ready in 48 hours; printed cards ship Pan-India",
      packagesEnabled: true,
      isProductCatalog: true,
      packagesLabel: "Invitation Designs & Pricing Suites",
      packageEntitySingular: "Invitation Design",
      packagesHelpText: "Add printed card designs, boxed suites, or animated video invitations with MOQ and turnaround.",
      packagePriceLabel: "Price Per Card / Suite (₹)",
      inclusionsLabel: "Suite Inclusions",
      inclusionPlaceholder: "e.g. Matching Envelope, Wax Seal, Digital PDF Copy",
      startingPriceRequired: false,
      packageFields: [
        {
          id: "productCategory",
          label: "Invitation type",
          type: "select",
          options: [
            "Printed Wedding Card",
            "Luxury Boxed Suite",
            "Laser-Cut / Acrylic Invite",
            "Animated Video Invite",
            "Digital Save-the-Date",
            "Wedding Stationery Set",
          ],
        },
        { id: "material", label: "Material / Format", type: "text", placeholder: "e.g. 400 GSM Textured Cotton Paper / 1080p MP4" },
        { id: "cardSize", label: "Card size", type: "text", placeholder: "e.g. 6 x 8 inches" },
        { id: "printingMethod", label: "Printing method", type: "text", placeholder: "e.g. Gold Foil + Letterpress" },
        { id: "minOrderQty", label: "Minimum order quantity", type: "number", placeholder: "e.g. 50" },
        { id: "duration", label: "Production time", type: "text", placeholder: "e.g. 10-14 Days" },
        { id: "revisionsIncluded", label: "Design approval & revisions", type: "text", placeholder: "e.g. Up to 3 free proof revisions" },
        { id: "travelPolicy", label: "Shipping charges", type: "text", placeholder: "e.g. Actual courier charges" },
        { id: "sampleAvailable", label: "Physical/Digital sample available", type: "boolean" },
      ],
      starterPackages: [
        {
          id: "starter-invite-1",
          name: "Royal Gold-Foil Floral Suite",
          price: "180",
          description: "Custom foil-stamped main card, insert, and textured envelope.",
          inclusions: ["Custom Couple Monogram", "Matching Sealed Envelope", "WhatsApp PDF Share Copy"],
          isPopular: true,
          details: {
            productCategory: "Printed Wedding Card",
            material: "350 GSM Textured Ivory Cardstock",
            cardSize: "6 x 8.5 inches",
            printingMethod: "Gold Foil Stamping & Offset",
            minOrderQty: "100",
            duration: "12 Days",
            revisionsIncluded: "Up to 3 rounds before print",
            sampleAvailable: true,
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended: Flatlay of your signature invitation suite (1920 x 600 px | Max 5 MB)",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
      videoLabel: "Animated / Video Invitation Sample Link (Optional)",
      videoPlaceholder: "Paste YouTube or Vimeo link of a sample video invitation",
      photoCategories: [
        "Traditional Invitations",
        "Luxury Invitations",
        "Minimal Invitations",
        "Digital Invitations",
        "Video Invitations",
        "Invitation Boxes",
        "Custom Designs",
      ],
    },
  },

  /* =========================================================================
     10. WEDDING PLANNER (Prompt Section 12)
     ========================================================================= */
  wedding_planner: {
    categoryKey: "wedding_planner",
    displayName: "Wedding Planner",
    businessDetails: {
      subtitle: "Present your planning company, founder/lead planner, team size, languages, and execution capabilities.",
      businessNameLabel: "Wedding planning company name",
      businessNamePlaceholder: "WedCraft Luxury Planners",
      leadPersonLabel: "Lead planner / founder name",
      leadPersonPlaceholder: "e.g. Nisha & Vikram",
      profileTitleLabel: "Profile title",
      profileTitlePlaceholder: "End-to-End Destination & Luxury Wedding Planners",
      descriptionPlaceholder:
        "Share your wedding orchestration philosophy, hospitality touchpoints, and signature celebrations.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Planning specializations",
      specialtyOptions: [
        "Full Wedding Planning",
        "Destination Weddings",
        "Luxury Weddings",
        "Traditional Weddings",
        "Intimate Weddings",
        "Budget Weddings",
        "Multi-day Celebrations",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "planner-team",
          title: "Coordination Team & Languages",
          fields: [
            { id: "teamSize", label: "Core planning & hospitality team size", type: "number", placeholder: "e.g. 10" },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "languagesSupported",
          title: "Languages Supported",
          options: LANGUAGE_OPTIONS,
          allowCustom: true,
        },
        {
          id: "capabilities",
          title: "Planning & Execution Capabilities",
          options: [
            "Venue Coordination",
            "Vendor Coordination",
            "Budget Management",
            "Guest Management",
            "Event Timeline Execution",
            "Decoration Coordination",
            "Catering Coordination",
            "Photography Coordination",
            "Transportation Logistics",
            "Accommodation Management",
            "Entertainment Curation",
            "Invitations Management",
            "Guest Hospitality",
            "On-site Coordination",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Select your planning scopes and define transparent fixed, per-event, or per-day packages.",
      pricingMode: "services_and_packages",
      servicesLabel: "Planning Services Offered",
      serviceOptions: [
        { label: "Full Wedding Planning", icon: "sparkles" },
        { label: "Partial Planning", icon: "users" },
        { label: "Day-of Coordination", icon: "check" },
        { label: "Destination Weddings", icon: "sparkles" },
        { label: "Luxury Weddings", icon: "sparkles" },
        { label: "Traditional Weddings", icon: "sparkles" },
        { label: "Intimate Weddings", icon: "users" },
        { label: "Budget Weddings", icon: "check" },
        { label: "Engagement", icon: "check" },
        { label: "Reception", icon: "check" },
        { label: "Multi-day Weddings", icon: "users" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Starting Planning Fee (from)",
      startingPricePlaceholder: "75000",
      pricingNotesLabel: "Fee Structure & Destination Travel Notes",
      pricingNotesPlaceholder: "e.g. Planning fees are exclusive of vendor/venue bookings; destination travel billed at actuals",
      packagesEnabled: true,
      packagesLabel: "Wedding Planning Packages",
      packageEntitySingular: "Planning Package",
      packagesHelpText: "Define fixed, per-event, or per-day planning packages with coordinators and event coverage.",
      packagePriceLabel: "Package Fee (₹)",
      inclusionsLabel: "Key Included Services",
      inclusionPlaceholder: "e.g. Vendor Negotiation, RSVP Desk, Check-in Hospitality",
      startingPriceRequired: false,
      packageFields: [
        {
          id: "planningType",
          label: "Planning type",
          type: "select",
          options: ["Full Wedding Planning", "Partial Planning", "Day-of Coordination", "Destination Execution"],
        },
        {
          id: "pricingBasis",
          label: "Fee structure",
          type: "select",
          options: ["Fixed Package Price", "Per-Event Fee", "Per-Day Fee"],
        },
        { id: "functionsCount", label: "Number of events", type: "number", placeholder: "e.g. 3" },
        { id: "guestCapacity", label: "Guest capacity managed", type: "text", placeholder: "e.g. Up to 400 Guests" },
        { id: "duration", label: "Planning duration", type: "text", placeholder: "e.g. 3-6 Months Lead Time" },
        { id: "teamCount", label: "Number of on-site coordinators", type: "number", placeholder: "e.g. 4" },
        { id: "travelPolicy", label: "Additional / travel charges", type: "text", placeholder: "e.g. Stay & travel extra for destination" },
      ],
      starterPackages: [
        {
          id: "starter-planner-1",
          name: "Full Wedding Execution & Hospitality",
          price: "150000",
          description: "End-to-end vendor curation, timeline run-sheets, guest hospitality, and multi-event coordination.",
          inclusions: ["Budget & Payment Tracker", "Vendor Management", "Guest Airport Transfers & Check-in Desk"],
          isPopular: true,
          details: {
            planningType: "Full Wedding Planning",
            pricingBasis: "Fixed Package Price",
            functionsCount: "3",
            guestCapacity: "300-500 Guests",
            duration: "3-6 Months",
            teamCount: "5",
            travelPolicy: "Actuals for destination",
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended: Celebratory wide shot of a planned wedding (1920 x 600 px | Max 5 MB)",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
      videoLabel: "Planned Event Highlight Video Link (Optional)",
      videoPlaceholder: "Paste YouTube or Vimeo link",
      photoCategories: [
        "Completed Weddings",
        "Destination Weddings",
        "Traditional Weddings",
        "Luxury Weddings",
        "Engagements",
        "Receptions",
      ],
    },
  },

  /* =========================================================================
     11. CATERER (Prompt Section 13)
     ========================================================================= */
  caterer: {
    categoryKey: "caterer",
    displayName: "Caterer",
    businessDetails: {
      subtitle: "Provide your culinary background, cuisine specialties, kitchen facilities, food safety credentials, and serving formats.",
      businessNameLabel: "Catering business name",
      businessNamePlaceholder: "Malabar Royal Feast Caterers",
      leadPersonLabel: "Executive chef / owner name",
      leadPersonPlaceholder: "e.g. Chef Ismail K.",
      profileTitleLabel: "Profile title",
      profileTitlePlaceholder: "Curated Kerala Sadya, Malabar Biryani & Multi-Cuisine Banquets",
      descriptionPlaceholder:
        "Describe your culinary heritage, hygiene practices, signature feasts, and live counter hospitality.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Cuisine types",
      specialtyOptions: [
        "Kerala",
        "Malabar",
        "South Indian",
        "North Indian",
        "Arabic",
        "Mughlai",
        "Continental",
        "Chinese",
        "Multi-cuisine",
      ],
      allowCustomSpecialties: true,
      detailSections: [
        {
          id: "caterer-kitchen-compliance",
          title: "Kitchen Facilities, Team Capacity & Food Licence",
          fields: [
            { id: "teamSize", label: "Culinary & service staff size", type: "number", placeholder: "e.g. 35" },
            { id: "dailyEventCapacity", label: "Daily guest / event capacity", type: "text", placeholder: "e.g. Up to 3,000 plates/day" },
            {
              id: "kitchenFacilities",
              label: "Kitchen facilities",
              type: "select",
              options: [
                "Central Hygienic Commercial Kitchen",
                "Commercial Kitchen + Live On-site Setup",
                "On-site Venue Cooking Team",
              ],
            },
            {
              id: "fssaiLicenseNumber",
              label: "Food licence / FSSAI registration (if applicable)",
              type: "text",
              placeholder: "e.g. FSSAI No. 1132xxxxxxxxxx",
            },
          ],
        },
      ],
      capabilityGroups: [
        {
          id: "capabilities",
          title: "Serving Options Supported",
          options: [
            "Banana Leaf (Sadhya)",
            "Buffet Service",
            "Table / Plated Service",
            "Live Cooking Counters",
            "Packed Meals",
            "Indoor Catering",
            "Outdoor Catering",
          ],
          allowCustom: true,
        },
      ],
    },
    servicesAndPricing: {
      subtitle: "Choose the food services you provide and configure transparent per-person menu packages.",
      pricingMode: "per_unit_or_custom",
      servicesLabel: "Food Services & Formats Offered",
      serviceOptions: [
        { label: "Vegetarian", icon: "check" },
        { label: "Non-Vegetarian", icon: "check" },
        { label: "Vegan", icon: "check" },
        { label: "Jain (where available)", icon: "check" },
        { label: "Sadya", icon: "sparkles" },
        { label: "Biryani", icon: "sparkles" },
        { label: "Buffet", icon: "users" },
        { label: "Plated Meals", icon: "users" },
        { label: "Snacks", icon: "check" },
        { label: "Desserts", icon: "sparkles" },
        { label: "Beverages", icon: "check" },
        { label: "Live Counters", icon: "sparkles" },
      ],
      allowCustomServices: true,
      startingPriceLabel: "Starting Per-Person Price (from)",
      startingPricePlaceholder: "550",
      pricingNotesLabel: "Transport, Chafing Dishes & Service Staff Notes",
      pricingNotesPlaceholder: "e.g. Price depends on guest count & live counters; complimentary menu tasting for 300+ guests",
      packagesEnabled: true,
      packagesLabel: "Catering & Menu Packages",
      packageEntitySingular: "Menu Package",
      packagesHelpText: "Add Veg Sadya, Malabar Biryani, or Multi-Cuisine Buffet menus with per-person price & guest counts.",
      packagePriceLabel: "Price Per Person (₹)",
      inclusionsLabel: "Menu Items Highlights",
      inclusionPlaceholder: "e.g. 24-Item Kerala Sadya + 2 Payasams",
      startingPriceRequired: false,
      packageFields: [
        { id: "cuisineType", label: "Cuisine", type: "text", placeholder: "e.g. Traditional Kerala / Multi-cuisine" },
        { id: "minGuests", label: "Minimum guest count", type: "number", placeholder: "e.g. 100" },
        { id: "maxGuests", label: "Maximum guest count", type: "number", placeholder: "e.g. 2000" },
        { id: "travelPolicy", label: "Transportation & additional charges", type: "text", placeholder: "e.g. Transport extra beyond 25 km" },
        { id: "staffIncluded", label: "Serving staff included", type: "boolean" },
        { id: "equipmentIncluded", label: "Serving equipment included", type: "boolean" },
        { id: "liveCountersIncluded", label: "Live counters included", type: "boolean" },
        { id: "customMenuOption", label: "Custom menu adjustments allowed", type: "boolean" },
      ],
      starterPackages: [
        {
          id: "starter-cater-sadya",
          name: "Grand Wedding Kerala Sadya",
          price: "480",
          description: "Authentic 26-item leaf feast prepared by heritage Sadya chefs.",
          inclusions: ["Fresh Banana Leaves", "3 Varieties of Payasam", "Welcome Drink"],
          isPopular: true,
          details: {
            cuisineType: "Kerala Traditional Vegetarian",
            minGuests: "150",
            maxGuests: "2500",
            staffIncluded: true,
            equipmentIncluded: true,
            liveCountersIncluded: false,
            customMenuOption: true,
            travelPolicy: "Included within city",
          },
        },
        {
          id: "starter-cater-buffet",
          name: "Royal Non-Veg & Live Counter Feast",
          price: "780",
          description: "Malabar Dum Biryani, starters, multi-cuisine mains, desserts & live stations.",
          inclusions: ["2 Welcome Mocktails", "Live Appam & Grill Counter", "2 Desserts"],
          isPopular: false,
          details: {
            cuisineType: "Malabar & North Indian",
            minGuests: "150",
            maxGuests: "2000",
            staffIncluded: true,
            equipmentIncluded: true,
            liveCountersIncluded: true,
            customMenuOption: true,
            travelPolicy: "Transport actuals outside city",
          },
        },
      ],
    },
    portfolio: {
      coverRecommendation: "Recommended: High-res feast, Sadya, or luxury buffet spread (1920 x 600 px | Max 5 MB)",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
      videoLabel: "Catering Setup & Live Counter Video (Optional)",
      videoPlaceholder: "Paste YouTube or Vimeo link",
      photoCategories: [
        "Food Photographs",
        "Sadya",
        "Biryani",
        "Buffet Arrangements",
        "Desserts",
        "Live Counters",
        "Event Catering",
      ],
    },
    verification: {
      businessProofHint: "Upload GST certificate, trade license, or FSSAI Food Safety Registration (PDF, JPG, JPEG, or PNG).",
    },
  },
};
