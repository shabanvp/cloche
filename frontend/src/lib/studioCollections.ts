import { normalizeCategory } from "@/lib/categories";

export type StudioCollectionType =
  | "wedding-studio"
  | "bridal-studio"
  | "groom-studio"
  | "jewellery";
export type OutfitCollectionCategory = string;

export interface StudioCollectionConfig {
  eligible: boolean;
  studioType: StudioCollectionType | null;
  allowedCategories: OutfitCollectionCategory[];
  defaultCategory: OutfitCollectionCategory;
  allowBoth: boolean;
  sectionTitle: string;
  sectionSubtitle: string;
}

export function getStudioCollectionConfig(
  categorySlug?: string | null,
  categoryName?: string | null
): StudioCollectionConfig {
  const canonical = normalizeCategory(categorySlug) || normalizeCategory(categoryName);
  const resolvedSlug = canonical?.slug || String(categorySlug || "").toLowerCase().trim();
  const rawName = String(categoryName || "").toLowerCase().trim();

  if (resolvedSlug === "wedding-studio" || rawName === "wedding studio") {
    return {
      eligible: true,
      studioType: "wedding-studio",
      allowedCategories: ["Bridal", "Groom"],
      defaultCategory: "Bridal",
      allowBoth: true,
      sectionTitle: "Bridal & Groom Collections",
      sectionSubtitle: "Manage both bridal and groom rental outfits shown on your Cloche storefront.",
    };
  }

  if (resolvedSlug === "bridal-studio" || rawName === "bridal studio") {
    return {
      eligible: true,
      studioType: "bridal-studio",
      allowedCategories: ["Bridal"],
      defaultCategory: "Bridal",
      allowBoth: false,
      sectionTitle: "Bridal Collections",
      sectionSubtitle: "Manage your bridal rental outfits, photographs, pricing, and availability.",
    };
  }

  if (resolvedSlug === "groom-studio" || rawName === "groom studio") {
    return {
      eligible: true,
      studioType: "groom-studio",
      allowedCategories: ["Groom"],
      defaultCategory: "Groom",
      allowBoth: false,
      sectionTitle: "Groom Collections",
      sectionSubtitle: "Manage your groom rental outfits, photographs, pricing, and availability.",
    };
  }

  if (
    resolvedSlug === "jewellery" ||
    resolvedSlug === "jewelry" ||
    resolvedSlug === "jewellery-store" ||
    rawName === "jewellery" ||
    rawName === "jewelry" ||
    rawName.includes("jewel")
  ) {
    return {
      eligible: true,
      studioType: "jewellery",
      allowedCategories: [
        "Bridal Jewellery",
        "Temple Jewellery",
        "Kundan & Polki",
        "Diamond & Uncut",
        "Antique Gold",
      ],
      defaultCategory: "Bridal Jewellery",
      allowBoth: false,
      sectionTitle: "Jewellery Collections",
      sectionSubtitle: "Manage your bridal jewellery collections, photographs, rental pricing, and availability.",
    };
  }

  return {
    eligible: false,
    studioType: null,
    allowedCategories: [],
    defaultCategory: "Bridal",
    allowBoth: false,
    sectionTitle: "",
    sectionSubtitle: "",
  };
}

export function resolveOutfitCategoryForStudio(
  rawCategory: string | null | undefined,
  config: StudioCollectionConfig
): OutfitCollectionCategory {
  if (!config.eligible) return "Bridal";
  if (config.studioType === "bridal-studio") return "Bridal";
  if (config.studioType === "groom-studio") return "Groom";
  if (config.studioType === "jewellery") {
    const raw = String(rawCategory || "").trim();
    if (!raw || raw.toLowerCase() === "bridal" || raw.toLowerCase() === "groom") {
      return config.defaultCategory;
    }
    return raw;
  }

  const norm = String(rawCategory || "").toLowerCase();
  if (
    norm.includes("groom") ||
    norm.includes("sherwani") ||
    norm.includes("tuxedo") ||
    norm.includes("bandhgala") ||
    norm.includes("kurta") ||
    norm.includes("suit") ||
    norm.includes("men")
  ) {
    return "Groom";
  }
  return "Bridal";
}
