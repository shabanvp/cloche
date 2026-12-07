import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { getSupabaseConfig, supabaseFetch } from "@/lib/supabase";
import { resolveVendorCategoryAndDashboard } from "@/lib/vendorAuth";
import {
  CATEGORY_REGISTRATION_CONFIGS,
  type VendorCategoryRegistrationConfig,
} from "@/lib/vendorCategoryFields";
import {
  getCategoryCardByKey,
  STEP1_CATEGORIES,
  type Step1CategoryKey,
} from "@/lib/vendorRegistrationConfig";

interface ResolvedDocumentItem {
  id: string;
  documentType: string;
  label: string;
  status: string;
  name: string;
  mimeType: string;
  fileKind: "image" | "pdf" | "file";
  sizeBytes: number | null;
  url: string;
  signedUrl: string | null;
  bucketName: string | null;
  filePath: string | null;
  uploadedAt: string | null;
}

interface FormattedAttributeField {
  key: string;
  label: string;
  value: string;
}

interface FormattedAttributeSection {
  title: string;
  fields: FormattedAttributeField[];
}

function humanizeKey(key: string): string {
  return String(key || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatAttributeValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (Array.isArray(val)) {
    return val.map((v) => String(v ?? "").trim()).filter(Boolean).join(", ");
  }
  if (typeof val === "object") {
    return Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => `${humanizeKey(k)}: ${formatAttributeValue(v)}`)
      .filter((s) => !s.endsWith(": "))
      .join(" | ");
  }
  return String(val).trim();
}

function inferFileKind(mimeType?: string | null, nameOrUrl?: string | null): "image" | "pdf" | "file" {
  const mime = String(mimeType || "").toLowerCase();
  const target = String(nameOrUrl || "").toLowerCase().split("?")[0];
  if (mime.startsWith("image/") || /\.(jpg|jpeg|png|webp|gif|bmp|avif|svg)$/.test(target)) {
    return "image";
  }
  if (mime.includes("pdf") || target.endsWith(".pdf")) {
    return "pdf";
  }
  return "file";
}

