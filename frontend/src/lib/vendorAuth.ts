import { NextResponse } from "next/server";
import { verifyJwtToken } from "./auth";
import { DB_CATEGORY_UUID_MAP, normalizeCategory, type CategorySlug } from "./categories";
import { getAuthenticatedUser, type AuthenticatedUser } from "./rbac";
import { getSupabaseConfig, supabaseFetch } from "./supabase";

export type VendorAuthResult =
  | { user: AuthenticatedUser; vendorId: string; response: null }
  | { user: null; vendorId: null; response: NextResponse };

export const VENDOR_DASHBOARD_ROUTES: Partial<Record<CategorySlug, string>> = {
  photographers: "/vendor/dashboard",
  mehendi: "/vendor/dashboard",
  makeup: "/vendor/dashboard",
  venues: "/vendor/dashboard",
  caterers: "/vendor/dashboard",
  "decor-planning": "/vendor/dashboard",
  "wedding-planners": "/vendor/dashboard",
  "flower-decoration": "/vendor/dashboard",
  jewellery: "/vendor/dashboard",
  "invitation-designers": "/vendor/dashboard",
  "bridal-studio": "/vendor/dashboard",
  "groom-studio": "/vendor/dashboard",
  "wedding-studio": "/vendor/dashboard",
  videographers: "/vendor/dashboard",
  "rental-services": "/vendor/dashboard",
  "cakes-desserts": "/vendor/dashboard",
  entertainment: "/vendor/dashboard",
  choreographers: "/vendor/dashboard",
  "car-rentals": "/vendor/dashboard",
  "wedding-gifts": "/vendor/dashboard",
  honeymoon: "/vendor/dashboard",
};

export interface ResolvedVendorCategory {
  categoryId: string | null;
  categorySlug: string | null;
  categoryName: string | null;
  dashboardRoute: string | null;
}

