import type { CategorySlug } from "./categories";

export type RegistrationStepNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface RegistrationStepDef {
  number: RegistrationStepNumber;
  key: string;
  label: string;
  sidebarLabel: string;
  mobileLabel: string;
}

/**
 * Fixed 7-step registration sequence. Never remove, skip, rearrange, or renumber.
 */
export const REGISTRATION_STEPS: RegistrationStepDef[] = [
  {
    number: 1,
    key: "category",
    label: "Business Category",
    sidebarLabel: "Business Category",
    mobileLabel: "Category",
  },
  {
    number: 2,
    key: "business-details",
    label: "Business Details",
    sidebarLabel: "Business Details",
    mobileLabel: "Business Details",
  },
  {
    number: 3,
    key: "services-pricing",
    label: "Services & Pricing",
    sidebarLabel: "Services & Pricing",
    mobileLabel: "Services & Pricing",
  },
  {
    number: 4,
    key: "upload-portfolio",
    label: "Upload Portfolio",
    sidebarLabel: "Upload Portfolio",
    mobileLabel: "Upload Portfolio",
  },
  {
    number: 5,
    key: "identity-verification",
    label: "Identity Verification",
    sidebarLabel: "Identity Verification",
    mobileLabel: "Verification",
  },
  {
    number: 6,
    key: "profile-preview",
    label: "Profile Preview",
    sidebarLabel: "Profile Preview",
    mobileLabel: "Review",
  },
  {
    number: 7,
    key: "submit-approval",
    label: "Submit for Approval",
    sidebarLabel: "Submit for Approval",
    mobileLabel: "Submit",
  },
];

export type Step1CategoryKey =
  | "venue"
  | "photographer"
  | "videographer"
  | "bridal_groom_studio"
  | "decorator"
  | "makeup"
  | "mehendi"
  | "jewellery"
  | "invitation"
  | "wedding_planner"
  | "caterer";

export interface CategoryCardDef {
  key: Step1CategoryKey;
  label: string;
  canonicalSlug: CategorySlug;
  dbCategoryId: string;
  iconKey:
    | "venue"
    | "photographer"
    | "videographer"
    | "studio"
    | "decorator"
    | "makeup"
    | "mehendi"
    | "jewellery"
    | "invitation"
    | "planner"
    | "caterer";
  configuredFull: boolean;
}

export const STEP1_CATEGORIES: CategoryCardDef[] = [
  {
    key: "venue",
    label: "Wedding Venue",
    canonicalSlug: "venues",
    dbCategoryId: "c48253f9-f7e8-4cea-b296-22a4cf8890dc",
    iconKey: "venue",
    configuredFull: false,
  },
  {
    key: "photographer",
    label: "Photographer",
    canonicalSlug: "photographers",
    dbCategoryId: "5ea30983-409d-4263-b059-0061c3e583d3",
    iconKey: "photographer",
    configuredFull: true,
  },
  {
    key: "videographer",
    label: "Videographer",
    canonicalSlug: "videographers",
    dbCategoryId: "04b8ec8d-547b-4496-8f19-29e5a1266cc3",
    iconKey: "videographer",
    configuredFull: false,
  },
  {
    key: "bridal_groom_studio",
    label: "Bridal & Groom Studio",
    canonicalSlug: "wedding-studio",
    dbCategoryId: "3c71464e-89cd-4ffe-aaeb-ae6e95bcacff",
    iconKey: "studio",
    configuredFull: false,
  },
  {
    key: "decorator",
    label: "Decorator",
    canonicalSlug: "decor-planning",
    dbCategoryId: "697350dd-7410-461f-a8de-d0c44c315411",
    iconKey: "decorator",
    configuredFull: false,
  },
  {
    key: "makeup",
    label: "Makeup Artist",
    canonicalSlug: "makeup",
    dbCategoryId: "06260436-4efe-488f-afe2-4f41e3d9d0f1",
    iconKey: "makeup",
    configuredFull: false,
  },
  {
    key: "mehendi",
    label: "Mehendi Artist",
    canonicalSlug: "mehendi",
    dbCategoryId: "554d5532-9201-4af5-be43-41e9c1775b0f",
    iconKey: "mehendi",
    configuredFull: false,
  },
  {
    key: "jewellery",
    label: "Jewellery",
    canonicalSlug: "jewellery",
    dbCategoryId: "5466a413-0225-4622-833f-ef71edc2331a",
    iconKey: "jewellery",
    configuredFull: false,
  },
  {
    key: "invitation",
    label: "Invitation",
    canonicalSlug: "invitation-designers",
    dbCategoryId: "f00cf9ac-0f5b-4703-8806-4d25103ecf9b",
    iconKey: "invitation",
    configuredFull: false,
  },
  {
    key: "wedding_planner",
    label: "Wedding Planner",
    canonicalSlug: "wedding-planners",
    dbCategoryId: "0a02500f-575a-4730-8f04-826048891db6",
    iconKey: "planner",
    configuredFull: false,
  },
  {
    key: "caterer",
    label: "Caterer",
    canonicalSlug: "caterers",
    dbCategoryId: "a4332a96-8f1f-4a64-bf96-2a9ad53d40b7",
    iconKey: "caterer",
    configuredFull: false,
  },
];

