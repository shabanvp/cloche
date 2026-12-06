import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/rbac";
import {
  getSupabaseAuthHeaders,
  getSupabaseConfig,
  getSupabasePrivilegedKeyCandidates,
} from "@/lib/supabase";
import {
  extractSupabaseBearerToken,
  resolveAccountVendorProfile,
} from "@/lib/vendorAuth";
import {
  createEmptyDraft,
  getCategoryCardByKey,
  getRegistrationConfigForCategory,
  STEP1_CATEGORIES,
  type RegistrationStepNumber,
  type VendorRegistrationDraft,
} from "@/lib/vendorRegistrationConfig";
import {
  buildCategoryExtensionWrite,
  buildPackagePersistenceFields,
  buildVersionSectionPayloads,
} from "@/lib/vendorCategorySync";

export const runtime = "nodejs";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type SyncScope =
  | "vendor"
  | "profile"
  | "services"
  | "packages"
  | "media"
  | "documents"
  | "version";

const VALID_SYNC_SCOPES = new Set<SyncScope>([
  "vendor",
  "profile",
  "services",
  "packages",
  "media",
  "documents",
  "version",
]);

interface MediaRecordInput {
  url: string;
  mediaType: "image" | "document";
  name: string;
  bucketName: string;
}

let cachedVendorRoleId: string | null = null;

async function restFetch(
  pathAndQuery: string,
  init: RequestInit = {},
  sbToken?: string
): Promise<{ ok: boolean; status: number; data: any; errorText?: string }> {
  const { url, anonKey } = getSupabaseConfig();
  if (!url) {
    return { ok: false, status: 500, data: null, errorText: "Supabase URL unconfigured." };
  }
  const keys = getSupabasePrivilegedKeyCandidates();
  const candidates = keys.length > 0 ? keys : anonKey ? [anonKey] : [];
  if (candidates.length === 0) {
    return { ok: false, status: 500, data: null, errorText: "Supabase key unconfigured." };
  }

  let lastRes: Response | null = null;
  let lastText = "";
  for (const key of candidates) {
    const extraHeaders: Record<string, string> = {};
    if (init.headers && !(init.headers instanceof Headers) && !Array.isArray(init.headers)) {
      Object.assign(extraHeaders, init.headers as Record<string, string>);
    }
    const headers = getSupabaseAuthHeaders(key, extraHeaders);
    if (sbToken && key === anonKey) {
      headers.Authorization = `Bearer ${sbToken}`;
    }
    const res = await fetch(`${url}/rest/v1/${pathAndQuery}`, {
      ...init,
      headers,
      cache: "no-store",
    }).catch(() => null);
    if (!res) continue;
    lastRes = res;
    if (res.status === 401 || res.status === 403) {
      lastText = await res.text().catch(() => "");
      continue;
    }
    const text = await res.text().catch(() => "");
    let parsed: any = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }
    return {
      ok: res.ok,
      status: res.status,
      data: parsed,
      errorText: res.ok ? undefined : (parsed?.message || text || `HTTP ${res.status}`),
    };
  }

  return {
    ok: false,
    status: lastRes?.status || 503,
    data: null,
    errorText: lastText || "Supabase request failed.",
  };
}

function parseCityAndState(location: string): { city: string; state: string } {
  const clean = String(location || "").trim();
  if (!clean) return { city: "Kochi", state: "Kerala" };
  const parts = clean.split(",").map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { city: parts[0], state: parts[parts.length - 1] };
  }
  return { city: parts[0], state: "Kerala" };
}

function computeMinStartingPrice(draft: VendorRegistrationDraft): number | null {
  const pkgPrices = (draft.packages || [])
    .map((p) => Number(String(p.price || "").replace(/[^\d.]/g, "")))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (pkgPrices.length > 0) return Math.min(...pkgPrices);
  const manual = Number(String(draft.startingPrice || "").replace(/[^\d.]/g, ""));
  return Number.isFinite(manual) && manual > 0 ? manual : null;
}

function parseStepFromStage(stage: string | null | undefined): RegistrationStepNumber {
  const s = String(stage || "");
  const m = s.match(/^wizard_step_([1-7])$/);
  if (m) return Number(m[1]) as RegistrationStepNumber;
  return 1;
}

async function ensureMediaRecords(
  vendorId: string,
  userId: string | null,
  items: MediaRecordInput[],
  sbToken?: string
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const uniqueItems = Array.from(
    new Map(items.filter((i) => i.url).map((i) => [i.url, i])).values()
  );
  if (uniqueItems.length === 0) return result;

  const existing = await restFetch(
    `media?vendor_id=eq.${encodeURIComponent(vendorId)}&select=id,cdn_url`,
    {},
    sbToken
  );
  if (existing.ok && Array.isArray(existing.data)) {
    for (const row of existing.data) {
      if (row?.cdn_url && row?.id) {
        result.set(String(row.cdn_url), String(row.id));
      }
    }
  }

  const missing = uniqueItems.filter((item) => !result.has(item.url));
  if (missing.length === 0) return result;

  const payloads = missing.map((item, idx) => {
    const safePath = `cloche/vendors/${item.mediaType === "document" ? "docs" : "gallery"}/${vendorId}/${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`;
    const payload: Record<string, any> = {
      vendor_id: vendorId,
      media_type: item.mediaType,
      bucket_name: item.bucketName,
      file_path: safePath,
      original_name: item.name || (item.mediaType === "document" ? "document.pdf" : "photo.jpg"),
      mime_type: item.mediaType === "document" ? "application/pdf" : "image/jpeg",
      file_size_bytes: 1024,
      cdn_url: item.url,
    };
    if (userId && UUID_REGEX.test(userId)) payload.user_id = userId;
    return payload;
  });

  const created = await restFetch(
    "media",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify(payloads),
    },
    sbToken
  );
  if (created.ok && Array.isArray(created.data)) {
    for (const row of created.data) {
      if (row?.cdn_url && row?.id) {
        result.set(String(row.cdn_url), String(row.id));
      }
    }
  } else {
    await Promise.all(
      payloads.map(async (payload) => {
        const single = await restFetch(
          "media",
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Prefer: "return=representation" },
            body: JSON.stringify(payload),
          },
          sbToken
        );
        if (single.ok && Array.isArray(single.data) && single.data[0]?.id) {
          result.set(String(payload.cdn_url), String(single.data[0].id));
        }
      })
    );
  }

  return result;
}

