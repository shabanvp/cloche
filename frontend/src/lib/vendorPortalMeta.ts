import { normalizeCategory } from "@/lib/categories";
import { STEP1_CATEGORIES } from "@/lib/vendorRegistrationConfig";

export interface VendorPortalCategoryMeta {
  categorySlug: string;
  categoryLabel: string;
  headerBadge: string;
  portalSubtitle: string;
  businessNoun: string;
  defaultOwnerTitle: string;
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
    | "caterer"
    | "generic";
  isPhotographyCategory: boolean;
  servicePresets: Array<{
    key: string;
    name: string;
    description: string;
    priceUnit: string;
  }>;
}

const PORTAL_OVERRIDES: Record<
  string,
  {
    headerBadge: string;
    portalSubtitle: string;
    businessNoun: string;
    defaultOwnerTitle: string;
    iconKey: VendorPortalCategoryMeta["iconKey"];
  }
> = {
  photographers: {
    headerBadge: "CLOCHE · PHOTOGRAPHER STUDIO",
    portalSubtitle: "Photographer Portal",
    businessNoun: "photography",
    defaultOwnerTitle: "Photographer",
    iconKey: "photographer",
  },
  venues: {
    headerBadge: "CLOCHE · WEDDING VENUE",
    portalSubtitle: "Wedding Venue Portal",
    businessNoun: "wedding venue",
    defaultOwnerTitle: "Venue Partner",
    iconKey: "venue",
  },
  videographers: {
    headerBadge: "CLOCHE · VIDEOGRAPHER STUDIO",
    portalSubtitle: "Videographer Portal",
    businessNoun: "videography",
    defaultOwnerTitle: "Videographer",
    iconKey: "videographer",
  },
  "bridal-studio": {
    headerBadge: "CLOCHE · BRIDAL STUDIO",
    portalSubtitle: "Bridal Studio Portal",
    businessNoun: "bridal couture",
    defaultOwnerTitle: "Designer",
    iconKey: "studio",
  },
  "groom-studio": {
    headerBadge: "CLOCHE · GROOM STUDIO",
    portalSubtitle: "Groom Studio Portal",
    businessNoun: "groom couture",
    defaultOwnerTitle: "Designer",
    iconKey: "studio",
  },
  "wedding-studio": {
    headerBadge: "CLOCHE · BRIDAL & GROOM STUDIO",
    portalSubtitle: "Bridal & Groom Studio Portal",
    businessNoun: "bridal & groom couture",
    defaultOwnerTitle: "Studio Partner",
    iconKey: "studio",
  },
  "decor-planning": {
    headerBadge: "CLOCHE · DECORATOR STUDIO",
    portalSubtitle: "Decorator Portal",
    businessNoun: "wedding decor",
    defaultOwnerTitle: "Decorator",
    iconKey: "decorator",
  },
  makeup: {
    headerBadge: "CLOCHE · MAKEUP ARTIST",
    portalSubtitle: "Makeup Artist Portal",
    businessNoun: "makeup artistry",
    defaultOwnerTitle: "Makeup Artist",
    iconKey: "makeup",
  },
  mehendi: {
    headerBadge: "CLOCHE · MEHENDI ARTIST",
    portalSubtitle: "Mehendi Artist Portal",
    businessNoun: "mehendi artistry",
    defaultOwnerTitle: "Mehendi Artist",
    iconKey: "mehendi",
  },
  jewellery: {
    headerBadge: "CLOCHE · JEWELLERY HOUSE",
    portalSubtitle: "Jewellery Portal",
    businessNoun: "bridal jewellery",
    defaultOwnerTitle: "Jeweller",
    iconKey: "jewellery",
  },
  "invitation-designers": {
    headerBadge: "CLOCHE · INVITATION STUDIO",
    portalSubtitle: "Invitation Designer Portal",
    businessNoun: "wedding invitations",
    defaultOwnerTitle: "Designer",
    iconKey: "invitation",
  },
  "wedding-planners": {
    headerBadge: "CLOCHE · WEDDING PLANNER",
    portalSubtitle: "Wedding Planner Portal",
    businessNoun: "wedding planning",
    defaultOwnerTitle: "Wedding Planner",
    iconKey: "planner",
  },
  caterers: {
    headerBadge: "CLOCHE · CATERING SERVICES",
    portalSubtitle: "Caterer Portal",
    businessNoun: "wedding catering",
    defaultOwnerTitle: "Caterer",
    iconKey: "caterer",
  },
};