export interface VendorPackageItem {
  id: string;
  name: string;
  price: string;
  description: string;
  inclusions: string[];
  isPopular?: boolean;
  previewImage?: string;
}

export interface UploadedMediaItem {
  id: string;
  url: string;
  path?: string;
  name?: string;
}

export interface VerificationDocItem {
  name: string;
  url: string;
  path?: string;
  mimeType?: string;
  sizeBytes?: number;
}

export interface VendorRegistrationDraft {
  vendorId?: string | null;
  categoryKey: Step1CategoryKey | "";
  businessName: string;
  profileTitle: string;
  businessDescription: string;
  location: string;
  serviceArea: string;
  yearsExperience: string;
  specialties: string[];
  customAttributes: Record<string, string | string[] | boolean>;
  servicesOffered: string[];
  startingPrice: string;
  pricingNotes: string;
  packages: VendorPackageItem[];
  coverPhoto: UploadedMediaItem | null;
  galleryPhotos: UploadedMediaItem[];
  videoLink: string;
  businessProof: VerificationDocItem | null;
  ownerIdProof: VerificationDocItem | null;
  acceptedTerms: boolean;
  currentStep: RegistrationStepNumber;
  applicationStatus: "draft" | "pending_approval" | "published";
}

export interface CategoryExtraField {
  id: string;
  label: string;
  type: "text" | "number" | "select";
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

export interface CategoryServiceOption {
  label: string;
  icon: "camera" | "film" | "album" | "users" | "sparkles" | "check";
}

export type PricingStructureMode =
  | "services_and_packages"
  | "starting_price_and_packages"
  | "per_unit_or_custom";

export interface VendorCategoryRegistrationConfig {
  categoryKey: Step1CategoryKey;
  displayName: string;
  businessDetails: {
    subtitle: string;
    businessNamePlaceholder: string;
    profileTitleLabel: string;
    profileTitlePlaceholder: string;
    descriptionPlaceholder: string;
    experienceOptions: string[];
    specialtiesLabel: string;
    specialtyOptions: string[];
    allowCustomSpecialties: boolean;
    extraFields?: CategoryExtraField[];
  };
  servicesAndPricing: {
    subtitle: string;
    pricingMode: PricingStructureMode;
    servicesLabel: string;
    serviceOptions: CategoryServiceOption[];
    allowCustomServices: boolean;
    packagesEnabled: boolean;
    packagesLabel: string;
    startingPriceRequired: boolean;
    starterPackages: VendorPackageItem[];
  };
  portfolio: {
    coverRecommendation: string;
    maxGalleryPhotos: number;
    supportsVideoLink: boolean;
  };
}

export const COMMON_LOCATIONS: string[] = [
  "Kochi, Kerala",
  "Thiruvananthapuram, Kerala",
  "Kozhikode, Kerala",
  "Thrissur, Kerala",
  "Kottayam, Kerala",
  "Alappuzha, Kerala",
  "Kannur, Kerala",
  "Malappuram, Kerala",
  "Palakkad, Kerala",
  "Kollam, Kerala",
  "Wayanad, Kerala",
  "Idukki, Kerala",
  "Pathanamthitta, Kerala",
  "Kasaragod, Kerala",
  "Bengaluru, Karnataka",
  "Chennai, Tamil Nadu",
  "Mumbai, Maharashtra",
  "Hyderabad, Telangana",
];

export const COMMON_SERVICE_AREAS: string[] = [
  "Kochi - Ernakulam, Thrissur",
  "All Kerala",
  "Central Kerala (Kochi, Thrissur, Kottayam, Alappuzha)",
  "South Kerala (Thiruvananthapuram, Kollam, Pathanamthitta)",
  "North Kerala (Kozhikode, Kannur, Malappuram, Wayanad)",
  "South India (Kerala, Karnataka, Tamil Nadu)",
  "Pan India & Destination Weddings",
];

export const EXPERIENCE_OPTIONS: string[] = [
  "Less than 1 year",
  "1–3 years",
  "3–5 years",
  "5–8 years",
  "8+ years",
  "10+ years",
];

export const PHOTOGRAPHER_CONFIG: VendorCategoryRegistrationConfig = {
  categoryKey: "photographer",
  displayName: "Photographer",
  businessDetails: {
    subtitle: "Tell couples about your business.",
    businessNamePlaceholder: "Studio Royale",
    profileTitleLabel: "Profile title",
    profileTitlePlaceholder: "Wedding Photography Experts",
    descriptionPlaceholder:
      "Capturing your most meaningful moments with artistry, warmth and timeless storytelling.",
    experienceOptions: EXPERIENCE_OPTIONS,
    specialtiesLabel: "Specialties",
    specialtyOptions: [
      "Candid",
      "Traditional",
      "Pre-wedding",
      "Cinematic",
      "Documentary",
      "Destination Weddings",
      "Editorial",
    ],
    allowCustomSpecialties: true,
  },
  servicesAndPricing: {
    subtitle: "Select the services you provide and create packages for your clients.",
    pricingMode: "services_and_packages",
    servicesLabel: "Services Offered",
    serviceOptions: [
      { label: "Wedding Photography", icon: "camera" },
      { label: "Pre-wedding Shoot", icon: "camera" },
      { label: "Album Design", icon: "album" },
      { label: "Candid Photography", icon: "users" },
      { label: "Traditional Photography", icon: "camera" },
      { label: "Cinematic Photography", icon: "film" },
    ],
    allowCustomServices: true,
    packagesEnabled: true,
    packagesLabel: "Packages",
    startingPriceRequired: false,
    starterPackages: [
      {
        id: "starter-silver",
        name: "Silver Package",
        price: "45000",
        description: "Ideal for intimate ceremonies and single-day celebrations.",
        inclusions: ["1 Photographer", "300 Photos", "3 Weeks Delivery"],
        isPopular: true,
        previewImage: "/images/photographers-cover-new.jpg",
      },
      {
        id: "starter-gold",
        name: "Gold Package",
        price: "85000",
        description: "Comprehensive wedding storytelling with full-team coverage.",
        inclusions: ["2 Photographers", "600 Photos", "4 Weeks Delivery"],
        isPopular: false,
        previewImage: "/images/photographers-cover.png",
      },
    ],
  },
  portfolio: {
    coverRecommendation: "Recommended size: 1920 x 600 px | Max size: 5 MB",
    maxGalleryPhotos: 20,
    supportsVideoLink: true,
  },
};

const FALLBACK_CATEGORY_DETAILS: Record<
  Step1CategoryKey,
  {
    titlePlaceholder: string;
    specialties: string[];
    services: CategoryServiceOption[];
    pricingMode: PricingStructureMode;
    packagesEnabled: boolean;
  }
> = {
  photographer: {
    titlePlaceholder: "Wedding Photography Experts",
    specialties: PHOTOGRAPHER_CONFIG.businessDetails.specialtyOptions,
    services: PHOTOGRAPHER_CONFIG.servicesAndPricing.serviceOptions,
    pricingMode: "services_and_packages",
    packagesEnabled: true,
  },
  venue: {
    titlePlaceholder: "Luxury Heritage Wedding Venue",
    specialties: ["Banquet Hall", "Outdoor Lawn", "Heritage Courtyard", "Beachfront", "Destination Resort"],
    services: [
      { label: "Indoor Banquet", icon: "sparkles" },
      { label: "Outdoor Lawn", icon: "sparkles" },
      { label: "Guest Accommodation", icon: "users" },
      { label: "In-house Catering", icon: "check" },
    ],
    pricingMode: "starting_price_and_packages",
    packagesEnabled: true,
  },
  videographer: {
    titlePlaceholder: "Cinematic Wedding Filmmakers",
    specialties: ["Cinematic Film", "Teaser Reel", "Drone Coverage", "Traditional Video", "Same-Day Edit"],
    services: [
      { label: "Wedding Film", icon: "film" },
      { label: "Highlight Teaser", icon: "film" },
      { label: "Drone Cinematography", icon: "camera" },
      { label: "Pre-wedding Film", icon: "film" },
    ],
    pricingMode: "services_and_packages",
    packagesEnabled: true,
  },
  bridal_groom_studio: {
    titlePlaceholder: "Couture Bridal & Groom Atelier",
    specialties: ["Bridal Lehengas", "Kanchipuram Sarees", "Bespoke Sherwanis", "Groom Tuxedos", "Custom Stitching"],
    services: [
      { label: "Bridal Couture", icon: "sparkles" },
      { label: "Groom Bespoke Wear", icon: "sparkles" },
      { label: "Custom Tailoring", icon: "check" },
      { label: "Couture Rentals", icon: "check" },
    ],
    pricingMode: "starting_price_and_packages",
    packagesEnabled: false,
  },
  decorator: {
    titlePlaceholder: "Bespoke Floral & Mandap Designers",
    specialties: ["Floral Mandap", "Minimalist Ivory", "Royal Heritage", "Sangeet Lighting", "Reception Stage"],
    services: [
      { label: "Stage & Mandap Decor", icon: "sparkles" },
      { label: "Floral Styling", icon: "sparkles" },
      { label: "Lighting & Ambience", icon: "check" },
      { label: "Entrance & Table Scapes", icon: "check" },
    ],
    pricingMode: "services_and_packages",
    packagesEnabled: true,
  },
  makeup: {
    titlePlaceholder: "Luxury Bridal Makeup Studio",
    specialties: ["HD Bridal Makeup", "Airbrush", "South Indian Bridal", "Hair Styling", "Saree Draping"],
    services: [
      { label: "Bridal Makeup", icon: "sparkles" },
      { label: "Reception & Engagement Look", icon: "sparkles" },
      { label: "Party / Family Makeup", icon: "users" },
      { label: "Hair & Draping", icon: "check" },
    ],
    pricingMode: "services_and_packages",
    packagesEnabled: true,
  },
  mehendi: {
    titlePlaceholder: "Intricate Bridal Henna Artists",
    specialties: ["Bridal Mehendi", "Kerala Traditional", "Arabic", "Portrait Henna", "Guest Mehendi"],
    services: [
      { label: "Full Bridal Mehendi", icon: "sparkles" },
      { label: "Engagement Mehendi", icon: "sparkles" },
      { label: "Family & Guest Artists", icon: "users" },
    ],
    pricingMode: "services_and_packages",
    packagesEnabled: true,
  },
  jewellery: {
    titlePlaceholder: "Fine Bridal Gold & Temple Jewellery",
    specialties: ["Traditional Gold", "Temple Jewellery", "Polki & Kundan", "Diamond", "Bridal Rentals"],
    services: [
      { label: "Bridal Gold Sets", icon: "sparkles" },
      { label: "Temple & Heritage Pieces", icon: "sparkles" },
      { label: "Jewellery Rental", icon: "check" },
    ],
    pricingMode: "starting_price_and_packages",
    packagesEnabled: false,
  },
  invitation: {
    titlePlaceholder: "Bespoke Wedding Stationery & E-Invites",
    specialties: ["Boxed Invites", "Letterpress", "Digital Video Invites", "Save-the-Date", "Luxury Hampers"],
    services: [
      { label: "Printed Invitation Suites", icon: "check" },
      { label: "Digital & Motion E-Invites", icon: "film" },
      { label: "Luxury Gift Boxes", icon: "sparkles" },
    ],
    pricingMode: "starting_price_and_packages",
    packagesEnabled: true,
  },
  wedding_planner: {
    titlePlaceholder: "Full-Service Luxury Wedding Planners",
    specialties: ["Full Wedding Planning", "Destination Weddings", "Guest Hospitality", "Vendor Curation"],
    services: [
      { label: "Full-Service Planning", icon: "sparkles" },
      { label: "Partial Planning & Coordination", icon: "users" },
      { label: "Destination Logistics", icon: "check" },
    ],
    pricingMode: "services_and_packages",
    packagesEnabled: true,
  },
  caterer: {
    titlePlaceholder: "Curated Kerala Sadya & Royal Catering",
    specialties: ["Kerala Sadya", "North Indian", "Seafood Specialties", "Live Counters", "Artisan Desserts"],
    services: [
      { label: "Wedding Sadya & Feast", icon: "sparkles" },
      { label: "Reception Multi-Cuisine", icon: "sparkles" },
      { label: "Live Food Counters", icon: "users" },
    ],
    pricingMode: "per_unit_or_custom",
    packagesEnabled: true,
  },
};

export const VENDOR_REGISTRATION_CONFIGS: Partial<
  Record<Step1CategoryKey, VendorCategoryRegistrationConfig>
> = {
  photographer: PHOTOGRAPHER_CONFIG,
};

export function getCategoryCardByKey(key: string | null | undefined): CategoryCardDef | null {
  if (!key) return null;
  const clean = key.trim().toLowerCase();
  return (
    STEP1_CATEGORIES.find(
      (c) => c.key === clean || c.canonicalSlug === clean || c.label.toLowerCase() === clean || c.dbCategoryId === key
    ) || null
  );
}

export function getRegistrationConfigForCategory(
  categoryKey: Step1CategoryKey | ""
): VendorCategoryRegistrationConfig {
  if (categoryKey && VENDOR_REGISTRATION_CONFIGS[categoryKey]) {
    return VENDOR_REGISTRATION_CONFIGS[categoryKey]!;
  }
  const cat = getCategoryCardByKey(categoryKey) || STEP1_CATEGORIES[1]; // Default template shape from Photographer
  const meta = FALLBACK_CATEGORY_DETAILS[cat.key] || FALLBACK_CATEGORY_DETAILS.photographer;

  return {
    categoryKey: cat.key,
    displayName: cat.label,
    businessDetails: {
      subtitle: `Tell couples about your ${cat.label.toLowerCase()} business.`,
      businessNamePlaceholder: `Royal ${cat.label}`,
      profileTitleLabel: "Profile title",
      profileTitlePlaceholder: meta.titlePlaceholder,
      descriptionPlaceholder:
        "Share your craft, experience, and what makes celebrations with your team unforgettable.",
      experienceOptions: EXPERIENCE_OPTIONS,
      specialtiesLabel: "Specialties",
      specialtyOptions: meta.specialties,
      allowCustomSpecialties: true,
    },
    servicesAndPricing: {
      subtitle: "Select the services you provide and configure pricing for your clients.",
      pricingMode: meta.pricingMode,
      servicesLabel: "Services Offered",
      serviceOptions: meta.services,
      allowCustomServices: true,
      packagesEnabled: meta.packagesEnabled,
      packagesLabel: "Packages",
      startingPriceRequired: !meta.packagesEnabled,
      starterPackages: meta.packagesEnabled
        ? [
            {
              id: `starter-${cat.key}-1`,
              name: "Signature Package",
              price: "45000",
              description: `Curated ${cat.label.toLowerCase()} experience for weddings.`,
              inclusions: ["Dedicated Team", "Custom Consultation"],
              isPopular: true,
            },
          ]
        : [],
    },
    portfolio: {
      coverRecommendation: "Recommended size: 1920 x 600 px | Max size: 5 MB",
      maxGalleryPhotos: 20,
      supportsVideoLink: true,
    },
  };
}

export function createEmptyDraft(
  categoryKey: Step1CategoryKey | "" = ""
): VendorRegistrationDraft {
  return {
    vendorId: null,
    categoryKey,
    businessName: "",
    profileTitle: "",
    businessDescription: "",
    location: "",
    serviceArea: "",
    yearsExperience: "",
    specialties: [],
    customAttributes: {},
    servicesOffered: [],
    startingPrice: "",
    pricingNotes: "",
    packages: [],
    coverPhoto: null,
    galleryPhotos: [],
    videoLink: "",
    businessProof: null,
    ownerIdProof: null,
    acceptedTerms: false,
    currentStep: 1,
    applicationStatus: "draft",
  };
}
