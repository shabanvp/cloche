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
  STEP1_CATEGORIES,
  type RegistrationStepNumber,
  type VendorRegistrationDraft,
} from "@/lib/vendorRegistrationConfig";

export const runtime = "nodejs";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

async function ensureMediaRecord(
  vendorId: string,
  userId: string | null,
  urlStr: string,
  mediaType: "image" | "document",
  name: string,
  bucketName: string,
  sbToken?: string
): Promise<string | null> {
  if (!urlStr) return null;
  const existing = await restFetch(
    `media?vendor_id=eq.${encodeURIComponent(vendorId)}&cdn_url=eq.${encodeURIComponent(urlStr)}&select=id&limit=1`,
    {},
    sbToken
  );
  if (existing.ok && Array.isArray(existing.data) && existing.data[0]?.id) {
    return String(existing.data[0].id);
  }
  const safePath = `cloche/vendors/${mediaType === "document" ? "docs" : "gallery"}/${vendorId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const payload: Record<string, any> = {
    vendor_id: vendorId,
    media_type: mediaType,
    bucket_name: bucketName,
    file_path: safePath,
    original_name: name || (mediaType === "document" ? "document.pdf" : "photo.jpg"),
    mime_type: mediaType === "document" ? "application/pdf" : "image/jpeg",
    file_size_bytes: 1024,
    cdn_url: urlStr,
  };
  if (userId && UUID_REGEX.test(userId)) payload.user_id = userId;
  const created = await restFetch(
    "media",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify(payload),
    },
    sbToken
  );
  if (created.ok && Array.isArray(created.data) && created.data[0]?.id) {
    return String(created.data[0].id);
  }
  return null;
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

    const galleryList = Array.isArray(galleryRes.data) && galleryRes.data.length > 0
      ? galleryRes.data
        .filter((g: any) => !g.is_cover && (g.media?.cdn_url || g.media?.file_path))
        .map((g: any) => ({
          id: String(g.media_id || g.id),
          url: String(g.media?.cdn_url || g.media?.file_path),
          name: g.media?.original_name || g.caption || "Portfolio Photo",
        }))
      : Array.isArray(savedWizard?.galleryPhotos)
        ? savedWizard.galleryPhotos
        : [];

    const pkgList = Array.isArray(packagesRes.data) && packagesRes.data.length > 0
      ? packagesRes.data.map((p: any) => ({
        id: String(p.id),
        name: String(p.name || ""),
        price: p.price !== undefined && p.price !== null ? String(Math.round(Number(p.price))) : "",
        description: String(p.description || ""),
        inclusions: Array.isArray(p.features) ? p.features.map(String) : [],
        isPopular: Boolean(p.is_popular),
        previewImage: "",
      }))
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

    // 1. Resolve application user & any existing vendor
    const resolved = await resolveAccountVendorProfile({
      userIds: [auth.userId, auth.id],
      emails: [auth.email],
      sbToken,
    });

    let appUserId = resolved.matchedUserIds[0] || auth.userId;
    const userCheck = await restFetch(
      `users?or=(id.eq.${encodeURIComponent(auth.userId)},email.ilike.${encodeURIComponent(auth.email)})&select=id,email&limit=1`,
      {},
      sbToken
    );
    if (userCheck.ok && Array.isArray(userCheck.data) && userCheck.data[0]?.id) {
      appUserId = String(userCheck.data[0].id);
    } else if (userCheck.ok) {
      // Ensure user row exists if token came from fallback flow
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
      resolved.vendor?.publication_status === "under_review" &&
      resolved.vendor?.onboarding_stage === "submitted_for_review"
    ) {
      return NextResponse.json({
        success: true,
        statusCode: 200,
        message: "Your application is already submitted and pending approval.",
        data: {
          vendorId: resolved.vendor.id,
          applicationStatus: "pending_approval",
        },
      });
    }

    const catDef = getCategoryCardByKey(draft.categoryKey) || STEP1_CATEGORIES[1];
    const stepNum = Math.min(7, Math.max(1, Number(draft.currentStep) || 1));
    const completionPct = action === "submit" ? 100 : Math.min(95, Math.round((stepNum / 7) * 95));
    const targetOnboardingStage = action === "submit" ? "submitted_for_review" : `wizard_step_${stepNum}`;
    const targetPubStatus = action === "submit" ? "under_review" : "draft";
    const targetStatus =
      resolved.vendor?.status === "active" && action !== "submit"
        ? "active"
        : "pending";

    let vendorId = resolved.vendor?.id ? String(resolved.vendor.id) : "";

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
      await restFetch(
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

    // Ensure the vendor role is linked in user_roles so existing customer accounts becoming vendors have full vendor access
    try {
      const roleLookup = await restFetch("roles?name=eq.vendor&select=id&limit=1", {}, sbToken);
      const vendorRoleId = Array.isArray(roleLookup.data) && roleLookup.data[0]?.id ? roleLookup.data[0].id : null;
      if (vendorRoleId) {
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
              role_id: vendorRoleId,
            }),
          },
          sbToken
        );
      }
    } catch (_) {}

    // 2. Cover media + vendor_profiles upsert
    let coverMediaId: string | null = null;
    if (draft.coverPhoto?.url) {
      coverMediaId = await ensureMediaRecord(
        vendorId,
        appUserId,
        draft.coverPhoto.url,
        "image",
        draft.coverPhoto.name || "cover.jpg",
        "cloudinary",
        sbToken
      );
    }

    const { city, state } = parseCityAndState(draft.location);
    const minPrice = computeMinStartingPrice(draft);

    const existingProf = await restFetch(
      `vendor_profiles?vendor_id=eq.${encodeURIComponent(vendorId)}&select=id,slug&limit=1`,
      {},
      sbToken
    );
    const existingSlug = Array.isArray(existingProf.data) && existingProf.data[0]?.slug
      ? String(existingProf.data[0].slug)
      : "";
    const baseName = String(draft.businessName || "").trim() || "Draft Studio";
    const slugSuffix = vendorId.slice(0, 8);
    const desiredSlug =
      existingSlug ||
      `${baseName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "vendor"}-${slugSuffix}`;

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

    if (Array.isArray(existingProf.data) && existingProf.data[0]?.id) {
      await restFetch(
        `vendor_profiles?vendor_id=eq.${encodeURIComponent(vendorId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(profilePayload),
        },
        sbToken
      );
    } else {
      await restFetch(
        "vendor_profiles",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: vendorId, ...profilePayload }),
        },
        sbToken
      );
    }

    // Ensure vendor_contacts has the primary email
    if (auth.email) {
      const existingContact = await restFetch(
        `vendor_contacts?vendor_id=eq.${encodeURIComponent(vendorId)}&select=id&limit=1`,
        {},
        sbToken
      );
      if (Array.isArray(existingContact.data) && existingContact.data[0]?.id) {
        await restFetch(
          `vendor_contacts?id=eq.${encodeURIComponent(String(existingContact.data[0].id))}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: auth.email, is_primary: true }),
          },
          sbToken
        );
      } else {
        await restFetch(
          "vendor_contacts",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              vendor_id: vendorId,
              email: auth.email,
              is_primary: true,
            }),
          },
          sbToken
        );
      }
    }

    // 3. Sync vendor_services
    if (Array.isArray(draft.servicesOffered)) {
      const curServicesRes = await restFetch(
        `vendor_services?vendor_id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&select=id,name`,
        {},
        sbToken
      );
      const curServices = Array.isArray(curServicesRes.data) ? curServicesRes.data : [];
      const wantedNames = draft.servicesOffered.map((s) => String(s).trim()).filter(Boolean);

      for (const cs of curServices) {
        if (!wantedNames.includes(String(cs.name))) {
          await restFetch(
            `vendor_services?id=eq.${encodeURIComponent(String(cs.id))}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ deleted_at: new Date().toISOString(), is_active: false }),
            },
            sbToken
          );
        }
      }

      const existingNames = new Set(curServices.map((s: any) => String(s.name)));
      for (let i = 0; i < wantedNames.length; i++) {
        const svcName = wantedNames[i];
        if (!existingNames.has(svcName)) {
          await restFetch(
            "vendor_services",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                vendor_id: vendorId,
                category_id: catDef.dbCategoryId,
                name: svcName,
                base_price: minPrice || 0,
                pricing_type: "starting_from",
                status: targetPubStatus,
                is_active: true,
                sort_order: i,
              }),
            },
            sbToken
          );
        }
      }
    }

    // 4. Sync vendor_service_packages
    const syncedPackages = [...(draft.packages || [])];
    if (Array.isArray(draft.packages)) {
      const curPkgRes = await restFetch(
        `vendor_service_packages?vendor_id=eq.${encodeURIComponent(vendorId)}&deleted_at=is.null&select=id`,
        {},
        sbToken
      );
      const curPkgIds = new Set(
        Array.isArray(curPkgRes.data) ? curPkgRes.data.map((p: any) => String(p.id)) : []
      );
      const keptIds = new Set<string>();

      for (let i = 0; i < syncedPackages.length; i++) {
        const pkg = syncedPackages[i];
        const numericPrice = Number(String(pkg.price || "").replace(/[^\d.]/g, "")) || 0;
        const pkgPayload: Record<string, any> = {
          vendor_id: vendorId,
          category_id: catDef.dbCategoryId,
          name: String(pkg.name || "Package").trim(),
          description: String(pkg.description || "").trim() || null,
          price: numericPrice,
          features: Array.isArray(pkg.inclusions) ? pkg.inclusions.filter(Boolean) : [],
          is_popular: Boolean(pkg.isPopular),
          is_active: true,
          status: targetPubStatus,
          sort_order: i,
          updated_at: new Date().toISOString(),
        };

        if (pkg.id && UUID_REGEX.test(pkg.id) && curPkgIds.has(pkg.id)) {
          keptIds.add(pkg.id);
          await restFetch(
            `vendor_service_packages?id=eq.${encodeURIComponent(pkg.id)}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(pkgPayload),
            },
            sbToken
          );
        } else {
          const insPkg = await restFetch(
            "vendor_service_packages",
            {
              method: "POST",
              headers: { "Content-Type": "application/json", Prefer: "return=representation" },
              body: JSON.stringify(pkgPayload),
            },
            sbToken
          );
          if (insPkg.ok && Array.isArray(insPkg.data) && insPkg.data[0]?.id) {
            syncedPackages[i] = { ...pkg, id: String(insPkg.data[0].id) };
            keptIds.add(String(insPkg.data[0].id));
          }
        }
      }

      for (const oldId of curPkgIds) {
        if (!keptIds.has(oldId)) {
          await restFetch(
            `vendor_service_packages?id=eq.${encodeURIComponent(oldId)}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ deleted_at: new Date().toISOString(), is_active: false }),
            },
            sbToken
          );
        }
      }
    }

    // 5. Sync photographer_details if photographer
    if (catDef.key === "photographer") {
      const specLower = (draft.specialties || []).map((s) => s.toLowerCase());
      const svcLower = (draft.servicesOffered || []).map((s) => s.toLowerCase());
      const hasCandid = specLower.some((s) => s.includes("candid")) || svcLower.some((s) => s.includes("candid"));
      const hasCinematic = specLower.some((s) => s.includes("cinematic")) || svcLower.some((s) => s.includes("cinematic"));
      await restFetch(
        "photographer_details",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify({
            vendor_id: vendorId,
            candid_photography: hasCandid || true,
            cinematic_video: hasCinematic,
            updated_at: new Date().toISOString(),
          }),
        },
        sbToken
      ).catch(() => null);
    }

    // 6. Sync vendor_gallery & vendor_videos
    if (Array.isArray(draft.galleryPhotos)) {
      const curGalRes = await restFetch(
        `vendor_gallery?vendor_id=eq.${encodeURIComponent(vendorId)}&is_cover=eq.false&select=id,media(id,cdn_url)`,
        {},
        sbToken
      );
      const curGal = Array.isArray(curGalRes.data) ? curGalRes.data : [];
      const wantedUrls = draft.galleryPhotos.map((g) => g.url).filter(Boolean);
      const curUrls = new Map<string, string>();
      for (const row of curGal) {
        if (row.media?.cdn_url) curUrls.set(String(row.media.cdn_url), String(row.id));
      }
      for (const [u, galId] of curUrls.entries()) {
        if (!wantedUrls.includes(u)) {
          await restFetch(`vendor_gallery?id=eq.${encodeURIComponent(galId)}`, { method: "DELETE" }, sbToken);
        }
      }
      for (let i = 0; i < draft.galleryPhotos.length; i++) {
        const photo = draft.galleryPhotos[i];
        if (!photo?.url || curUrls.has(photo.url)) continue;
        const mId = await ensureMediaRecord(
          vendorId,
          appUserId,
          photo.url,
          "image",
          photo.name || `portfolio-${i + 1}.jpg`,
          "cloudinary",
          sbToken
        );
        if (mId) {
          await restFetch(
            "vendor_gallery",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                vendor_id: vendorId,
                media_id: mId,
                caption: photo.name || `Portfolio ${i + 1}`,
                is_cover: false,
                sort_order: i,
              }),
            },
            sbToken
          );
        }
      }
    }

    if (String(draft.videoLink || "").trim()) {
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
    }

    // 7. Sync private KYC verification documents (never exposed on public vendor profiles)
    const syncDoc = async (docItem: VendorRegistrationDraft["businessProof"], docType: "business_license" | "kyc") => {
      if (!docItem?.url) return;
      const mediaId = await ensureMediaRecord(
        vendorId,
        appUserId,
        docItem.url,
        "document",
        docItem.name,
        "partner-documents",
        sbToken
      );
      if (!mediaId) return;
      const existingDoc = await restFetch(
        `vendor_documents?vendor_id=eq.${encodeURIComponent(vendorId)}&document_type=eq.${encodeURIComponent(docType)}&select=id&limit=1`,
        {},
        sbToken
      );
      if (Array.isArray(existingDoc.data) && existingDoc.data[0]?.id) {
        await restFetch(
          `vendor_documents?id=eq.${encodeURIComponent(String(existingDoc.data[0].id))}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ media_id: mediaId, status: "pending", updated_at: new Date().toISOString() }),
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
    };

    await syncDoc(draft.businessProof, "business_license");
    await syncDoc(draft.ownerIdProof, "kyc");

    // 8. Persist complete extensible registration snapshot in category_extension_template
    const snapshot: VendorRegistrationDraft = {
      ...draft,
      vendorId,
      packages: syncedPackages,
      applicationStatus: action === "submit" ? "pending_approval" : "draft",
      currentStep: stepNum as RegistrationStepNumber,
    };

    await restFetch(
      "category_extension_template",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({
          vendor_id: vendorId,
          custom_attributes: {
            ...(draft.customAttributes || {}),
            registrationDraft: snapshot,
          },
          updated_at: new Date().toISOString(),
        }),
      },
      sbToken
    );

    // 9. Update or create vendor_profile_versions status
    const verCheck = await restFetch(
      `vendor_profile_versions?vendor_id=eq.${encodeURIComponent(vendorId)}&order=version_number.desc&limit=1&select=id`,
      {},
      sbToken
    );
    if (Array.isArray(verCheck.data) && verCheck.data[0]?.id) {
      await restFetch(
        `vendor_profile_versions?id=eq.${encodeURIComponent(String(verCheck.data[0].id))}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: targetPubStatus, updated_at: new Date().toISOString() }),
        },
        sbToken
      );
    } else {
      await restFetch(
        "vendor_profile_versions",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            vendor_id: vendorId,
            version_number: 1,
            status: targetPubStatus,
            change_summary: action === "submit" ? "Submitted registration for approval" : "Saved registration draft",
            created_by: appUserId,
          }),
        },
        sbToken
      );
    }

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
