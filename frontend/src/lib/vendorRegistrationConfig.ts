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
  | "bridal_studio"
  | "groom_studio"
  | "wedding_studio"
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
    | "bridal_studio"
    | "groom_studio"
    | "wedding_studio"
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
    configuredFull: true,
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
    key: "bridal_studio",
    label: "Bridal Studio",
    canonicalSlug: "bridal-studio",
    dbCategoryId: "2c7e34e1-5945-473b-95ea-a1db34c6c01b",
    iconKey: "bridal_studio",
    configuredFull: true,
  },
  {
    key: "groom_studio",
    label: "Groom Studio",
    canonicalSlug: "groom-studio",
    dbCategoryId: "83d80c46-baae-464a-865e-5a5601890401",
    iconKey: "groom_studio",
    configuredFull: true,
  },
  {
    key: "wedding_studio",
    label: "Wedding Studio",
    canonicalSlug: "wedding-studio",
    dbCategoryId: "3c71464e-89cd-4ffe-aaeb-ae6e95bcacff",
    iconKey: "wedding_studio",
    configuredFull: true,
  },
  {
    key: "decorator",
    label: "Decorator",
    canonicalSlug: "decor-planning",
    dbCategoryId: "697350dd-7410-461f-a8de-d0c44c315411",
    iconKey: "decorator",
    configuredFull: true,
  },
  {
    key: "makeup",
    label: "Makeup Artist",
    canonicalSlug: "makeup",
    dbCategoryId: "06260436-4efe-488f-afe2-4f41e3d9d0f1",
    iconKey: "makeup",
    configuredFull: true,
  },
  {
    key: "mehendi",
    label: "Mehendi Artist",
    canonicalSlug: "mehendi",
    dbCategoryId: "554d5532-9201-4af5-be43-41e9c1775b0f",
    iconKey: "mehendi",
    configuredFull: true,
  },
  {
    key: "jewellery",
    label: "Jewellery",
    canonicalSlug: "jewellery",
    dbCategoryId: "5466a413-0225-4622-833f-ef71edc2331a",
    iconKey: "jewellery",
    configuredFull: true,
  },
  {
    key: "invitation",
    label: "Invitation",
    canonicalSlug: "invitation-designers",
    dbCategoryId: "f00cf9ac-0f5b-4703-8806-4d25103ecf9b",
    iconKey: "invitation",
    configuredFull: true,
  },
  {
    key: "wedding_planner",
    label: "Wedding Planner",
    canonicalSlug: "wedding-planners",
    dbCategoryId: "0a02500f-575a-4730-8f04-826048891db6",
    iconKey: "planner",
    configuredFull: true,
  },
  {
    key: "caterer",
    label: "Caterer",
    canonicalSlug: "caterers",
    dbCategoryId: "a4332a96-8f1f-4a64-bf96-2a9ad53d40b7",
    iconKey: "caterer",
    configuredFull: true,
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
  details?: Record<string, string | boolean>;
}

export interface UploadedMediaItem {
  id: string;
  url: string;
  path?: string;
  name?: string;
  categoryTag?: string;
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

export {
  CATEGORY_REGISTRATION_CONFIGS,
  EXPERIENCE_OPTIONS,
  type CategoryFieldDef,
  type CategoryFieldSectionDef,
  type CategoryMultiSelectGroupDef,
  type CategoryServiceOption,
  type PackageFieldDef,
  type PricingStructureMode,
  type VendorCategoryRegistrationConfig,
} from "./vendorCategoryFields";
import { CATEGORY_REGISTRATION_CONFIGS, type VendorCategoryRegistrationConfig } from "./vendorCategoryFields";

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

export const VENDOR_REGISTRATION_CONFIGS: Record<
  Step1CategoryKey,
  VendorCategoryRegistrationConfig
> = CATEGORY_REGISTRATION_CONFIGS;

export function getCategoryCardByKey(key: string | null | undefined): CategoryCardDef | null {
  if (!key) return null;
  const clean = key.trim().toLowerCase();
  return (
    STEP1_CATEGORIES.find(
      (c) => c.key === clean || c.canonicalSlug === clean || c.label.toLowerCase() === clean || c.dbCategoryId === key
    ) || null
  );
}

export function resolveStep1CategoryKey(
  rawSlug?: string | null,
  rawName?: string | null
): Step1CategoryKey {
  const candidates = [rawSlug, rawName]
    .map((v) => String(v || "").trim().toLowerCase())
    .filter(Boolean);

  for (const val of candidates) {
    const direct = getCategoryCardByKey(val);
    if (direct) return direct.key;

    if (val === "bridal_groom_studio" || val === "wedding-studio" || val === "wedding_studio" || val.includes("wedding-studio") || val.includes("wedding studio") || val.includes("wedding-story")) {
      return "wedding_studio";
    }
    if (val === "groom_studio" || val === "groom-studio" || val.includes("groom") || val.includes("sherwani")) {
      return "groom_studio";
    }
    if (val === "bridal_studio" || val === "bridal-studio" || val.includes("bridal") || val.includes("bride") || val.includes("boutique") || val.includes("lehenga")) {
      return "bridal_studio";
    }
    if (val.includes("venue") || val.includes("banquet") || val.includes("resort")) return "venue";
    if (val.includes("photo") || val.includes("video") || val.includes("cinema") || val.includes("film")) {
      return "photographer";
    }
    if (val.includes("planner") || val.includes("planning")) return "wedding_planner";
    if (val.includes("decor") || val.includes("flower") || val.includes("florist")) return "decorator";
    if (val.includes("makeup") || val.includes("mua")) return "makeup";
    if (val.includes("mehendi") || val.includes("mehndi") || val.includes("henna")) return "mehendi";
    if (val.includes("jewel")) return "jewellery";
    if (val.includes("invit") || val.includes("card") || val.includes("stationery")) return "invitation";
    if (val.includes("cater") || val.includes("food") || val.includes("culinary")) return "caterer";
  }

  return "photographer";
}

export function getRegistrationConfigForCategory(
  categoryKey: Step1CategoryKey | ""
): VendorCategoryRegistrationConfig {
  if (categoryKey && CATEGORY_REGISTRATION_CONFIGS[categoryKey]) {
    return CATEGORY_REGISTRATION_CONFIGS[categoryKey];
  }
  const cat = getCategoryCardByKey(categoryKey) || STEP1_CATEGORIES[1];
  return CATEGORY_REGISTRATION_CONFIGS[cat.key];
}

export function formatPackageDetailSummary(
  pkg: VendorPackageItem,
  categoryKey: Step1CategoryKey | ""
): string[] {
  const cfg = getRegistrationConfigForCategory(categoryKey);
  const details = pkg.details || {};
  const lines: string[] = [];
  for (const field of cfg.servicesAndPricing.packageFields) {
    const val = details[field.id];
    if (field.type === "boolean") {
      if (val === true) lines.push(field.label);
    } else if (typeof val === "string" && val.trim()) {
      lines.push(`${field.label}: ${val.trim()}`);
    }
  }
  return lines;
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
