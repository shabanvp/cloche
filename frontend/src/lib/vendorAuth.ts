import { NextResponse } from "next/server";
import { verifyJwtToken } from "./auth";
import { getAuthenticatedUser, type AuthenticatedUser } from "./rbac";
import { getSupabaseConfig, supabaseFetch } from "./supabase";

export type VendorAuthResult =
  | { user: AuthenticatedUser; vendorId: string; response: null }
  | { user: null; vendorId: null; response: NextResponse };

export function extractSupabaseBearerToken(req: Request): string | undefined {
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return undefined;
  const token = authHeader.slice(7).trim();
  if (!token || verifyJwtToken(token)) return undefined;
  const parts = token.split(".");
  if (parts.length !== 3) return undefined;
  try {
    const payload = JSON.parse(Buffer.from(parts[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
    if (payload?.sub && (payload?.aud === "authenticated" || String(payload?.iss || "").includes("supabase"))) {
      return token;
    }
  } catch {}
  return undefined;
}

async function verifySupabaseBearerUser(sbToken: string): Promise<AuthenticatedUser | null> {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return null;
  try {
    const res = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${sbToken}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const sbUser = await res.json().catch(() => null);
    if (!sbUser?.id) return null;
    const now = Math.floor(Date.now() / 1000);
    return {
      userId: String(sbUser.id),
      id: String(sbUser.id),
      email: String(sbUser.email || ""),
      fullName: String(sbUser.user_metadata?.full_name || sbUser.email || "Vendor"),
      roles: [String(sbUser.user_metadata?.role || "vendor")],
      iat: now,
      exp: now + 3600,
    };
  } catch {
    return null;
  }
}

function authError(status: number, code: string, message: string) {
  return NextResponse.json(
    { success: false, statusCode: status, error: { code, message } },
    { status }
  );
}

export async function requireAuthenticatedVendor(req: Request): Promise<VendorAuthResult> {
  const sbToken = extractSupabaseBearerToken(req);
  let user = getAuthenticatedUser(req as any);
  if (!user && sbToken) {
    user = await verifySupabaseBearerUser(sbToken);
  }
  if (!user) {
    console.warn("[VendorAuth] Unauthorized request: missing or invalid authentication token.");
    return {
      user: null,
      vendorId: null,
      response: authError(401, "UNAUTHORIZED", "Vendor authentication required."),
    };
  }

  const userId = user.userId || user.id;
  const email = (user.email || "").trim().toLowerCase();

  console.log(`[VendorAuth] Resolving vendor identity: userId=${userId}, email=${email}`);

  const pickBestVendorId = (rows: any[] | null | undefined): string | null => {
    const list = (Array.isArray(rows) ? rows : []).filter((r) => r && r.id && !r.deleted_at);
    if (list.length === 0) return null;
    const score = (v: any) =>
      (v.publication_status === "published" ? 8 : 0) +
      (v.status === "active" ? 4 : 0) +
      (v.category_id ? 2 : 0);
    return [...list].sort((a, b) => score(b) - score(a))[0]?.id || null;
  };

  const vendorSelectFields = "id,status,publication_status,category_id,deleted_at";

  // 1. Query vendors by user_id or id (prefer active/published/categorized record over abandoned drafts)
  const filter = `or=(user_id.eq.${encodeURIComponent(userId)},id.eq.${encodeURIComponent(userId)})`;
  let vendorRes = await supabaseFetch<any[]>(
    `vendors?${filter}&deleted_at=is.null&select=${vendorSelectFields}&limit=10`,
    {},
    sbToken
  );

  // 2. Fallback: resolve public.users by id, supabase_user_id, or email -> vendors.user_id / supabase_user_id
  if (!vendorRes.error && !pickBestVendorId(vendorRes.data)) {
    const userFilter = email
      ? `or=(id.eq.${encodeURIComponent(userId)},supabase_user_id.eq.${encodeURIComponent(userId)},email.ilike.${encodeURIComponent(email)})`
      : `or=(id.eq.${encodeURIComponent(userId)},supabase_user_id.eq.${encodeURIComponent(userId)})`;
    const userRes = await supabaseFetch<any[]>(
      `users?${userFilter}&select=id,supabase_user_id&limit=10`,
      {},
      sbToken
    );

    if (userRes.error) {
      vendorRes = { data: null, error: userRes.error };
    } else if (Array.isArray(userRes.data) && userRes.data.length > 0) {
      const candidateIds = userRes.data
        .flatMap((u: any) => [u?.id, u?.supabase_user_id])
        .filter((id: any, idx: number, arr: any[]) => Boolean(id) && arr.indexOf(id) === idx);
      if (candidateIds.length > 0) {
        vendorRes = await supabaseFetch<any[]>(
          `vendors?user_id=in.(${candidateIds.map((id: string) => encodeURIComponent(id)).join(",")})&deleted_at=is.null&select=${vendorSelectFields}&limit=10`,
          {},
          sbToken
        );
      }
    }
  }

  // 3. Secondary fallback: check vendor_contacts email -> vendor_id
  if (!vendorRes.error && !pickBestVendorId(vendorRes.data) && email) {
    const contactRes = await supabaseFetch<any[]>(
      `vendor_contacts?email=ilike.${encodeURIComponent(email)}&select=vendor_id&limit=10`,
      {},
      sbToken
    );
    if (contactRes.error) {
      vendorRes = { data: null, error: contactRes.error };
    } else if (Array.isArray(contactRes.data) && contactRes.data.length > 0) {
      const cVendorIds = contactRes.data
        .map((c: any) => c?.vendor_id)
        .filter((id: any, idx: number, arr: any[]) => Boolean(id) && arr.indexOf(id) === idx);
      if (cVendorIds.length > 0) {
        vendorRes = await supabaseFetch<any[]>(
          `vendors?id=in.(${cVendorIds.map((id: string) => encodeURIComponent(id)).join(",")})&deleted_at=is.null&select=${vendorSelectFields}&limit=10`,
          {},
          sbToken
        );
      }
    }
  }

  if (vendorRes.error) {
    console.error("[VendorAuth] Supabase query exception:", vendorRes.error);
    return {
      user: null,
      vendorId: null,
      response: authError(503, "VENDOR_LOOKUP_FAILED", vendorRes.error.message),
    };
  }

  const resolvedVendorId = pickBestVendorId(vendorRes.data);
  if (!resolvedVendorId) {
    console.warn(`[VendorAuth] No vendor record found for user_id=${userId}, email=${email}`);
    return {
      user: null,
      vendorId: null,
      response: authError(404, "VENDOR_NOT_FOUND", "No vendor record found for this account."),
    };
  }

  const vendorId = resolvedVendorId;
  console.log(`[VendorAuth] Successfully authenticated vendor: userId=${userId}, vendorId=${vendorId}`);

  return {
    user,
    vendorId,
    response: null,
  };
}

export async function vendorOwnsRecord(table: string, id: string, vendorId: string) {
  if (!id || !vendorId) return false;

  const res = await supabaseFetch(
    `${table}?id=eq.${encodeURIComponent(id)}&vendor_id=eq.${encodeURIComponent(vendorId)}&select=id`
  );

  return !res.error && Array.isArray(res.data) && res.data.length > 0;
}

export async function vendorOwnsLead(leadId: string, vendorId: string) {
  return vendorOwnsRecord("leads", leadId, vendorId);
}