export function getVendorPortalCategoryMeta(
  rawCategory?: string | null,
  rawName?: string | null
): VendorPortalCategoryMeta {
  const norm = normalizeCategory(rawCategory) || normalizeCategory(rawName);
  const slug = norm?.slug || String(rawCategory || "vendors").toLowerCase().trim() || "vendors";
  const label = norm?.title || String(rawName || rawCategory || "Vendor Partner").trim();
  const ov = PORTAL_OVERRIDES[slug];

  const iconKey: VendorPortalCategoryMeta["iconKey"] =
    ov?.iconKey ||
    (slug.includes("venue")
      ? "venue"
      : slug.includes("photo")
        ? "photographer"
        : slug.includes("video")
          ? "videographer"
          : slug.includes("makeup")
            ? "makeup"
            : slug.includes("mehendi")
              ? "mehendi"
              : slug.includes("decor")
                ? "decorator"
                : slug.includes("cater")
                  ? "caterer"
                  : slug.includes("jewel")
                    ? "jewellery"
                    : slug.includes("invit")
                      ? "invitation"
                      : slug.includes("planner")
                        ? "planner"
                        : slug.includes("studio") || slug.includes("bridal") || slug.includes("groom")
                          ? "studio"
                          : "generic");

  const upperLabel = label.toUpperCase();
  const isPhotographyCategory = slug === "photographers" || slug === "videographers";

  // Pull sensible starter presets from canonical chips if not photographer
  const chips = norm?.chips || [];
  const step1Match = STEP1_CATEGORIES.find((c) => c.canonicalSlug === slug);
  const servicePresets = chips.map((chip, idx) => ({
    key: `${slug}_${idx}`,
    name: chip,
    description: `${chip} offered by your ${label.toLowerCase()} business.`,
    priceUnit: slug === "caterers" ? "per plate" : "per event",
  }));

  return {
    categorySlug: slug,
    categoryLabel: step1Match?.label || label,
    headerBadge: ov?.headerBadge || `CLOCHE · ${upperLabel}`,
    portalSubtitle: ov?.portalSubtitle || `${step1Match?.label || label} Portal`,
    businessNoun: ov?.businessNoun || label.toLowerCase(),
    defaultOwnerTitle: ov?.defaultOwnerTitle || "Partner",
    iconKey,
    isPhotographyCategory,
    servicePresets,
  };
}

export function getVendorStorefrontPreviewHref(
  categorySlug?: string | null,
  slugOrId?: string | null
): string {
  const id = encodeURIComponent(String(slugOrId || "").trim());
  if (!id) return "";
  const norm = normalizeCategory(categorySlug);
  const slug = norm?.slug || String(categorySlug || "").toLowerCase().trim();

  if (slug === "photographers") return `/photographers/${id}?preview=1`;
  if (slug === "venues") return `/venues/${id}?preview=1`;
  if (slug === "makeup") return `/makeup/${id}?preview=1`;
  if (slug === "mehendi") return `/mehendi-artists/${id}?preview=1`;
  if (slug === "caterers") return `/catering/${id}?preview=1`;
  if (slug === "decor-planning") return `/decor-planning/${id}?preview=1`;
  if (slug === "invitation-designers") return `/invitations/${id}?preview=1`;
  if (slug === "jewellery") return `/jewellery/${id}?preview=1`;
  if (slug === "bridal-studio") return `/categories/bridal-studio/${id}?preview=1`;
  if (slug === "groom-studio") return `/categories/groom-studio/${id}?preview=1`;
  if (slug === "wedding-studio") return `/wedding-story/${id}?preview=1`;
  if (slug) return `/vendors/${encodeURIComponent(slug)}/${id}?preview=1`;
  return `/boutiques/${id}?preview=1`;
}

export function getPublicationStatusMeta(rawStatus?: string | null): {
  label: string;
  pillLabel: string;
  tone: "published" | "pending" | "changes" | "draft";
  description: string;
} {
  const clean = String(rawStatus || "draft").toLowerCase().trim();
  if (clean === "published") {
    return {
      label: "Published",
      pillLabel: "Published",
      tone: "published",
      description: "Your storefront is live and visible to couples.",
    };
  }
  if (clean === "under_review" || clean === "pending" || clean === "pending_approval") {
    return {
      label: "Pending Approval",
      pillLabel: "Pending Approval",
      tone: "pending",
      description: "Your application is under review by the Cloche team.",
    };
  }
  if (clean === "changes_requested") {
    return {
      label: "Changes Requested",
      pillLabel: "Changes Requested",
      tone: "changes",
      description: "Please review requested updates to publish your storefront.",
    };
  }
  return {
    label: "Draft Mode",
    pillLabel: "Draft",
    tone: "draft",
    description: "Currently in Draft mode — hidden from public search until published.",
  };
}