export async function GET(req: Request) {
  try {
    const auth = getAuthenticatedUser(req);
    if (!auth?.userId) {
      return NextResponse.json(
        { success: false, statusCode: 401, error: { code: "UNAUTHORIZED", message: "Please log in to continue vendor registration." } },
        { status: 401 }
      );
    }

    const sbToken = extractSupabaseBearerToken(req);
    const resolved = await resolveAccountVendorProfile({
      userIds: [auth.userId, auth.id],
      emails: [auth.email],
      sbToken,
    });

    if (resolved.error) {
      return NextResponse.json(
        { success: false, statusCode: 503, error: { code: "DB_ERROR", message: "Could not load your saved registration right now." } },
        { status: 503 }
      );
    }

    const empty = createEmptyDraft("");
    if (!resolved.vendor?.id) {
      return NextResponse.json({
        success: true,
        statusCode: 200,
        data: {
          hasVendorRecord: false,
          draft: empty,
          userEmail: auth.email,
        },
      });
    }

    const vendor = resolved.vendor;
    const vendorId = String(vendor.id);

    const [profileRes, extRes, servicesRes, packagesRes, galleryRes, videosRes, docsRes] = await Promise.all([
      restFetch(`vendor_profiles?vendor_id=eq.${encodeURIComponent(vendorId)}&select=*&limit=1`, {}, sbToken),
      restFetch(`category_extension_template?vendor_id=eq.${encodeURIComponent(vendorId)}&select=custom_attributes&limit=1`, {}, sbToken),
      restFetch(`vendor_services?vendor_id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&is_active=eq.true&order=sort_order.asc&select=*`, {}, sbToken),
      restFetch(`vendor_service_packages?vendor_id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&is_active=eq.true&order=sort_order.asc&select=*`, {}, sbToken),
      restFetch(`vendor_gallery?vendor_id=eq.${encodeURIComponent(vendorId)}&order=sort_order.asc&select=*,media(id,cdn_url,file_path,original_name)`, {}, sbToken),
      restFetch(`vendor_videos?vendor_id=eq.${encodeURIComponent(vendorId)}&order=sort_order.asc&select=*&limit=1`, {}, sbToken),
      restFetch(`vendor_documents?vendor_id=eq.${encodeURIComponent(vendorId)}&select=id,document_type,status,media(id,cdn_url,file_path,original_name,mime_type,file_size_bytes)`, {}, sbToken),
    ]);

    const profileRow = Array.isArray(profileRes.data) ? profileRes.data[0] : null;
    const extAttrs = Array.isArray(extRes.data) && extRes.data[0]?.custom_attributes
      ? extRes.data[0].custom_attributes
      : {};
    const savedWizard = extAttrs?.registrationDraft || {};

    let coverUrl = savedWizard?.coverPhoto?.url || "";
    if (!coverUrl && profileRow?.cover_media_id) {
      const covMedia = await restFetch(
        `media?id=eq.${encodeURIComponent(String(profileRow.cover_media_id))}&select=id,cdn_url,original_name&limit=1`,
        {},
        sbToken
      );
      if (covMedia.ok && Array.isArray(covMedia.data) && covMedia.data[0]?.cdn_url) {
        coverUrl = String(covMedia.data[0].cdn_url);
      }
    }

    const catCard =
      getCategoryCardByKey(savedWizard?.categoryKey) ||
      getCategoryCardByKey(vendor.category_id) ||
      getCategoryCardByKey(resolved.resolvedCategory.categorySlug);

    const savedGalleryMap = new Map<string, any>(
      (Array.isArray(savedWizard?.galleryPhotos) ? savedWizard.galleryPhotos : [])
        .filter((p: any) => p?.url)
        .map((p: any) => [String(p.url), p])
    );

    const galleryList = Array.isArray(galleryRes.data) && galleryRes.data.length > 0
      ? galleryRes.data
        .filter((g: any) => !g.is_cover && (g.media?.cdn_url || g.media?.file_path))
        .map((g: any) => {
          const urlStr = String(g.media?.cdn_url || g.media?.file_path);
          const savedItem = savedGalleryMap.get(urlStr);
          return {
            id: String(g.media_id || g.id),
            url: urlStr,
            name: g.media?.original_name || g.caption || "Portfolio Photo",
            categoryTag: savedItem?.categoryTag || undefined,
          };
        })
      : Array.isArray(savedWizard?.galleryPhotos)
        ? savedWizard.galleryPhotos
        : [];

    const savedPackagesById = new Map<string, any>(
      (Array.isArray(savedWizard?.packages) ? savedWizard.packages : [])
        .filter((p: any) => p?.id)
        .map((p: any) => [String(p.id), p])
    );
    const savedPackagesByName = new Map<string, any>(
      (Array.isArray(savedWizard?.packages) ? savedWizard.packages : [])
        .filter((p: any) => p?.name)
        .map((p: any) => [String(p.name).toLowerCase(), p])
    );

    const pkgList = Array.isArray(packagesRes.data) && packagesRes.data.length > 0
      ? packagesRes.data.map((p: any) => {
        const savedPkg =
          savedPackagesById.get(String(p.id)) ||
          savedPackagesByName.get(String(p.name || "").toLowerCase());
        return {
          id: String(p.id),
          name: String(p.name || ""),
          price: p.price !== undefined && p.price !== null ? String(Math.round(Number(p.price))) : "",
          description: String(p.description || ""),
          inclusions: Array.isArray(savedPkg?.inclusions)
            ? savedPkg.inclusions.map(String)
            : Array.isArray(p.features)
              ? p.features.map(String)
              : [],
          isPopular: Boolean(p.is_popular),
          previewImage: savedPkg?.previewImage || "",
          ...(savedPkg?.details ? { details: savedPkg.details } : {}),
        };
      })
      : Array.isArray(savedWizard?.packages)
        ? savedWizard.packages
        : [];

    const serviceList = Array.isArray(servicesRes.data) && servicesRes.data.length > 0
      ? servicesRes.data.map((s: any) => String(s.name))
      : Array.isArray(savedWizard?.servicesOffered)
        ? savedWizard.servicesOffered
        : [];

    const docsRows = Array.isArray(docsRes.data) ? docsRes.data : [];
    const businessDocRow = docsRows.find((d: any) => d.document_type === "business_license" || d.document_type === "gst_certificate");
    const ownerDocRow = docsRows.find((d: any) => d.document_type === "kyc");

    const businessProof = businessDocRow?.media?.cdn_url
      ? {
        name: businessDocRow.media.original_name || "Business Proof",
        url: String(businessDocRow.media.cdn_url),
        path: businessDocRow.media.file_path,
        mimeType: businessDocRow.media.mime_type,
        sizeBytes: businessDocRow.media.file_size_bytes,
      }
      : savedWizard?.businessProof || null;

    const ownerIdProof = ownerDocRow?.media?.cdn_url
      ? {
        name: ownerDocRow.media.original_name || "Owner ID Proof",
        url: String(ownerDocRow.media.cdn_url),
        path: ownerDocRow.media.file_path,
        mimeType: ownerDocRow.media.mime_type,
        sizeBytes: ownerDocRow.media.file_size_bytes,
      }
      : savedWizard?.ownerIdProof || null;

    const pubStatus = String(vendor.publication_status || "draft");
    const stage = String(vendor.onboarding_stage || "");
    const isSubmitted =
      (pubStatus === "under_review" && stage === "submitted_for_review") ||
      savedWizard?.applicationStatus === "pending_approval";

    const hydratedBusinessName =
      savedWizard?.businessName !== undefined
        ? String(savedWizard.businessName)
        : profileRow?.business_name && profileRow.business_name !== "Draft Studio"
          ? String(profileRow.business_name)
          : "";

    const hydratedLocation =
      savedWizard?.location ||
      (profileRow?.city && profileRow?.state ? `${profileRow.city}, ${profileRow.state}` : "");

    const hydratedDraft: VendorRegistrationDraft = {
      vendorId,
      categoryKey: (catCard?.key || "") as VendorRegistrationDraft["categoryKey"],
      businessName: hydratedBusinessName,
      profileTitle: savedWizard?.profileTitle ?? (profileRow?.tagline || ""),
      businessDescription: savedWizard?.businessDescription ?? (profileRow?.about || ""),
      location: hydratedLocation,
      serviceArea: savedWizard?.serviceArea || "",
      yearsExperience: savedWizard?.yearsExperience || "",
      specialties: Array.isArray(savedWizard?.specialties) ? savedWizard.specialties : [],
      customAttributes: savedWizard?.customAttributes || {},
      servicesOffered: serviceList,
      startingPrice:
        savedWizard?.startingPrice ||
        (profileRow?.starting_price ? String(Math.round(Number(profileRow.starting_price))) : ""),
      pricingNotes: savedWizard?.pricingNotes || "",
      packages: pkgList,
      coverPhoto: coverUrl
        ? { id: String(profileRow?.cover_media_id || "cover"), url: coverUrl, name: savedWizard?.coverPhoto?.name || "Cover Photo" }
        : null,
      galleryPhotos: galleryList,
      videoLink:
        savedWizard?.videoLink ||
        (Array.isArray(videosRes.data) && videosRes.data[0]?.video_url ? String(videosRes.data[0].video_url) : ""),
      businessProof,
      ownerIdProof,
      acceptedTerms: Boolean(savedWizard?.acceptedTerms),
      currentStep: (savedWizard?.currentStep || parseStepFromStage(stage)) as RegistrationStepNumber,
      applicationStatus: isSubmitted
        ? "pending_approval"
        : pubStatus === "published"
          ? "published"
          : "draft",
    };

    return NextResponse.json({
      success: true,
      statusCode: 200,
      data: {
        hasVendorRecord: true,
        draft: hydratedDraft,
        userEmail: auth.email,
      },
    });
  } catch (err: any) {
    console.error("[VENDOR_REGISTRATION_GET]", err);
    return NextResponse.json(
      { success: false, statusCode: 500, error: { code: "SERVER_ERROR", message: err?.message || "Failed to load registration." } },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = getAuthenticatedUser(req);
    if (!auth?.userId) {
      return NextResponse.json(
        { success: false, statusCode: 401, error: { code: "UNAUTHORIZED", message: "Please log in to save registration." } },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const action: "save_draft" | "submit" = body?.action === "submit" ? "submit" : "save_draft";
    const draft = (body?.draft || {}) as VendorRegistrationDraft;
    const sbToken = extractSupabaseBearerToken(req);

    const requestedScopes =
      action === "save_draft" && Array.isArray(body?.syncScopes)
        ? body.syncScopes.filter(
          (s: unknown): s is SyncScope =>
            typeof s === "string" && VALID_SYNC_SCOPES.has(s as SyncScope)
        )
        : [];
    const syncAll = action === "submit" || requestedScopes.length === 0;
    const hasScope = (scope: SyncScope) => syncAll || requestedScopes.includes(scope);

    // Server-side validation on final submission
    if (action === "submit") {
      const missing: string[] = [];
      if (!draft.categoryKey) missing.push("Business Category");
      if (!String(draft.businessName || "").trim()) missing.push("Business Name");
      if (!String(draft.profileTitle || "").trim()) missing.push("Profile Title");
      if (!String(draft.businessDescription || "").trim()) missing.push("Business Description");
      if (!String(draft.location || "").trim()) missing.push("Location");
      if (!String(draft.serviceArea || "").trim()) missing.push("Service Area");
      if (!String(draft.yearsExperience || "").trim()) missing.push("Years of Experience");
      if (!Array.isArray(draft.specialties) || draft.specialties.length === 0) missing.push("Specialties");
      if (!draft.coverPhoto?.url) missing.push("Cover Photo");
      if (!Array.isArray(draft.galleryPhotos) || draft.galleryPhotos.length === 0) missing.push("Gallery Photos");
      if (!draft.businessProof?.url) missing.push("Business Proof");
      if (!draft.ownerIdProof?.url) missing.push("Owner ID Proof");
      if (!draft.acceptedTerms) missing.push("Terms Confirmation");
      if (missing.length > 0) {
        return NextResponse.json(
          {
            success: false,
            statusCode: 400,
            error: {
              code: "INCOMPLETE_REGISTRATION",
              message: `Please complete required sections before submitting: ${missing.join(", ")}.`,
              missing,
            },
          },
          { status: 400 }
        );
      }
    }

    // 1. Resolve application user & existing vendor (fast-path by draft.vendorId with ownership verification)
    const userQueryPromise = restFetch(
      `users?or=(id.eq.${encodeURIComponent(auth.userId)},email.ilike.${encodeURIComponent(auth.email)})&select=id,email&limit=1`,
      {},
      sbToken
    );
    const requestedVendorId = UUID_REGEX.test(String(draft.vendorId || ""))
      ? String(draft.vendorId)
      : "";

    let existingVendor: Record<string, any> | null = null;
    let matchedUserIds: string[] = [];
    let userCheck: { ok: boolean; status: number; data: any; errorText?: string };

    if (requestedVendorId) {
      const [directVendorRes, uRes] = await Promise.all([
        restFetch(
          `vendors?id=eq.${encodeURIComponent(requestedVendorId)}&deleted_at=is.null&select=id,user_id,vendor_code,category_id,status,publication_status,onboarding_stage&limit=1`,
          {},
          sbToken
        ),
        userQueryPromise,
      ]);
      userCheck = uRes;
      const directRow =
        directVendorRes.ok && Array.isArray(directVendorRes.data)
          ? directVendorRes.data[0]
          : null;
      const directUserId =
        userCheck.ok && Array.isArray(userCheck.data) && userCheck.data[0]?.id
          ? String(userCheck.data[0].id)
          : "";
      const allowedOwnerIds = new Set(
        [auth.userId, auth.id, directUserId].filter(Boolean).map(String)
      );
      if (directRow?.id && directRow.user_id && allowedOwnerIds.has(String(directRow.user_id))) {
        existingVendor = directRow;
        matchedUserIds = directUserId ? [directUserId] : [auth.userId];
      } else {
        const resolved = await resolveAccountVendorProfile({
          userIds: [auth.userId, auth.id],
          emails: [auth.email],
          sbToken,
        });
        existingVendor = resolved.vendor;
        matchedUserIds = resolved.matchedUserIds;
      }
    } else {
      const [resolved, uRes] = await Promise.all([
        resolveAccountVendorProfile({
          userIds: [auth.userId, auth.id],
          emails: [auth.email],
          sbToken,
        }),
        userQueryPromise,
      ]);
      existingVendor = resolved.vendor;
      matchedUserIds = resolved.matchedUserIds;
      userCheck = uRes;
    }

    let appUserId = matchedUserIds[0] || auth.userId;
    if (userCheck.ok && Array.isArray(userCheck.data) && userCheck.data[0]?.id) {
      appUserId = String(userCheck.data[0].id);
    } else if (userCheck.ok) {
      const createdUser = await restFetch(
        "users",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify({
            id: auth.userId,
            email: auth.email,
            full_name: auth.fullName || auth.email.split("@")[0],
            name: auth.fullName || auth.email.split("@")[0],
            is_active: true,
            is_verified: true,
          }),
        },
        sbToken
      );
      if (createdUser.ok && Array.isArray(createdUser.data) && createdUser.data[0]?.id) {
        appUserId = String(createdUser.data[0].id);
      }
    }

    // Prevent duplicate submission if already submitted
    if (
      action === "submit" &&
      existingVendor?.publication_status === "under_review" &&
      existingVendor?.onboarding_stage === "submitted_for_review"
    ) {
      return NextResponse.json({
        success: true,
        statusCode: 200,
        message: "Your application is already submitted and pending approval.",
        data: {
          vendorId: existingVendor.id,
          applicationStatus: "pending_approval",
        },
      });
    }

    const catDef = getCategoryCardByKey(draft.categoryKey) || STEP1_CATEGORIES[1];
    const stepNum = Math.min(7, Math.max(1, Number(draft.currentStep) || 1));
    const completionPct = action === "submit" ? 100 : Math.min(95, Math.round((stepNum / 7) * 95));
    const targetOnboardingStage = action === "submit" ? "submitted_for_review" : `wizard_step_${stepNum}`;
    const targetPubStatus = action === "submit" ? "under_review" : "draft";
    const childItemStatus =
      action === "submit" || existingVendor?.publication_status === "published"
        ? "published"
        : "draft";
    const targetStatus =
      existingVendor?.status === "active" && action !== "submit" ? "active" : "pending";

    let vendorId = existingVendor?.id ? String(existingVendor.id) : "";
    const wasExistingVendor = Boolean(vendorId);
    let patchVendorPromise: Promise<any> = Promise.resolve(null);

    if (!vendorId) {
      const code = `VND-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const vCreate = await restFetch(
        "vendors",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify({
            vendor_code: code,
            user_id: appUserId,
            category_id: catDef.dbCategoryId,
            status: targetStatus,
            publication_status: targetPubStatus,
            onboarding_stage: targetOnboardingStage,
            profile_completion_percentage: completionPct,
            is_verified: false,
            is_kyc_verified: false,
          }),
        },
        sbToken
      );

      if (!vCreate.ok || !Array.isArray(vCreate.data) || !vCreate.data[0]?.id) {
        return NextResponse.json(
          {
            success: false,
            statusCode: vCreate.status || 500,
            error: {
              code: "VENDOR_SAVE_FAILED",
              message: vCreate.errorText || "Could not save vendor registration record.",
            },
          },
          { status: vCreate.status || 500 }
        );
      }
      vendorId = String(vCreate.data[0].id);
    } else {
      // Queue core vendor record PATCH in parallel with downstream writes
      patchVendorPromise = restFetch(
        `vendors?id=eq.${encodeURIComponent(vendorId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(draft.categoryKey ? { category_id: catDef.dbCategoryId } : {}),
            status: targetStatus,
            publication_status: targetPubStatus,
            onboarding_stage: targetOnboardingStage,
            profile_completion_percentage: completionPct,
            updated_at: new Date().toISOString(),
          }),
        },
        sbToken
      );
    }

    const baseName = String(draft.businessName || "").trim() || "Draft Studio";
    const { city, state } = parseCityAndState(draft.location);
    const minPrice = computeMinStartingPrice(draft);

    // Collect media URLs required by active scopes so we do at most 1 batch GET + 1 batch POST on media
    const syncProfile =
      hasScope("profile") ||
      hasScope("packages") ||
      (hasScope("media") && Boolean(draft.coverPhoto?.url));
    const syncMedia = hasScope("media");
    const syncDocuments = hasScope("documents");
    const syncServices = hasScope("services") && Array.isArray(draft.servicesOffered);
    const syncPackages = hasScope("packages") && Array.isArray(draft.packages);
    const syncCategoryExtension =
      hasScope("profile") || hasScope("services") || hasScope("packages");
    const syncVersion = !wasExistingVendor || hasScope("version");

    const mediaInputs: MediaRecordInput[] = [];
    if ((syncProfile || syncMedia) && draft.coverPhoto?.url) {
      mediaInputs.push({
        url: draft.coverPhoto.url,
        mediaType: "image",
        name: draft.coverPhoto.name || "cover.jpg",
        bucketName: "cloudinary",
      });
    }
    if (syncMedia && Array.isArray(draft.galleryPhotos)) {
      draft.galleryPhotos.forEach((photo, idx) => {
        if (photo?.url) {
          mediaInputs.push({
            url: photo.url,
            mediaType: "image",
            name: photo.name || `portfolio-${idx + 1}.jpg`,
            bucketName: "cloudinary",
          });
        }
      });
    }
    if (syncDocuments) {
      if (draft.businessProof?.url) {
        mediaInputs.push({
          url: draft.businessProof.url,
          mediaType: "document",
          name: draft.businessProof.name,
          bucketName: "partner-documents",
        });
      }
      if (draft.ownerIdProof?.url) {
        mediaInputs.push({
          url: draft.ownerIdProof.url,
          mediaType: "document",
          name: draft.ownerIdProof.name,
          bucketName: "partner-documents",
        });
      }
    }

    const mediaMapPromise: Promise<Map<string, string>> =
      mediaInputs.length > 0
        ? ensureMediaRecords(vendorId, appUserId, mediaInputs, sbToken)
        : Promise.resolve(new Map<string, string>());

    // Parallel task: user_roles (only on new vendor creation or final submit)
    const userRolePromise =
      !wasExistingVendor || action === "submit"
        ? (async () => {
          try {
            if (!cachedVendorRoleId) {
              const roleLookup = await restFetch("roles?name=eq.vendor&select=id&limit=1", {}, sbToken);
              if (Array.isArray(roleLookup.data) && roleLookup.data[0]?.id) {
                cachedVendorRoleId = String(roleLookup.data[0].id);
              }
            }
            if (cachedVendorRoleId) {
              await restFetch(
                "user_roles?on_conflict=user_id,role_id",
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Prefer: "resolution=ignore-duplicates,return=minimal",
                  },
                  body: JSON.stringify({
                    user_id: appUserId,
                    role_id: cachedVendorRoleId,
                  }),
                },
                sbToken
              );
            }
          } catch (_) { }
        })()
        : Promise.resolve();

    // Parallel task: vendor_profiles + vendor_contacts + vendor_addresses
    const leadContactName =
      String(draft.customAttributes?.leadPersonName || "").trim() || null;
    const rawAddressLine1 = String(
      draft.customAttributes?.fullAddress ||
        draft.customAttributes?.showroomAddress ||
        ""
    ).trim();
    const rawMapLink = String(draft.customAttributes?.mapLink || "").trim();

    const profileAndContactsPromise = (async () => {
      const needContact = (hasScope("profile") || !wasExistingVendor) && Boolean(auth.email || leadContactName);
      const needAddress = hasScope("profile") && Boolean(rawAddressLine1 || rawMapLink);
      if (!syncProfile && !needContact && !needAddress) return;

      const [existingProfRes, existingContactRes, existingAddrRes, mediaMap] = await Promise.all([
        syncProfile
          ? restFetch(
            `vendor_profiles?vendor_id=eq.${encodeURIComponent(vendorId)}&select=id,slug&limit=1`,
            {},
            sbToken
          )
          : Promise.resolve(null),
        needContact
          ? restFetch(
            `vendor_contacts?vendor_id=eq.${encodeURIComponent(vendorId)}&select=id&limit=1`,
            {},
            sbToken
          )
          : Promise.resolve(null),
        needAddress
          ? restFetch(
              `vendor_addresses?vendor_id=eq.${encodeURIComponent(vendorId)}&select=id&limit=1`,
              {},
              sbToken
            ).catch(() => null)
          : Promise.resolve(null),
        syncProfile && draft.coverPhoto?.url ? mediaMapPromise : Promise.resolve(new Map<string, string>()),
      ]);

      const writePromises: Promise<any>[] = [];

      if (syncProfile && existingProfRes) {
        const existingSlug =
          Array.isArray(existingProfRes.data) && existingProfRes.data[0]?.slug
            ? String(existingProfRes.data[0].slug)
            : "";
        const slugSuffix = vendorId.slice(0, 8);
        const desiredSlug =
          existingSlug ||
          `${baseName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "vendor"}-${slugSuffix}`;
        const coverMediaId = draft.coverPhoto?.url
          ? mediaMap.get(draft.coverPhoto.url) || null
          : null;

        const profilePayload: Record<string, any> = {
          vendor_id: vendorId,
          business_name: baseName,
          slug: desiredSlug,
          tagline: String(draft.profileTitle || "").trim() || null,
          about: String(draft.businessDescription || "").trim() || null,
          city,
          state,
          ...(minPrice !== null ? { starting_price: minPrice } : {}),
          ...(coverMediaId ? { cover_media_id: coverMediaId } : {}),
          updated_at: new Date().toISOString(),
        };

        if (Array.isArray(existingProfRes.data) && existingProfRes.data[0]?.id) {
          writePromises.push(
            restFetch(
              `vendor_profiles?vendor_id=eq.${encodeURIComponent(vendorId)}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(profilePayload),
              },
              sbToken
            )
          );
        } else {
          writePromises.push(
            restFetch(
              "vendor_profiles",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: vendorId, ...profilePayload }),
              },
              sbToken
            )
          );
        }
      }

      if (needContact && existingContactRes) {
        const contactFields: Record<string, any> = {
          ...(auth.email ? { email: auth.email } : {}),
          ...(leadContactName ? { contact_name: leadContactName } : {}),
          is_primary: true,
        };
        if (Array.isArray(existingContactRes.data) && existingContactRes.data[0]?.id) {
          writePromises.push(
            restFetch(
              `vendor_contacts?id=eq.${encodeURIComponent(String(existingContactRes.data[0].id))}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(contactFields),
              },
              sbToken
            )
          );
        } else {
          writePromises.push(
            restFetch(
              "vendor_contacts",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  vendor_id: vendorId,
                  ...contactFields,
                }),
              },
              sbToken
            )
          );
        }
      }

      if (needAddress && existingAddrRes) {
        const addrPayload: Record<string, any> = {
          vendor_id: vendorId,
          address_line1: rawAddressLine1 || `${city}, ${state}`,
          address_line2: rawMapLink || null,
          city,
          state,
          updated_at: new Date().toISOString(),
        };
        if (Array.isArray(existingAddrRes.data) && existingAddrRes.data[0]?.id) {
          writePromises.push(
            restFetch(
              `vendor_addresses?id=eq.${encodeURIComponent(String(existingAddrRes.data[0].id))}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(addrPayload),
              },
              sbToken
            ).catch(() => null)
          );
        } else {
          writePromises.push(
            restFetch(
              "vendor_addresses",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(addrPayload),
              },
              sbToken
            ).catch(() => null)
          );
        }
      }

      if (writePromises.length > 0) {
        await Promise.all(writePromises);
      }
    })();

    // Parallel task: vendor_services
    const servicesPromise = syncServices
      ? (async () => {
        const curServicesRes = await restFetch(
          `vendor_services?vendor_id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&select=id,name`,
          {},
          sbToken
        );
        const curServices = Array.isArray(curServicesRes.data) ? curServicesRes.data : [];
        const wantedNames = (draft.servicesOffered || []).map((s) => String(s).trim()).filter(Boolean);
        const existingNames = new Set(curServices.map((s: any) => String(s.name)));

        const deletePromises = curServices
          .filter((cs: any) => !wantedNames.includes(String(cs.name)))
          .map((cs: any) =>
            restFetch(
              `vendor_services?id=eq.${encodeURIComponent(String(cs.id))}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ deleted_at: new Date().toISOString(), is_active: false }),
              },
              sbToken
            )
          );

        const toInsert = wantedNames
          .map((svcName, i) => ({ svcName, i }))
          .filter(({ svcName }) => !existingNames.has(svcName))
          .map(({ svcName, i }) => ({
            vendor_id: vendorId,
            category_id: catDef.dbCategoryId,
            name: svcName,
            base_price: minPrice || 0,
            pricing_type: "starting_from",
            status: childItemStatus,
            is_active: true,
            sort_order: i,
          }));

        const promoteExistingPromise =
          action === "submit" && curServices.some((cs: any) => wantedNames.includes(String(cs.name)))
            ? restFetch(
                `vendor_services?vendor_id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&is_active=eq.true`,
                {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ status: childItemStatus }),
                },
                sbToken
              ).catch(() => null)
            : Promise.resolve();

        const insertPromise =
          toInsert.length > 0
            ? restFetch(
              "vendor_services",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(toInsert),
              },
              sbToken
            ).then(async (bulkRes) => {
              if (!bulkRes.ok && toInsert.length > 1) {
                await Promise.all(
                  toInsert.map((row) =>
                    restFetch(
                      "vendor_services",
                      {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(row),
                      },
                      sbToken
                    )
                  )
                );
              }
            })
            : Promise.resolve();

        await Promise.all([...deletePromises, promoteExistingPromise, insertPromise]);
      })()
      : Promise.resolve();

    // Parallel task: vendor_service_packages + catalog inventory
    const syncedPackages = [...(draft.packages || [])];
    const hasNewPackageIds =
      syncPackages && syncedPackages.some((p) => !(p.id && UUID_REGEX.test(p.id)));
    const packagesPromise = syncPackages
      ? (async () => {
          const curPkgRes = await restFetch(
            `vendor_service_packages?vendor_id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&select=id`,
            {},
            sbToken
          );
          const curPkgIds = new Set(
            Array.isArray(curPkgRes.data) ? curPkgRes.data.map((p: any) => String(p.id)) : []
          );
          const keptIds = new Set<string>();
          const ops: Promise<any>[] = [];

          syncedPackages.forEach((pkg, i) => {
            const numericPrice = Number(String(pkg.price || "").replace(/[^\d.]/g, "")) || 0;
            const { tagline, features } = buildPackagePersistenceFields(pkg, catDef.key);
            const pkgPayload: Record<string, any> = {
              vendor_id: vendorId,
              category_id: catDef.dbCategoryId,
              name: String(pkg.name || "Package").trim(),
              tagline,
              description: String(pkg.description || "").trim() || null,
              price: numericPrice,
              features,
              is_popular: Boolean(pkg.isPopular),
              is_active: true,
              status: childItemStatus,
              sort_order: i,
              updated_at: new Date().toISOString(),
            };

            if (pkg.id && UUID_REGEX.test(pkg.id) && curPkgIds.has(pkg.id)) {
              keptIds.add(pkg.id);
              ops.push(
                restFetch(
                  `vendor_service_packages?id=eq.${encodeURIComponent(pkg.id)}`,
                  {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(pkgPayload),
                  },
                  sbToken
                )
              );
            } else {
              ops.push(
                restFetch(
                  "vendor_service_packages",
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Prefer: "return=representation" },
                    body: JSON.stringify(pkgPayload),
                  },
                  sbToken
                ).then((insPkg) => {
                  if (insPkg.ok && Array.isArray(insPkg.data) && insPkg.data[0]?.id) {
                    const createdId = String(insPkg.data[0].id);
                    syncedPackages[i] = { ...pkg, id: createdId };
                    keptIds.add(createdId);
                  }
                })
              );
            }
          });

          for (const oldId of curPkgIds) {
            if (!keptIds.has(oldId)) {
              ops.push(
                restFetch(
                  `vendor_service_packages?id=eq.${encodeURIComponent(oldId)}`,
                  {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ deleted_at: new Date().toISOString(), is_active: false }),
                  },
                  sbToken
                )
              );
            }
          }

          if (ops.length > 0) await Promise.all(ops);

          // Mirror structured product entries into vendor_catalog_items for catalog-driven categories
          const catConfig = getRegistrationConfigForCategory(catDef.key);
          if (catConfig.servicesAndPricing.isProductCatalog) {
            try {
              const curCatRes = await restFetch(
                `vendor_catalog_items?vendor_id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&select=id,title`,
                {},
                sbToken
              );
              const existingCatItems = Array.isArray(curCatRes.data) ? curCatRes.data : [];
              const existingTitles = new Map<string, string>(
                existingCatItems.map((c: any) => [String(c.title).toLowerCase(), String(c.id)])
              );
              const wantedTitles = new Set(
                syncedPackages.map((p) => String(p.name || "").trim().toLowerCase()).filter(Boolean)
              );

              const catalogOps: Promise<any>[] = [];
              existingCatItems.forEach((c: any) => {
                if (!wantedTitles.has(String(c.title).toLowerCase())) {
                  catalogOps.push(
                    restFetch(
                      `vendor_catalog_items?id=eq.${encodeURIComponent(String(c.id))}`,
                      {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ deleted_at: new Date().toISOString(), is_available: false }),
                      },
                      sbToken
                    ).catch(() => null)
                  );
                }
              });

              syncedPackages.forEach((pkg, idx) => {
                const title = String(pkg.name || "").trim();
                if (!title) return;
                const numericPrice = Number(String(pkg.price || "").replace(/[^\d.]/g, "")) || 0;
                const d = pkg.details || {};
                const payload = {
                  vendor_id: vendorId,
                  category_id: catDef.dbCategoryId,
                  category: d.productCategory ? String(d.productCategory) : catConfig.displayName,
                  title,
                  description: String(pkg.description || "").trim() || null,
                  image_url: pkg.previewImage || null,
                  price: numericPrice,
                  price_unit: catDef.key === "invitation" ? "card" : "item",
                  status: childItemStatus,
                  is_available: true,
                  sort_order: idx,
                  updated_at: new Date().toISOString(),
                };
                const existingId = existingTitles.get(title.toLowerCase());
                if (existingId) {
                  catalogOps.push(
                    restFetch(
                      `vendor_catalog_items?id=eq.${encodeURIComponent(existingId)}`,
                      {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload),
                      },
                      sbToken
                    ).catch(() => null)
                  );
                } else {
                  catalogOps.push(
                    restFetch(
                      "vendor_catalog_items",
                      {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload),
                      },
                      sbToken
                    ).catch(() => null)
                  );
                }
              });

              if (catalogOps.length > 0) await Promise.all(catalogOps);
            } catch (_) {}
          }
        })()
      : Promise.resolve();

    // Parallel task: typed 1:1 category extension table (`venue_details`, `photographer_details`, etc.)
    const categoryExtensionPromise = syncCategoryExtension
      ? (() => {
          const extWrite = buildCategoryExtensionWrite(vendorId, catDef.key, draft, minPrice);
          if (!extWrite) return Promise.resolve();
          return restFetch(
            `${extWrite.table}?on_conflict=vendor_id`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
              body: JSON.stringify(extWrite.payload),
            },
            sbToken
          ).catch(() => null);
        })()
      : Promise.resolve();

    // Parallel task: vendor_gallery & vendor_videos
    const galleryAndVideoPromise = syncMedia
      ? Promise.all([
          Array.isArray(draft.galleryPhotos)
            ? (async () => {
                const [curGalRes, mediaMap] = await Promise.all([
                  restFetch(
                    `vendor_gallery?vendor_id=eq.${encodeURIComponent(vendorId)}&is_cover=eq.false&select=id,media(id,cdn_url)`,
                    {},
                    sbToken
                  ),
                  mediaMapPromise,
                ]);
                const curGal = Array.isArray(curGalRes.data) ? curGalRes.data : [];
                const wantedUrls = draft.galleryPhotos.map((g) => g.url).filter(Boolean);
                const curUrls = new Map<string, string>();
                for (const row of curGal) {
                  if (row.media?.cdn_url) curUrls.set(String(row.media.cdn_url), String(row.id));
                }

                const deleteOps: Promise<any>[] = [];
                for (const [u, galId] of curUrls.entries()) {
                  if (!wantedUrls.includes(u)) {
                    deleteOps.push(
                      restFetch(`vendor_gallery?id=eq.${encodeURIComponent(galId)}`, { method: "DELETE" }, sbToken)
                    );
                  }
                }

                const insertRows: Record<string, any>[] = [];
                draft.galleryPhotos.forEach((photo, i) => {
                  if (!photo?.url || curUrls.has(photo.url)) return;
                  const mId = mediaMap.get(photo.url);
                  if (mId) {
                    insertRows.push({
                      vendor_id: vendorId,
                      media_id: mId,
                      caption: photo.categoryTag
                        ? `${photo.categoryTag}${photo.name ? ` - ${photo.name}` : ""}`
                        : photo.name || `Portfolio ${i + 1}`,
                      is_cover: false,
                      sort_order: i,
                    });
                  }
                });

                const insertOp =
                  insertRows.length > 0
                    ? restFetch(
                        "vendor_gallery",
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(insertRows),
                        },
                        sbToken
                      ).then(async (bulkRes) => {
                        if (!bulkRes.ok && insertRows.length > 1) {
                          await Promise.all(
                            insertRows.map((row) =>
                              restFetch(
                                "vendor_gallery",
                                {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify(row),
                                },
                                sbToken
                              )
                            )
                          );
                        }
                      })
                    : Promise.resolve();

                await Promise.all([...deleteOps, insertOp]);
              })()
            : Promise.resolve(),
          String(draft.videoLink || "").trim()
            ? (async () => {
                const cleanVideo = String(draft.videoLink).trim();
                const platform = cleanVideo.includes("vimeo") ? "vimeo" : "youtube";
                const existingVid = await restFetch(
                  `vendor_videos?vendor_id=eq.${encodeURIComponent(vendorId)}&select=id&limit=1`,
                  {},
                  sbToken
                );
                if (Array.isArray(existingVid.data) && existingVid.data[0]?.id) {
                  await restFetch(
                    `vendor_videos?id=eq.${encodeURIComponent(String(existingVid.data[0].id))}`,
                    {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ video_url: cleanVideo, platform }),
                    },
                    sbToken
                  );
                } else {
                  await restFetch(
                    "vendor_videos",
                    {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        vendor_id: vendorId,
                        title: `${baseName} Portfolio Film`,
                        video_url: cleanVideo,
                        platform,
                        sort_order: 0,
                      }),
                    },
                    sbToken
                  );
                }
              })()
            : Promise.resolve(),
        ])
      : Promise.resolve();

    // Parallel task: private KYC verification documents (single lookup + parallel upserts)
    const documentsPromise =
      syncDocuments && (draft.businessProof?.url || draft.ownerIdProof?.url)
        ? (async () => {
            const [existingDocsRes, mediaMap] = await Promise.all([
              restFetch(
                `vendor_documents?vendor_id=eq.${encodeURIComponent(vendorId)}&select=id,document_type`,
                {},
                sbToken
              ),
              mediaMapPromise,
            ]);
            const existingDocs = Array.isArray(existingDocsRes.data) ? existingDocsRes.data : [];
            const docPairs: Array<{ docItem: VendorRegistrationDraft["businessProof"]; docType: "business_license" | "kyc" }> = [
              { docItem: draft.businessProof, docType: "business_license" },
              { docItem: draft.ownerIdProof, docType: "kyc" },
            ];
            await Promise.all(
              docPairs.map(async ({ docItem, docType }) => {
                if (!docItem?.url) return;
                const mediaId = mediaMap.get(docItem.url);
                if (!mediaId) return;
                const existingRow = existingDocs.find((d: any) => d.document_type === docType);
                if (existingRow?.id) {
                  await restFetch(
                    `vendor_documents?id=eq.${encodeURIComponent(String(existingRow.id))}`,
                    {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        media_id: mediaId,
                        status: "pending",
                        updated_at: new Date().toISOString(),
                      }),
                    },
                    sbToken
                  );
                } else {
                  await restFetch(
                    "vendor_documents",
                    {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        vendor_id: vendorId,
                        media_id: mediaId,
                        document_type: docType,
                        status: "pending",
                      }),
                    },
                    sbToken
                  );
                }
              })
            );
          })()
        : Promise.resolve();

    // Parallel task: vendor_profile_versions + public-profile version sections
    const versionPromise = syncVersion
      ? (async () => {
          const verCheck = await restFetch(
            `vendor_profile_versions?vendor_id=eq.${encodeURIComponent(vendorId)}&order=version_number.desc&limit=1&select=id`,
            {},
            sbToken
          );
          let versionId =
            Array.isArray(verCheck.data) && verCheck.data[0]?.id
              ? String(verCheck.data[0].id)
              : "";
          if (versionId) {
            await restFetch(
              `vendor_profile_versions?id=eq.${encodeURIComponent(versionId)}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: targetPubStatus, updated_at: new Date().toISOString() }),
              },
              sbToken
            );
          } else {
            const verCreated = await restFetch(
              "vendor_profile_versions",
              {
                method: "POST",
                headers: { "Content-Type": "application/json", Prefer: "return=representation" },
                body: JSON.stringify({
                  vendor_id: vendorId,
                  version_number: 1,
                  status: targetPubStatus,
                  change_summary:
                    action === "submit" ? "Submitted registration for approval" : "Saved registration draft",
                  created_by: appUserId,
                }),
              },
              sbToken
            );
            if (verCreated.ok && Array.isArray(verCreated.data) && verCreated.data[0]?.id) {
              versionId = String(verCreated.data[0].id);
            }
          }

          if (versionId && (hasScope("version") || action === "submit")) {
            if (hasNewPackageIds) await packagesPromise;
            const { categoryDetailsSection, packagesSection } = buildVersionSectionPayloads(
              catDef.key,
              draft,
              syncedPackages
            );
            const nowIso = new Date().toISOString();
            await Promise.all([
              restFetch(
                "vendor_profile_version_sections?on_conflict=version_id,section_name",
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
                  body: JSON.stringify({
                    version_id: versionId,
                    section_name: "category_details",
                    section_payload: categoryDetailsSection,
                    updated_at: nowIso,
                  }),
                },
                sbToken
              ).catch(() => null),
              restFetch(
                "vendor_profile_version_sections?on_conflict=version_id,section_name",
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
                  body: JSON.stringify({
                    version_id: versionId,
                    section_name: "packages",
                    section_payload: packagesSection,
                    updated_at: nowIso,
                  }),
                },
                sbToken
              ).catch(() => null),
            ]);
          }
        })()
      : Promise.resolve();

    // Snapshot persistence helper (always runs; overlaps all writes unless package IDs need creation first)
    const writeSnapshot = (packagesForSnapshot: VendorRegistrationDraft["packages"]) => {
      const snap: VendorRegistrationDraft = {
        ...draft,
        vendorId,
        packages: packagesForSnapshot,
        applicationStatus: action === "submit" ? "pending_approval" : "draft",
        currentStep: stepNum as RegistrationStepNumber,
      };
      return restFetch(
        "category_extension_template",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify({
            vendor_id: vendorId,
            custom_attributes: {
              ...(draft.customAttributes || {}),
              registrationDraft: snap,
            },
            updated_at: new Date().toISOString(),
          }),
        },
        sbToken
      ).then(() => snap);
    };

    let snapshotPromise: Promise<VendorRegistrationDraft>;
    if (!hasNewPackageIds) {
      snapshotPromise = writeSnapshot(syncedPackages);
    } else {
      snapshotPromise = packagesPromise.then(() => writeSnapshot(syncedPackages));
    }

    const [, , , , , , , , , snapshot] = await Promise.all([
      patchVendorPromise,
      userRolePromise,
      profileAndContactsPromise,
      servicesPromise,
      packagesPromise,
      categoryExtensionPromise,
      galleryAndVideoPromise,
      documentsPromise,
      versionPromise,
      snapshotPromise,
    ]);

    return NextResponse.json({
      success: true,
      statusCode: 200,
      message:
        action === "submit"
          ? "Your application has been submitted successfully."
          : "Draft saved successfully.",
      data: {
        vendorId,
        draft: snapshot,
        applicationStatus: snapshot.applicationStatus,
      },
    });
  } catch (err: any) {
    console.error("[VENDOR_REGISTRATION_POST]", err);
    return NextResponse.json(
      { success: false, statusCode: 500, error: { code: "SERVER_ERROR", message: err?.message || "Failed to save registration." } },
      { status: 500 }
    );
  }
}
