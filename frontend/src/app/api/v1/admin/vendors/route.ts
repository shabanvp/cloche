import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/rbac";
import { supabaseFetch } from "@/lib/supabase";
import { deliverVendorApprovalNotification } from "@/lib/officialNotifications";

type VendorProfile = {
  business_name?: string;
  city?: string;
  state?: string;
  starting_price?: number;
  about?: string;
  tagline?: string;
};

type VendorUser = {
  id?: string;
  email?: string;
  full_name?: string;
  phone?: string;
};

type VendorCategory = {
  name?: string;
  slug?: string;
};

type AdminVendorRow = {
  id: string;
  user_id?: string;
  vendor_code?: string;
  status?: string;
  publication_status?: string;
  onboarding_stage?: string;
  is_verified?: boolean;
  is_kyc_verified?: boolean;
  created_at?: string;
  vendor_profiles?: VendorProfile | VendorProfile[];
  users?: VendorUser;
  vendor_categories?: VendorCategory;
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected server error";
}

export async function GET(req: Request) {
  const startTime = Date.now();
  try {
    const { response } = requireAuth(req, ["admin", "super_admin"]);
    if (response) return response;

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get("status") || "pending").toLowerCase();
    const limit = Number(searchParams.get("limit") || 100);

    const statusFilter = status === "all" ? "" : `status=eq.${encodeURIComponent(status)}&`;
    const endpoint = `vendors?${statusFilter}deleted_at=is.null&select=*,users(id,email,full_name,phone),vendor_profiles(business_name,city,state,starting_price,about,tagline),vendor_categories(name,slug)&order=created_at.desc&limit=${limit}`;

    const res = await supabaseFetch<AdminVendorRow[]>(endpoint);
    console.log(`[DB:FETCH] admin_vendors status=${status} rows=${Array.isArray(res.data) ? res.data.length : 0} ms=${Date.now() - startTime}`);

    if (res.error || !Array.isArray(res.data)) {
      return NextResponse.json(
        { success: true, statusCode: 200, data: [] },
        { status: 200 }
      );
    }

    const applications = res.data.map((v) => {
      // PostgREST returns a to-one embedded relation as an object in some
      // deployments and as a single-item array in others. Both forms refer to
      // the same canonical, editable vendor_profiles.business_name field.
      const profile = Array.isArray(v.vendor_profiles)
        ? (v.vendor_profiles[0] || {})
        : (v.vendor_profiles || {});
      const userObj = v.users || {};

      return {
        id: v.id,
        userId: v.user_id || userObj.id || null,
        vendorCode: v.vendor_code,
        boutique: profile.business_name || "Vendor Partner",
        ownerName: userObj.full_name || "N/A",
        email: userObj.email || "",
        phone: userObj.phone || "",
        origin: [profile.city, profile.state].filter(Boolean).join(", ") || "Kerala",
        city: profile.city || "",
        state: profile.state || "",
        category: v.vendor_categories?.name || "Vendor",
        categorySlug: v.vendor_categories?.slug || "",
        startingPrice: profile.starting_price ?? null,
        about: profile.about || profile.tagline || "",
        date: v.created_at ? new Date(v.created_at).toLocaleDateString("en-IN") : new Date().toLocaleDateString("en-IN"),
        createdAt: v.created_at || null,
        status: v.status,
        publicationStatus: v.publication_status,
        onboardingStage: v.onboarding_stage || null,
        isVerified: Boolean(v.is_verified),
        isKycVerified: Boolean(v.is_kyc_verified),
      };
    });

    return NextResponse.json(
      {
        success: true,
        statusCode: 200,
        data: applications,
      },
      { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: unknown) {
    console.error("[ADMIN_VENDORS_API] Error:", err);
    return NextResponse.json(
      { success: false, statusCode: 500, error: { code: "SERVER_ERROR", message: getErrorMessage(err) } },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const startTime = Date.now();
  try {
    const { user, response } = requireAuth(req, ["admin", "super_admin"]);
    if (response) return response;

    const body: { vendorId?: string; action?: "approve" | "reject" | "suspend"; reason?: string } = await req.json();
    const { vendorId, action, reason } = body;

    if (!vendorId || !action || !["approve", "reject", "suspend"].includes(action)) {
      return NextResponse.json(
        { success: false, statusCode: 400, error: { code: "VALIDATION_ERROR", message: "Valid vendorId and action (approve, reject, suspend) required." } },
        { status: 400 }
      );
    }

    const newStatus = action === "approve" ? "active" : action === "reject" ? "rejected" : "suspended";
    const newPubStatus = action === "approve" ? "published" : "draft";
    const nowIso = new Date().toISOString();

    const patchPayload: Record<string, any> = {
      status: newStatus,
      publication_status: newPubStatus,
      updated_at: nowIso,
    };
    if (action === "approve") {
      patchPayload.is_verified = true;
      patchPayload.is_kyc_verified = true;
    }

    const patchRes = await supabaseFetch(`vendors?id=eq.${encodeURIComponent(vendorId)}`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(patchPayload),
    });

    if (patchRes.error) {
      throw patchRes.error;
    }

    const updatedVendors = Array.isArray(patchRes.data) ? patchRes.data : [];
    if (updatedVendors.length !== 1) {
      return NextResponse.json(
        { success: false, statusCode: 404, error: { code: "VENDOR_NOT_FOUND", message: "Vendor application was not found." } },
        { status: 404 }
      );
    }

    const updatedVendor = updatedVendors[0];
    console.log(`[DB:PATCH] table=vendors id=${vendorId} status=${newStatus} by=${user?.userId} ms=${Date.now() - startTime}`);

    // Sync document verification status cleanly on approve/reject
    if (action === "approve" || action === "reject") {
      await supabaseFetch(`vendor_documents?vendor_id=eq.${encodeURIComponent(vendorId)}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: action === "approve" ? "verified" : "rejected",
          updated_at: nowIso,
        }),
      }).catch(() => null);
    }

    // Deliver official idempotent CLOCHE approval notification ONLY after successful approval
    let notificationResult: Awaited<ReturnType<typeof deliverVendorApprovalNotification>> | null = null;
    if (action === "approve") {
      notificationResult = await deliverVendorApprovalNotification({
        vendorId,
        userId: updatedVendor?.user_id ? String(updatedVendor.user_id) : null,
        approvedByUserId: user?.userId || null,
        approvedByName: user?.fullName || "CLOCHE Team",
      }).catch((notifErr) => {
        console.error("[ADMIN_VENDORS_PATCH_API] Official notification error:", notifErr);
        return null;
      });
    }

    // Log admin action to admin_logs table
    if (user?.userId) {
      await supabaseFetch(`admin_logs`, {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          admin_user_id: user.userId,
          action: `vendor_${action}`,
          target_type: "vendor",
          target_id: vendorId,
          details: { status: newStatus, reason: reason || null },
        }),
      }).catch(() => null);
    }

    return NextResponse.json(
      {
        success: true,
        statusCode: 200,
        message: `Vendor application ${action}d successfully.`,
        data: updatedVendor,
        notification: notificationResult,
      },
      { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: unknown) {
    console.error("[ADMIN_VENDORS_PATCH_API] Error:", err);
    return NextResponse.json(
      { success: false, statusCode: 500, error: { code: "SERVER_ERROR", message: getErrorMessage(err) } },
      { status: 500 }
    );
  }
}