async function signStorageObjectUrl(bucketName?: string | null, filePath?: string | null): Promise<string | null> {
  if (!bucketName || !filePath || bucketName === "cloudinary") return null;
  const { url, serviceKey } = getSupabaseConfig();
  if (!url || !serviceKey) return null;

  try {
    const cleanPath = String(filePath).replace(/^\/+/, "");
    const encodedPath = cleanPath
      .split("/")
      .map((part) => encodeURIComponent(part))
      .join("/");
    const signRes = await fetch(
      `${url}/storage/v1/object/sign/${encodeURIComponent(bucketName)}/${encodedPath}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        body: JSON.stringify({ expiresIn: 3600 }),
        cache: "no-store",
      }
    );
    if (!signRes.ok) return null;
    const signJson = await signRes.json().catch(() => null);
    const signedPath = signJson?.signedURL || signJson?.signedUrl;
    if (!signedPath) return null;
    return String(signedPath).startsWith("http")
      ? String(signedPath)
      : `${url}/storage/v1${String(signedPath).startsWith("/") ? signedPath : `/${signedPath}`}`;
  } catch {
    return null;
  }
}

function resolveRegistrationConfig(
  categoryKey?: string | null,
  categorySlug?: string | null,
  categoryId?: string | null
): VendorCategoryRegistrationConfig | null {
  const directCard =
    (categoryKey ? getCategoryCardByKey(categoryKey) : undefined) ||
    (categoryId ? STEP1_CATEGORIES.find((c) => c.dbCategoryId === categoryId) : undefined) ||
    (categorySlug ? STEP1_CATEGORIES.find((c) => c.canonicalSlug === categorySlug) : undefined);

  if (directCard && CATEGORY_REGISTRATION_CONFIGS[directCard.key as Step1CategoryKey]) {
    return CATEGORY_REGISTRATION_CONFIGS[directCard.key as Step1CategoryKey];
  }
  return null;
}

function formatCategoryDetails(
  config: VendorCategoryRegistrationConfig | null,
  customAttributes: Record<string, any>
): FormattedAttributeSection[] {
  if (!customAttributes || typeof customAttributes !== "object") return [];

  const consumedKeys = new Set<string>();
  const sections: FormattedAttributeSection[] = [];

  if (config) {
    for (const sec of config.businessDetails.detailSections || []) {
      const fields: FormattedAttributeField[] = [];
      for (const f of sec.fields || []) {
        consumedKeys.add(f.id);
        const formatted = formatAttributeValue(customAttributes[f.id]);
        if (formatted) {
          fields.push({ key: f.id, label: f.label, value: formatted });
        }
      }
      if (fields.length > 0) {
        sections.push({ title: sec.title, fields });
      }
    }

    const capFields: FormattedAttributeField[] = [];
    for (const grp of config.businessDetails.capabilityGroups || []) {
      consumedKeys.add(grp.id);
      const formatted = formatAttributeValue(customAttributes[grp.id]);
      if (formatted) {
        capFields.push({ key: grp.id, label: grp.title, value: formatted });
      }
    }
    if (capFields.length > 0) {
      sections.push({ title: "Capabilities & Options", fields: capFields });
    }

    const rateFields: FormattedAttributeField[] = [];
    for (const rf of config.servicesAndPricing.rateGuideFields || []) {
      consumedKeys.add(rf.id);
      const formatted = formatAttributeValue(customAttributes[rf.id]);
      if (formatted) {
        rateFields.push({ key: rf.id, label: rf.label, value: formatted });
      }
    }
    if (rateFields.length > 0) {
      sections.push({ title: "Pricing & Booking Specifications", fields: rateFields });
    }
  }

  const remainingFields: FormattedAttributeField[] = [];
  for (const [key, val] of Object.entries(customAttributes)) {
    if (consumedKeys.has(key)) continue;
    if (key === "registrationDraft" || key === "officialNotifications") continue;
    const formatted = formatAttributeValue(val);
    if (formatted) {
      remainingFields.push({
        key,
        label: humanizeKey(key),
        value: formatted,
      });
    }
  }
  if (remainingFields.length > 0) {
    sections.push({
      title: sections.length > 0 ? "Additional Registration Fields" : "Category Registration Details",
      fields: remainingFields,
    });
  }

  return sections;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ vendorId: string }> }
) {
  const { response: authResponse } = requireAuth(request, ["admin", "super_admin"]);
  if (authResponse) return authResponse;

  const { vendorId } = await context.params;
  if (!vendorId) {
    return NextResponse.json(
      { success: false, statusCode: 400, error: { message: "vendorId is required" } },
      { status: 400 }
    );
  }

  const { url } = getSupabaseConfig();
  if (!url) {
    return NextResponse.json(
      { success: false, statusCode: 503, error: { message: "Database connection unavailable" } },
      { status: 503 }
    );
  }

  try {
    const vendorRes = await supabaseFetch<any[]>(
      `vendors?id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&select=*,vendor_categories(id,name,slug)&limit=1`
    );
    const vendor = Array.isArray(vendorRes.data) && vendorRes.data[0] ? vendorRes.data[0] : null;

    if (!vendor) {
      return NextResponse.json(
        { success: false, statusCode: 404, error: { message: "Vendor registration not found" } },
        { status: 404 }
      );
    }

    const userId = vendor.user_id ? String(vendor.user_id) : "";
    const resolvedCat = resolveVendorCategoryAndDashboard(vendor);

    const [
      userRes,
      profileRes,
      extRes,
      servicesRes,
      packagesRes,
      catalogRes,
      galleryRes,
      videosRes,
      docsRes,
      versionRes,
    ] = await Promise.all([
      userId
        ? supabaseFetch<any[]>(`users?id=eq.${encodeURIComponent(userId)}&select=id,full_name,name,email,phone,role,created_at&limit=1`).catch(() => ({ data: [] }))
        : Promise.resolve({ data: [] as any[] }),
      supabaseFetch<any[]>(`vendor_profiles?vendor_id=eq.${encodeURIComponent(vendorId)}&select=*&limit=1`).catch(() => ({ data: [] })),
      supabaseFetch<any[]>(`category_extension_template?vendor_id=eq.${encodeURIComponent(vendorId)}&select=custom_attributes&limit=1`).catch(() => ({ data: [] })),
      supabaseFetch<any[]>(`vendor_services?vendor_id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&order=sort_order.asc&select=*`).catch(() => ({ data: [] })),
      supabaseFetch<any[]>(`vendor_service_packages?vendor_id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&order=sort_order.asc&select=*`).catch(() => ({ data: [] })),
      supabaseFetch<any[]>(`vendor_catalog_items?vendor_id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&order=sort_order.asc&select=*`).catch(() => ({ data: [] })),
      supabaseFetch<any[]>(`vendor_gallery?vendor_id=eq.${encodeURIComponent(vendorId)}&order=sort_order.asc&select=*,media(id,cdn_url,file_path,bucket_name,original_name,mime_type,file_size_bytes)`).catch(() => ({ data: [] })),
      supabaseFetch<any[]>(`vendor_videos?vendor_id=eq.${encodeURIComponent(vendorId)}&order=sort_order.asc&select=*`).catch(() => ({ data: [] })),
      supabaseFetch<any[]>(`vendor_documents?vendor_id=eq.${encodeURIComponent(vendorId)}&select=*,media(id,cdn_url,file_path,bucket_name,original_name,mime_type,file_size_bytes,metadata)`).catch(() => ({ data: [] })),
      supabaseFetch<any[]>(`vendor_profile_versions?vendor_id=eq.${encodeURIComponent(vendorId)}&order=version_number.desc&limit=1&select=id,version_number,vendor_profile_version_sections(section_name,section_payload)`).catch(() => ({ data: [] })),
    ]);

    const userRow = Array.isArray(userRes.data) ? userRes.data[0] : null;
    const profileRow = Array.isArray(profileRes.data) ? profileRes.data[0] : null;
    const extAttrs =
      Array.isArray(extRes.data) && extRes.data[0]?.custom_attributes && typeof extRes.data[0].custom_attributes === "object"
        ? extRes.data[0].custom_attributes
        : {};
    const draft = extAttrs?.registrationDraft && typeof extAttrs.registrationDraft === "object"
      ? extAttrs.registrationDraft
      : {};

    const latestVersion = Array.isArray(versionRes.data) ? versionRes.data[0] : null;
    const versionSections = Array.isArray(latestVersion?.vendor_profile_version_sections)
      ? latestVersion.vendor_profile_version_sections
      : [];
    const categoryDetailsSection =
      versionSections.find((s: any) => s.section_name === "category_details")?.section_payload || {};

    let coverUrl = String(draft?.coverPhoto?.url || "");
    if (!coverUrl && profileRow?.cover_media_id) {
      const covRes = await supabaseFetch<any[]>(
        `media?id=eq.${encodeURIComponent(String(profileRow.cover_media_id))}&select=id,cdn_url,file_path,bucket_name,original_name&limit=1`
      ).catch(() => ({ data: [] as any[] }));
      const covMedia = Array.isArray(covRes.data) ? covRes.data[0] : null;
      if (covMedia) {
        const signedCover = await signStorageObjectUrl(covMedia.bucket_name, covMedia.file_path);
        coverUrl = signedCover || String(covMedia.cdn_url || "");
      }
    }

    let logoUrl = String(draft?.logoPhoto?.url || "");
    if (!logoUrl && profileRow?.logo_media_id) {
      const logoRes = await supabaseFetch<any[]>(
        `media?id=eq.${encodeURIComponent(String(profileRow.logo_media_id))}&select=id,cdn_url,file_path,bucket_name,original_name&limit=1`
      ).catch(() => ({ data: [] as any[] }));
      const logoMedia = Array.isArray(logoRes.data) ? logoRes.data[0] : null;
      if (logoMedia) {
        const signedLogo = await signStorageObjectUrl(logoMedia.bucket_name, logoMedia.file_path);
        logoUrl = signedLogo || String(logoMedia.cdn_url || "");
      }
    }

    const rawGallery = Array.isArray(galleryRes.data) ? galleryRes.data : [];
    const draftGalleryMap = new Map<string, any>(
      (Array.isArray(draft?.galleryPhotos) ? draft.galleryPhotos : [])
        .filter((p: any) => p?.url)
        .map((p: any) => [String(p.url), p])
    );

    const galleryPhotos = rawGallery.length > 0
      ? await Promise.all(
          rawGallery
            .filter((g: any) => !g.is_cover && (g.media?.cdn_url || g.media?.file_path))
            .map(async (g: any) => {
              const rawUrl = String(g.media?.cdn_url || "");
              const signed = await signStorageObjectUrl(g.media?.bucket_name, g.media?.file_path);
              const draftMatch = draftGalleryMap.get(rawUrl);
              return {
                id: String(g.media_id || g.id),
                url: signed || rawUrl,
                name: String(g.media?.original_name || g.caption || "Portfolio Photo"),
                categoryTag: draftMatch?.categoryTag || g.caption || undefined,
              };
            })
        )
      : (Array.isArray(draft?.galleryPhotos) ? draft.galleryPhotos : []);

    // Resolve uploaded documents (ID Proof + Business Proof + any additional docs)
    const docRows = Array.isArray(docsRes.data) ? docsRes.data : [];
    const resolvedDocs: ResolvedDocumentItem[] = await Promise.all(
      docRows.map(async (row: any) => {
        const media = row.media || {};
        const docType = String(row.document_type || "document");
        const fallbackDraftDoc =
          docType === "kyc"
            ? draft?.ownerIdProof
            : docType === "business_license" || docType === "gst_certificate"
              ? draft?.businessProof
              : null;

        const bucketName = media.bucket_name ? String(media.bucket_name) : null;
        const filePath = media.file_path ? String(media.file_path) : fallbackDraftDoc?.path ? String(fallbackDraftDoc.path) : null;
        const signedUrl = await signStorageObjectUrl(bucketName, filePath);
        const directUrl = String(media.cdn_url || fallbackDraftDoc?.url || "");
        const finalUrl = signedUrl || directUrl;
        const docName = String(
          media.original_name ||
            fallbackDraftDoc?.name ||
            (docType === "kyc" ? "Owner ID Proof" : docType === "business_license" ? "Business Verification Proof" : "Document")
        );
        const mimeType = String(media.mime_type || fallbackDraftDoc?.mimeType || "");

        return {
          id: String(row.id),
          documentType: docType,
          label:
            docType === "kyc"
              ? "Vendor / Owner ID Proof"
              : docType === "business_license" || docType === "gst_certificate"
                ? "Business Registration / License Proof"
                : humanizeKey(docType),
          status: String(row.status || "pending"),
          name: docName,
          mimeType,
          fileKind: inferFileKind(mimeType, `${docName} ${finalUrl}`),
          sizeBytes: media.file_size_bytes ? Number(media.file_size_bytes) : fallbackDraftDoc?.sizeBytes ? Number(fallbackDraftDoc.sizeBytes) : null,
          url: finalUrl,
          signedUrl,
          bucketName,
          filePath,
          uploadedAt: row.created_at ? String(row.created_at) : null,
        };
      })
    );

    // Ensure draft-only KYC / Business proofs also appear if vendor_documents row is absent
    const hasKycDoc = resolvedDocs.some((d) => d.documentType === "kyc");
    if (!hasKycDoc && draft?.ownerIdProof?.url) {
      const draftDoc = draft.ownerIdProof;
      resolvedDocs.push({
        id: "draft-owner-id-proof",
        documentType: "kyc",
        label: "Vendor / Owner ID Proof",
        status: "pending",
        name: String(draftDoc.name || "Owner ID Proof"),
        mimeType: String(draftDoc.mimeType || ""),
        fileKind: inferFileKind(draftDoc.mimeType, `${draftDoc.name || ""} ${draftDoc.url}`),
        sizeBytes: draftDoc.sizeBytes ? Number(draftDoc.sizeBytes) : null,
        url: String(draftDoc.url),
        signedUrl: null,
        bucketName: null,
        filePath: draftDoc.path ? String(draftDoc.path) : null,
        uploadedAt: null,
      });
    }

    const hasBusinessDoc = resolvedDocs.some(
      (d) => d.documentType === "business_license" || d.documentType === "gst_certificate"
    );
    if (!hasBusinessDoc && draft?.businessProof?.url) {
      const draftDoc = draft.businessProof;
      resolvedDocs.push({
        id: "draft-business-proof",
        documentType: "business_license",
        label: "Business Registration / License Proof",
        status: "pending",
        name: String(draftDoc.name || "Business Proof"),
        mimeType: String(draftDoc.mimeType || ""),
        fileKind: inferFileKind(draftDoc.mimeType, `${draftDoc.name || ""} ${draftDoc.url}`),
        sizeBytes: draftDoc.sizeBytes ? Number(draftDoc.sizeBytes) : null,
        url: String(draftDoc.url),
        signedUrl: null,
        bucketName: null,
        filePath: draftDoc.path ? String(draftDoc.path) : null,
        uploadedAt: null,
      });
    }

    const ownerIdProof = resolvedDocs.find((d) => d.documentType === "kyc") || null;
    const businessProof =
      resolvedDocs.find(
        (d) => d.documentType === "business_license" || d.documentType === "gst_certificate"
      ) || null;

    const regConfig = resolveRegistrationConfig(
      draft?.categoryKey,
      resolvedCat.categorySlug,
      vendor.category_id ? String(vendor.category_id) : null
    );

    const mergedCustomAttrs: Record<string, any> = {
      ...(categoryDetailsSection && typeof categoryDetailsSection === "object" ? categoryDetailsSection : {}),
      ...(draft?.customAttributes && typeof draft.customAttributes === "object" ? draft.customAttributes : {}),
    };
    const formattedCategorySections = formatCategoryDetails(regConfig, mergedCustomAttrs);

    const dbServices = Array.isArray(servicesRes.data) ? servicesRes.data : [];
    const services = dbServices.length > 0
      ? dbServices.map((s: any) => ({
          id: String(s.id),
          name: String(s.name || ""),
          description: s.description ? String(s.description) : "",
          price: s.base_price !== null && s.base_price !== undefined ? Number(s.base_price) : null,
          pricingUnit: s.pricing_unit ? String(s.pricing_unit) : null,
        }))
      : (Array.isArray(draft?.servicesOffered) ? draft.servicesOffered : []).map((name: any, idx: number) => ({
          id: `draft-svc-${idx}`,
          name: String(name),
          description: "",
          price: null,
          pricingUnit: null,
        }));

    const dbPackages = Array.isArray(packagesRes.data) ? packagesRes.data : [];
    const packages = dbPackages.length > 0
      ? dbPackages.map((p: any) => ({
          id: String(p.id),
          name: String(p.name || ""),
          price: p.price !== null && p.price !== undefined ? Number(p.price) : null,
          description: p.description ? String(p.description) : "",
          features: Array.isArray(p.features) ? p.features.map(String) : [],
          isPopular: Boolean(p.is_popular),
        }))
      : (Array.isArray(draft?.packages) ? draft.packages : []).map((p: any, idx: number) => ({
          id: String(p.id || `draft-pkg-${idx}`),
          name: String(p.name || ""),
          price: p.price ? Number(p.price) : null,
          description: String(p.description || ""),
          features: Array.isArray(p.inclusions) ? p.inclusions.map(String) : [],
          isPopular: Boolean(p.isPopular),
        }));

    const dbCatalogItems = Array.isArray(catalogRes.data) ? catalogRes.data : [];
    const catalogItems = dbCatalogItems.map((item: any) => ({
      id: String(item.id),
      title: String(item.title || item.name || "Catalog Item"),
      category: String(item.item_type || item.category || ""),
      price: item.price !== null && item.price !== undefined ? Number(item.price) : null,
      rentalPrice: item.rental_price !== null && item.rental_price !== undefined ? Number(item.rental_price) : null,
      description: String(item.description || ""),
    }));

    const dbVideos = Array.isArray(videosRes.data) ? videosRes.data : [];
    const videoLinks = [
      ...dbVideos.map((v: any) => String(v.video_url || "")).filter(Boolean),
      ...(draft?.videoLink && !dbVideos.some((v: any) => v.video_url === draft.videoLink)
        ? [String(draft.videoLink)]
        : []),
    ];

    const ownerName = String(
      userRow?.full_name ||
        userRow?.name ||
        draft?.ownerName ||
        extAttrs?.ownerName ||
        profileRow?.business_name ||
        "Vendor Partner"
    );
    const businessName = String(
      profileRow?.business_name ||
        draft?.businessName ||
        ownerName
    );
    const locationParts = [
      profileRow?.address_line_1,
      profileRow?.city,
      profileRow?.state,
      profileRow?.country,
      profileRow?.postal_code,
    ]
      .filter((v) => v && String(v).trim())
      .map((v) => String(v).trim());

    const locationText =
      String(draft?.location || "").trim() ||
      (locationParts.length > 0 ? locationParts.join(", ") : "Location not provided");

    const officialNotifications = Array.isArray(categoryDetailsSection?.officialNotifications)
      ? categoryDetailsSection.officialNotifications
      : [];

    return NextResponse.json({
      success: true,
      statusCode: 200,
      data: {
        vendor: {
          id: String(vendor.id),
          userId: userId || null,
          vendorCode: vendor.vendor_code || null,
          status: String(vendor.status || "pending"),
          publicationStatus: String(vendor.publication_status || "draft"),
          onboardingStage: vendor.onboarding_stage || null,
          isVerified: Boolean(vendor.is_verified),
          isKycVerified: Boolean(vendor.is_kyc_verified),
          createdAt: vendor.created_at || null,
          updatedAt: vendor.updated_at || null,
        },
        owner: {
          fullName: ownerName,
          email: String(userRow?.email || extAttrs?.email || ""),
          phone: String(userRow?.phone || extAttrs?.phone || ""),
          registeredAt: userRow?.created_at || vendor.created_at || null,
        },
        business: {
          businessName,
          slug: profileRow?.slug || null,
          profileTitle: String(draft?.profileTitle || profileRow?.tagline || ""),
          category: resolvedCat.categoryName || vendor.vendor_categories?.name || "Wedding Vendor",
          categorySlug: resolvedCat.categorySlug || vendor.vendor_categories?.slug || "vendors",
          description: String(draft?.businessDescription || profileRow?.about || ""),
          address: String(profileRow?.address_line_1 || ""),
          city: String(profileRow?.city || ""),
          state: String(profileRow?.state || ""),
          country: String(profileRow?.country || "India"),
          postalCode: String(profileRow?.postal_code || ""),
          location: locationText,
          serviceArea: String(draft?.serviceArea || ""),
          yearsExperience: String(draft?.yearsExperience || ""),
          specialties: Array.isArray(draft?.specialties) ? draft.specialties.map(String) : [],
          startingPrice:
            draft?.startingPrice
              ? String(draft.startingPrice)
              : profileRow?.starting_price
                ? String(Math.round(Number(profileRow.starting_price)))
                : "",
          pricingNotes: String(draft?.pricingNotes || ""),
          acceptedTerms: Boolean(draft?.acceptedTerms),
        },
        categoryDetails: {
          sections: formattedCategorySections,
          raw: mergedCustomAttrs,
        },
        offerings: {
          services,
          packages,
          catalogItems,
        },
        media: {
          coverPhotoUrl: coverUrl || null,
          logoPhotoUrl: logoUrl || null,
          galleryPhotos,
          videoLinks,
        },
        verificationDocuments: {
          ownerIdProof,
          businessProof,
          allDocuments: resolvedDocs,
        },
        officialNotifications,
      },
    });
  } catch (err: any) {
    console.error("[Admin Vendor Detail GET] Error:", err);
    return NextResponse.json(
      { success: false, statusCode: 500, error: { message: err?.message || "Failed to load vendor verification details" } },
      { status: 500 }
    );
  }
}