export function normalizePhoneDigits10(val: unknown): string {
  const digits = String(val || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function pickPreferredVendorRow(rows: any[] | null | undefined): any | null {
  const activeRows = (Array.isArray(rows) ? rows : []).filter((v) => v && v.id && !v.deleted_at);
  if (activeRows.length === 0) return null;
  const score = (v: any) =>
    (v.publication_status === "published" ? 8 : 0) +
    (v.status === "active" ? 4 : 0) +
    (v.category_id ? 2 : 0) +
    (v.onboarding_stage === "completed" ? 1 : 0);
  return [...activeRows].sort((a, b) => score(b) - score(a))[0] || null;
}

export function resolveVendorCategoryAndDashboard(vendorRow: any): ResolvedVendorCategory {
  if (!vendorRow) {
    return { categoryId: null, categorySlug: null, categoryName: null, dashboardRoute: null };
  }
  const vcJoined = Array.isArray(vendorRow.vendor_categories)
    ? vendorRow.vendor_categories[0]
    : (typeof vendorRow.vendor_categories === "object" && vendorRow.vendor_categories !== null
      ? vendorRow.vendor_categories
      : null);
  const vcAlt = Array.isArray(vendorRow.category)
    ? vendorRow.category[0]
    : (typeof vendorRow.category === "object" && vendorRow.category !== null
      ? vendorRow.category
      : null);
  const vc = (vcJoined && (vcJoined.slug || vcJoined.name || vcJoined.id)) ? vcJoined : vcAlt;
  const categoryId = (vc?.id || vendorRow.category_id || null) ? String(vc?.id || vendorRow.category_id) : null;

  const rawSlug = String(vc?.slug || vendorRow.category_slug || vendorRow.category_key || "").trim();
  const rawName = String(vc?.name || vendorRow.category_name || (typeof vendorRow.category === "string" ? vendorRow.category : "")).trim();

  const uuidSlug = categoryId ? DB_CATEGORY_UUID_MAP[categoryId] : undefined;
  const norm =
    (uuidSlug ? normalizeCategory(uuidSlug) : null) ||
    normalizeCategory(rawSlug) ||
    normalizeCategory(rawName);

  const canonicalSlug = norm?.slug || (rawSlug ? rawSlug.toLowerCase() : (rawName ? rawName.toLowerCase() : null));
  const categoryName = rawName || norm?.title || null;
  const dashboardRoute = (norm?.slug && VENDOR_DASHBOARD_ROUTES[norm.slug])
    ? VENDOR_DASHBOARD_ROUTES[norm.slug]!
    : (canonicalSlug ? "/vendor/dashboard" : null);

  return {
    categoryId,
    categorySlug: canonicalSlug,
    categoryName,
    dashboardRoute,
  };
}

export interface ResolveVendorProfileParams {
  userIds?: Array<string | null | undefined>;
  emails?: Array<string | null | undefined>;
  phones?: Array<string | null | undefined>;
  sbToken?: string;
  select?: string;
  initialVendors?: any[];
}

export interface ResolveVendorProfileResult {
  vendor: any | null;
  resolvedCategory: ResolvedVendorCategory;
  matchedUserIds: string[];
  error: Error | null;
}

const DEFAULT_VENDOR_SELECT =
  "id,user_id,vendor_code,status,publication_status,category_id,onboarding_stage,deleted_at,vendor_categories(id,slug,name),vendor_profiles(business_name,slug,city,state)";

function uniqNonEmpty(values: Array<string | null | undefined>): string[] {
  const out: string[] = [];
  for (const val of values) {
    const trimmed = String(val || "").trim();
    if (trimmed && !out.includes(trimmed)) out.push(trimmed);
  }
  return out;
}

/**
 * Universal account-to-vendor identity resolver shared by login and dashboard endpoints.
 * Resolves: authenticated identifiers -> application users -> owned vendor record -> saved category & dashboard.
 */
export async function resolveAccountVendorProfile(
  params: ResolveVendorProfileParams
): Promise<ResolveVendorProfileResult> {
  const selectFields = params.select || DEFAULT_VENDOR_SELECT;
  const candidateUserIds = uniqNonEmpty(params.userIds || []);
  const candidateEmails = uniqNonEmpty((params.emails || []).map((e) => (e || "").trim().toLowerCase())).filter((e) => e.includes("@"));
  const candidatePhones = uniqNonEmpty((params.phones || []).map((p) => normalizePhoneDigits10(p))).filter((p) => p.length >= 10);

  let bestVendor = pickPreferredVendorRow(params.initialVendors);
  let lastError: Error | null = null;

  // Step 1: Query vendors directly by any candidate user_id or vendor id
  if ((!bestVendor || !bestVendor.category_id) && candidateUserIds.length > 0) {
    const idList = candidateUserIds.map((id) => encodeURIComponent(id)).join(",");
    const directRes = await supabaseFetch<any[]>(
      `vendors?or=(user_id.in.(${idList}),id.in.(${idList}))&deleted_at=is.null&select=${selectFields}&limit=20`,
      {},
      params.sbToken
    );
    if (directRes.error) {
      lastError = directRes.error;
    } else {
      const picked = pickPreferredVendorRow(directRes.data);
      if (picked && (!bestVendor || picked.category_id)) {
        bestVendor = picked;
      }
    }
  }

  // Step 2: Resolve all matching application users (id, supabase_user_id, email, phone) -> owned vendors
  if (!lastError && (!bestVendor || !bestVendor.category_id)) {
    const userOrParts: string[] = [];
    if (candidateUserIds.length > 0) {
      const idList = candidateUserIds.map((id) => encodeURIComponent(id)).join(",");
      userOrParts.push(`id.in.(${idList})`, `supabase_user_id.in.(${idList})`);
    }
    for (const email of candidateEmails) {
      userOrParts.push(`email.ilike.${encodeURIComponent(email)}`);
    }
    for (const d10 of candidatePhones) {
      userOrParts.push(`phone.ilike.%25${d10.slice(-5)}%25`);
    }

    if (userOrParts.length > 0) {
      const userRes = await supabaseFetch<any[]>(
        `users?or=(${userOrParts.join(",")})&select=id,supabase_user_id,email,phone&limit=20`,
        {},
        params.sbToken
      );
      if (userRes.error) {
        lastError = userRes.error;
      } else if (Array.isArray(userRes.data) && userRes.data.length > 0) {
        for (const u of userRes.data) {
          const uPhone = normalizePhoneDigits10(u?.phone);
          if (uPhone && candidatePhones.length > 0 && !candidatePhones.includes(uPhone) && candidateUserIds.indexOf(String(u?.id || "")) === -1 && (!u?.email || !candidateEmails.includes(String(u.email).toLowerCase()))) {
            continue;
          }
          if (u?.id && !candidateUserIds.includes(String(u.id))) candidateUserIds.push(String(u.id));
          if (u?.supabase_user_id && !candidateUserIds.includes(String(u.supabase_user_id))) candidateUserIds.push(String(u.supabase_user_id));
          if (u?.email) {
            const em = String(u.email).trim().toLowerCase();
            if (em.includes("@") && !candidateEmails.includes(em)) candidateEmails.push(em);
          }
          if (uPhone.length >= 10 && !candidatePhones.includes(uPhone)) candidatePhones.push(uPhone);
        }

        if (candidateUserIds.length > 0) {
          const allIdList = candidateUserIds.map((id) => encodeURIComponent(id)).join(",");
          const byUsersRes = await supabaseFetch<any[]>(
            `vendors?user_id=in.(${allIdList})&deleted_at=is.null&select=${selectFields}&limit=20`,
            {},
            params.sbToken
          );
          if (byUsersRes.error) {
            lastError = byUsersRes.error;
          } else {
            const picked = pickPreferredVendorRow(byUsersRes.data);
            if (picked && (!bestVendor || picked.category_id)) {
              bestVendor = picked;
            }
          }
        }
      }
    }
  }

  // Step 3: Secondary lookup via vendor_contacts email or normalized phone -> vendor_id
  if (!lastError && (!bestVendor || !bestVendor.category_id) && (candidateEmails.length > 0 || candidatePhones.length > 0)) {
    const contactOrParts: string[] = [];
    for (const email of candidateEmails) {
      contactOrParts.push(`email.ilike.${encodeURIComponent(email)}`);
    }
    for (const d10 of candidatePhones) {
      contactOrParts.push(`phone.ilike.%25${d10.slice(-5)}%25`);
    }

    if (contactOrParts.length > 0) {
      const contactRes = await supabaseFetch<any[]>(
        `vendor_contacts?or=(${contactOrParts.join(",")})&select=vendor_id,email,phone&limit=20`,
        {},
        params.sbToken
      );
      if (contactRes.error) {
        lastError = contactRes.error;
      } else if (Array.isArray(contactRes.data) && contactRes.data.length > 0) {
        const matchedVendorIds = uniqNonEmpty(
          contactRes.data
            .filter((c: any) => {
              const cEmail = String(c?.email || "").trim().toLowerCase();
              const cPhone = normalizePhoneDigits10(c?.phone);
              return (
                (cEmail && candidateEmails.includes(cEmail)) ||
                (cPhone && candidatePhones.includes(cPhone))
              );
            })
            .map((c: any) => c?.vendor_id)
        );
        if (matchedVendorIds.length > 0) {
          const vByContactRes = await supabaseFetch<any[]>(
            `vendors?id=in.(${matchedVendorIds.map((id) => encodeURIComponent(id)).join(",")})&deleted_at=is.null&select=${selectFields}&limit=20`,
            {},
            params.sbToken
          );
          if (vByContactRes.error) {
            lastError = vByContactRes.error;
          } else if (Array.isArray(vByContactRes.data) && vByContactRes.data.length > 0) {
            const unverifiedOwnerIds = uniqNonEmpty(
              vByContactRes.data
                .map((v: any) => v?.user_id)
                .filter((id: any) => id && !candidateUserIds.includes(String(id)))
            );
            if (unverifiedOwnerIds.length > 0) {
              const ownerRes = await supabaseFetch<any[]>(
                `users?id=in.(${unverifiedOwnerIds.map((id) => encodeURIComponent(id)).join(",")})&select=id,supabase_user_id,email,phone&limit=20`,
                {},
                params.sbToken
              );
              if (ownerRes.error) {
                lastError = ownerRes.error;
              } else if (Array.isArray(ownerRes.data)) {
                for (const owner of ownerRes.data) {
                  const oId = owner?.id ? String(owner.id) : "";
                  const oSupaId = owner?.supabase_user_id ? String(owner.supabase_user_id) : "";
                  const oEmail = String(owner?.email || "").trim().toLowerCase();
                  const oPhone = normalizePhoneDigits10(owner?.phone);
                  const sharesIdentity =
                    (oSupaId && candidateUserIds.includes(oSupaId)) ||
                    (oEmail && candidateEmails.includes(oEmail)) ||
                    (oPhone && candidatePhones.includes(oPhone));
                  if (sharesIdentity && oId && !candidateUserIds.includes(oId)) {
                    candidateUserIds.push(oId);
                  }
                }
              }
            }

            const ownedContactVendors = vByContactRes.data.filter(
              (v: any) => !v?.user_id || candidateUserIds.includes(String(v.user_id))
            );
            const picked = pickPreferredVendorRow(ownedContactVendors);
            if (picked && (!bestVendor || picked.category_id)) {
              bestVendor = picked;
            }
          }
        }
      }
    }
  }

  // Step 4: Hydrate missing category join from vendor_categories table if category_id exists
  if (bestVendor && bestVendor.category_id && !bestVendor.vendor_categories?.slug && !bestVendor.vendor_categories?.name) {
    const catRes = await supabaseFetch<any[]>(
      `vendor_categories?id=eq.${encodeURIComponent(String(bestVendor.category_id))}&select=id,slug,name&limit=1`,
      {},
      params.sbToken
    );
    if (!catRes.error && Array.isArray(catRes.data) && catRes.data[0]) {
      bestVendor = { ...bestVendor, vendor_categories: catRes.data[0] };
    }
  }

  return {
    vendor: bestVendor || null,
    resolvedCategory: resolveVendorCategoryAndDashboard(bestVendor),
    matchedUserIds: candidateUserIds,
    error: bestVendor ? null : lastError,
  };
}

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

  const resolved = await resolveAccountVendorProfile({
    userIds: [userId, user.id],
    emails: [email],
    sbToken,
    select: "id,user_id,status,publication_status,category_id,deleted_at",
  });

  if (resolved.error) {
    console.error("[VendorAuth] Supabase query exception:", resolved.error);
    return {
      user: null,
      vendorId: null,
      response: authError(503, "VENDOR_LOOKUP_FAILED", resolved.error.message),
    };
  }

  if (!resolved.vendor?.id) {
    console.warn(`[VendorAuth] No vendor record found for user_id=${userId}, email=${email}`);
    return {
      user: null,
      vendorId: null,
      response: authError(404, "VENDOR_NOT_FOUND", "No vendor record found for this account."),
    };
  }

  const vendorId = String(resolved.vendor.id);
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
