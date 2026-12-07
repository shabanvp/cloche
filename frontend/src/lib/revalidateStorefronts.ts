import { revalidatePath } from "next/cache";

const PUBLIC_STOREFRONT_PATHS = [
  "/venues",
  "/photographers",
  "/videographers",
  "/bridal-wear",
  "/groom-wear",
  "/wedding-story",
  "/brides-story",
  "/grooms-story",
  "/boutiques",
  "/decor-planning",
  "/makeup",
  "/mehendi-artists",
  "/jewellery",
  "/invitations",
  "/catering",
  "/vendors",
  "/categories/bridal-studio",
  "/categories/groom-studio",
  "/categories/decor-planning",
  "/categories/mehendi",
  "/categories/jewellery",
  "/categories/invitations",
  "/categories/catering",
  "/categories/photographer",
  "/categories/venues",
  "/categories/makeup",
];

/**
 * Revalidates public marketplace listing & profile pages across all canonical category routes
 * after a vendor edits their business profile, services, packages, portfolio, or FAQs.
 */
export function revalidateAllVendorStorefronts(
  slug?: string | null,
  vendorId?: string | null
) {
  const identifiers = Array.from(
    new Set([slug, vendorId].map((x) => String(x || "").trim()).filter(Boolean))
  );
  try {
    for (const base of PUBLIC_STOREFRONT_PATHS) {
      revalidatePath(base);
      for (const id of identifiers) {
        revalidatePath(`${base}/${id}`);
        revalidatePath(`${base}/${id}/gallery`);
      }
    }
    for (const id of identifiers) {
      revalidatePath(`/v/${id}`);
    }
  } catch {
    // non-fatal outside request context
  }
}
