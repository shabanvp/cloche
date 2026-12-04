import { NextResponse } from "next/server";
import {
  getSupabaseAuthHeaders,
  getSupabaseConfig,
  getSupabaseConfigError,
  getSupabasePrivilegedKeyCandidates,
  isInvalidApiKeyResponse,
  signInWithSupabaseAuth,
  supabaseFetch,
} from "@/lib/supabase";
import { AUTH_COOKIE_NAME, SESSION_EXPIRY_DAYS, signJwtToken, verifyPassword, hashPassword } from "@/lib/auth";

const USER_LOGIN_SELECT =
  "id,supabase_user_id,email,password_hash,full_name,name,phone,is_active,is_verified,vendors(id,vendor_code,status,publication_status,category_id,onboarding_stage,deleted_at,vendor_categories(id,slug,name),vendor_profiles(business_name,slug,city,state)),user_roles(roles(name))";

function pickPreferredVendorRow(rows: any[]): any | null {
  const activeRows = (Array.isArray(rows) ? rows : []).filter((v) => v && !v.deleted_at);
  if (activeRows.length === 0) return null;
  const score = (v: any) =>
    (v.publication_status === "published" ? 8 : 0) +
    (v.status === "active" ? 4 : 0) +
    (v.category_id ? 2 : 0) +
    (v.onboarding_stage === "completed" ? 1 : 0);
  return [...activeRows].sort((a, b) => score(b) - score(a))[0] || null;
}

function normalizePhoneDigits10(val: unknown): string {
  const d = String(val || "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : d;
}

function formatLoginVendor(raw: any): any | null {
  if (!raw || raw.deleted_at) return null;
  const vc = Array.isArray(raw.vendor_categories) ? raw.vendor_categories[0] : raw.vendor_categories;
  const vp = Array.isArray(raw.vendor_profiles) ? raw.vendor_profiles[0] : raw.vendor_profiles;
  return {
    id: raw.id,
    vendor_code: raw.vendor_code || null,
    status: raw.status || null,
    publication_status: raw.publication_status || null,
    category_id: raw.category_id || null,
    onboarding_stage: raw.onboarding_stage || null,
    category_slug: raw.category_slug || vc?.slug || null,
    category_name: raw.category_name || vc?.name || null,
    business_name: raw.business_name || vp?.business_name || null,
    slug: raw.slug || vp?.slug || null,
    city: raw.city || vp?.city || null,
    state: raw.state || vp?.state || null,
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password, role } = body;
    const requestedRole = (role || "customer").toString().toLowerCase();

    if (!email || !password) {
      return NextResponse.json(
        {
          success: false,
          statusCode: 400,
          error: { code: "VALIDATION_ERROR", message: "Email and password are required." },
        },
        { status: 400 }
      );
    }

    let cleanEmail = email.trim().toLowerCase();
    const rawIdentifier = email.trim();
    const { url, anonKey, serviceKey } = getSupabaseConfig();
    const privilegedCandidates = getSupabasePrivilegedKeyCandidates();
    const configError = getSupabaseConfigError({ anon: true });
    let activePrivilegedKey = serviceKey;

    if (!url || (privilegedCandidates.length === 0 && !anonKey)) {
      return NextResponse.json(
        { success: false, statusCode: 503, error: { code: "CONFIG_ERROR", message: configError || "Authentication service unavailable." } },
        { status: 503 }
      );
    }

    let customUser: any = null;
    let authResult: any = null;
    let userRoles: string[] = [];
    let isVendorAccount = false;
    let vendorRecord: any = null;
    let rpcVerifiedPassword = false;
    let rpcPasswordRejected = false;
    let rpcMissing = false;
    let serviceKeyRejected = privilegedCandidates.length === 0;
    let rpcAttempted = false;
    let vendorLookupFailed = false;
    let vendorLookupError: string | null = null;

    const tryDirectLoginRpc = async () => {
      if (rpcAttempted || !anonKey) return;
      rpcAttempted = true;
      const rpcRes = await fetch(`${url}/rest/v1/rpc/authenticate_account_direct`, {
        method: "POST",
        headers: getSupabaseAuthHeaders(anonKey, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          p_identifier: rawIdentifier,
          p_password: password,
        }),
        cache: "no-store",
      }).catch(() => null);

      if (!rpcRes) {
        vendorLookupFailed = true;
        vendorLookupError = vendorLookupError || "Database connection failed.";
        return;
      }

      if (rpcRes.ok) {
        const rpcData = await rpcRes.json().catch(() => null);
        if (rpcData?.found) {
          if (rpcData.password_valid && rpcData.user) {
            if (!customUser) customUser = rpcData.user;
            cleanEmail = (rpcData.user.email || cleanEmail).toLowerCase();
            rpcVerifiedPassword = true;
            if (Array.isArray(rpcData.roles)) {
              for (const r of rpcData.roles) {
                if (typeof r === "string" && r && !userRoles.includes(r)) {
                  userRoles.push(r);
                }
              }
            }
            if (rpcData.vendor && (!vendorRecord || (!vendorRecord.category_id && rpcData.vendor.category_id))) {
              vendorRecord = formatLoginVendor(rpcData.vendor) || rpcData.vendor;
              isVendorAccount = true;
              if (!userRoles.includes("vendor")) userRoles.push("vendor");
            }
          } else {
            rpcPasswordRejected = true;
          }
        }
      } else {
        const rpcErr = await rpcRes.json().catch(() => ({}));
        const rpcMsg = String(rpcErr?.message || "");
        if (rpcRes.status === 404 || rpcErr?.code === "PGRST202" || rpcMsg.includes("authenticate_account_direct")) {
          rpcMissing = true;
        } else {
          vendorLookupFailed = true;
          vendorLookupError = rpcMsg || `Authentication database error (${rpcRes.status}).`;
        }
      }
    };

    const fetchWithPrivilegedFallback = async (
      path: string,
      options: RequestInit = {}
    ): Promise<Response | null> => {
      if (privilegedCandidates.length === 0 || serviceKeyRejected) return null;
      const startIndex = activePrivilegedKey ? privilegedCandidates.indexOf(activePrivilegedKey) : 0;
      const orderedKeys = startIndex > 0
        ? [privilegedCandidates[startIndex], ...privilegedCandidates.filter((_, i) => i !== startIndex)]
        : privilegedCandidates;

      let lastRes: Response | null = null;
      for (const candidateKey of orderedKeys) {
        const extraHeaders = (options.headers as Record<string, string> | undefined) || {};
        const res = await fetch(`${url}/${path}`, {
          ...options,
          headers: getSupabaseAuthHeaders(candidateKey, extraHeaders),
          cache: options.cache || "no-store",
        }).catch(() => null);

        if (!res) {
          vendorLookupFailed = true;
          vendorLookupError = vendorLookupError || "Database connection failed.";
          return null;
        }
        lastRes = res;
        if (res.ok) {
          activePrivilegedKey = candidateKey;
          return res;
        }
        const bodyText = await res.clone().text().catch(() => "");
        if (isInvalidApiKeyResponse(res.status, bodyText) || res.status === 401 || res.status === 403) {
          continue;
        }
        if (res.status >= 500) {
          vendorLookupFailed = true;
          vendorLookupError = bodyText || "Database query failed.";
        }
        return res;
      }

      serviceKeyRejected = true;
      return lastRes;
    };

    // Handle mobile number format vs email format
    const isEmail = cleanEmail.includes("@");
    if (privilegedCandidates.length > 0 && !serviceKeyRejected) {
      if (!isEmail) {
        const digits = cleanEmail.replace(/\D/g, "").slice(-10);
        if (digits.length >= 10) {
          const tail5 = digits.slice(-5);
          const phoneRes = await fetchWithPrivilegedFallback(
            `rest/v1/users?or=(phone.ilike.%25${digits}%25,phone.ilike.%25${tail5}%25)&select=${USER_LOGIN_SELECT}&limit=10`
          );
          if (phoneRes && phoneRes.ok) {
            const pUsers = await phoneRes.json();
            const matched = (Array.isArray(pUsers) ? pUsers : []).filter(
              (u: any) => normalizePhoneDigits10(u?.phone) === digits
            );
            if (matched.length > 0) {
              customUser = matched.find((u: any) => Array.isArray(u.vendors) && u.vendors.some((v: any) => !v?.deleted_at)) || matched[0];
              cleanEmail = (customUser.email || "").toLowerCase();
            }
          }

          if (!customUser && !serviceKeyRejected) {
            const vcRes = await fetchWithPrivilegedFallback(
              `rest/v1/vendor_contacts?or=(phone.ilike.%25${digits}%25,phone.ilike.%25${tail5}%25)&select=email,phone,vendor_id&limit=10`
            );
            if (vcRes && vcRes.ok) {
              const vcList = await vcRes.json();
              const matchedVc = (Array.isArray(vcList) ? vcList : []).find(
                (c: any) => normalizePhoneDigits10(c?.phone) === digits && c?.email
              );
              if (matchedVc?.email) {
                cleanEmail = matchedVc.email.toLowerCase();
              }
            }
          }

          if (!customUser && !cleanEmail.includes("@")) {
            cleanEmail = `${digits}@partner.cloche.luxury`;
          }
        }
      }

      // 1. Query custom database users table by email (case-insensitive lookup)
      if (!customUser && cleanEmail.includes("@") && !serviceKeyRejected) {
        let userRes = await fetchWithPrivilegedFallback(
          `rest/v1/users?email=eq.${encodeURIComponent(cleanEmail)}&select=${USER_LOGIN_SELECT}&limit=5`
        );

        if (userRes && !userRes.ok && !serviceKeyRejected) {
          userRes = await fetchWithPrivilegedFallback(
            `rest/v1/users?email=ilike.${encodeURIComponent(cleanEmail)}&select=${USER_LOGIN_SELECT}&limit=5`
          );
        }

        if (userRes && userRes.ok) {
          const users = await userRes.json();
          if (Array.isArray(users) && users.length > 0) {
            customUser = users.find((u: any) => Array.isArray(u.vendors) && u.vendors.some((v: any) => !v?.deleted_at)) || users[0];
          }
        }
      }
    }

    if (serviceKeyRejected && anonKey) {
      await tryDirectLoginRpc();

      if (!isEmail && !customUser) {
        const digits = cleanEmail.replace(/\D/g, "").slice(-10);
        if (digits.length >= 10) {
          cleanEmail = `${digits}@partner.cloche.luxury`;
        }
      }
    }

    // 2. Parallel check against Supabase GoTrue Auth
    authResult = await signInWithSupabaseAuth(cleanEmail, password);

    // System admin fallback configuration
    const SYSTEM_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@cloche.com").trim().toLowerCase();
    const SYSTEM_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
    const rawAdminEmails = process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(",") : [];
    const ADMIN_EMAILS = [
      SYSTEM_ADMIN_EMAIL,
      (process.env.GMAIL_USER || "cloche.luxury@gmail.com").trim().toLowerCase(),
      ...rawAdminEmails.map((e) => e.trim().toLowerCase()),
    ].filter(Boolean);

    const isSystemAdminLogin = cleanEmail === SYSTEM_ADMIN_EMAIL && password === SYSTEM_ADMIN_PASSWORD;

    // Evaluate Password Authenticity
    let isPasswordValid = false;
    if (isSystemAdminLogin) {
      isPasswordValid = true;
      if (!customUser) {
        customUser = {
          id: "4c5fcac7-d7c1-4447-89d7-2b017c504847",
          email: SYSTEM_ADMIN_EMAIL,
          full_name: "Cloche Admin",
          name: "Cloche Admin",
          is_active: true,
          is_verified: true,
          vendors: [],
          user_roles: [{ roles: { name: "super_admin" } }, { roles: { name: "admin" } }],
        };
      }
    } else if (rpcVerifiedPassword) {
      isPasswordValid = true;
    } else if (customUser?.password_hash && verifyPassword(password, customUser.password_hash)) {
      isPasswordValid = true;

      // Sync Supabase Auth user password if out of sync
      if (authResult.error && !serviceKeyRejected && customUser.id) {
        await fetchWithPrivilegedFallback(`auth/v1/admin/users/${customUser.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: password, email_confirm: true }),
        });

        // Retry Supabase Auth login to obtain valid session tokens
        const retryAuth = await signInWithSupabaseAuth(cleanEmail, password);
        if (!retryAuth.error && retryAuth.user) {
          authResult = retryAuth;
        }
      }
    } else if (!authResult.error && authResult.user) {
      isPasswordValid = true;

      // Sync public.users password_hash if out of sync when a privileged key is valid
      if (!serviceKeyRejected) {
        const syncHash = hashPassword(password);
        await fetchWithPrivilegedFallback(`rest/v1/users?email=eq.${encodeURIComponent(cleanEmail)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password_hash: syncHash, is_active: true, is_verified: true }),
        });
      }
    }

    // SCENARIO 1: Account Not Found
    if (!isSystemAdminLogin && !customUser && !rpcPasswordRejected && (authResult.error || !authResult.user)) {
      if ((privilegedCandidates.length === 0 || serviceKeyRejected) && rpcMissing) {
        const serviceHint = getSupabaseConfigError({ serviceRole: true });
        return NextResponse.json(
          {
            success: false,
            statusCode: 503,
            error: {
              code: "CONFIG_ERROR",
              message: serviceHint || "Missing SUPABASE_SERVICE_ROLE_KEY or direct login migration 20261203000001_direct_login_rpc.sql.",
            },
          },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { success: false, statusCode: 404, error: { code: "USER_NOT_FOUND", message: "No account found with this email address or mobile number. Please sign up first." } },
        { status: 404 }
      );
    }

    // SCENARIO 2: Password Mismatch
    if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, statusCode: 401, error: { code: "INVALID_CREDENTIALS", message: "Incorrect password. Please check your password and try again." } },
        { status: 401 }
      );
    }

    // Refetch user record if initially absent
    if (!customUser && !serviceKeyRejected && cleanEmail.includes("@")) {
      const reFetchRes = await fetchWithPrivilegedFallback(
        `rest/v1/users?email=ilike.${encodeURIComponent(cleanEmail)}&select=${USER_LOGIN_SELECT}`
      );
      if (reFetchRes && reFetchRes.ok) {
        const rows = await reFetchRes.json();
        if (Array.isArray(rows) && rows.length > 0) customUser = rows[0];
      } else if (serviceKeyRejected && anonKey && !rpcAttempted) {
        await tryDirectLoginRpc();
      }
    }

    const userId = customUser?.id || authResult?.user?.id;
    const displayName = customUser?.full_name || customUser?.name || authResult?.user?.user_metadata?.full_name || cleanEmail.split("@")[0];

    // SCENARIO 3: Deactivated Account
    if (customUser && customUser.is_active === false) {
      return NextResponse.json(
        { success: false, statusCode: 403, error: { code: "ACCOUNT_DISABLED", message: "Your account has been deactivated. Please contact customer support." } },
        { status: 403 }
      );
    }

    // Resolve Roles from DB user_roles
    if (customUser && Array.isArray(customUser.user_roles)) {
      for (const ur of customUser.user_roles) {
        const roleName = ur?.roles?.name;
        if (roleName && !userRoles.includes(roleName)) {
          userRoles.push(roleName);
        }
      }
    }

    // Resolve Roles from Supabase Auth metadata
    if (authResult?.user?.user_metadata?.role) {
      const metaRole = authResult.user.user_metadata.role;
      if (!userRoles.includes(metaRole)) userRoles.push(metaRole);
    }

    // Role Resolution
    if (customUser && Array.isArray(customUser.vendors) && customUser.vendors.length > 0) {
      const activeVendor = pickPreferredVendorRow(customUser.vendors);
      if (activeVendor) {
        isVendorAccount = true;
        vendorRecord = formatLoginVendor(activeVendor);
        if (!userRoles.includes("vendor")) userRoles.push("vendor");
      }
    }

    // Designate Admin roles if configured in ADMIN_EMAILS or system admin
    if (isSystemAdminLogin || ADMIN_EMAILS.includes(cleanEmail)) {
      if (!userRoles.includes("super_admin")) userRoles.push("super_admin");
      if (!userRoles.includes("admin")) userRoles.push("admin");
    }

    // Query vendors table directly if not resolved via relation (supports valid serviceKey, authenticated user RLS JWT, and anon fallback)
    if (!vendorRecord || !vendorRecord.category_id) {
      const candidateUserIds = [userId, customUser?.supabase_user_id, authResult?.user?.id].filter(
        (id, idx, arr): id is string => Boolean(id) && arr.indexOf(id) === idx
      );
      const vendorSelect =
        "id,vendor_code,status,publication_status,category_id,onboarding_stage,deleted_at,vendor_categories(id,slug,name),vendor_profiles(business_name,slug,city,state)";
      const userJwt = authResult?.session?.access_token as string | undefined;

      for (const uid of candidateUserIds) {
        const vRes = await supabaseFetch<any[]>(
          `vendors?user_id=eq.${encodeURIComponent(uid)}&deleted_at=is.null&select=${vendorSelect}&limit=10`,
          {},
          userJwt
        );
        if (vRes.error) {
          vendorLookupFailed = true;
          vendorLookupError = vendorLookupError || vRes.error.message;
        } else if (Array.isArray(vRes.data) && vRes.data.length > 0) {
          const best = pickPreferredVendorRow(vRes.data);
          if (best && (!vendorRecord || best.category_id)) {
            vendorRecord = formatLoginVendor(best);
            isVendorAccount = Boolean(vendorRecord);
            if (isVendorAccount && !userRoles.includes("vendor")) userRoles.push("vendor");
            if (vendorRecord?.category_id) break;
          }
        }
      }

      if ((!vendorRecord || !vendorRecord.category_id) && cleanEmail.includes("@")) {
        const vcEmailRes = await supabaseFetch<any[]>(
          `vendor_contacts?email=ilike.${encodeURIComponent(cleanEmail)}&select=vendor_id&limit=10`,
          {},
          userJwt
        );
        if (vcEmailRes.error) {
          vendorLookupFailed = true;
          vendorLookupError = vendorLookupError || vcEmailRes.error.message;
        } else if (Array.isArray(vcEmailRes.data) && vcEmailRes.data.length > 0) {
          const cVendorIds = vcEmailRes.data.map((r: any) => r?.vendor_id).filter(Boolean);
          if (cVendorIds.length > 0) {
            const vByContactRes = await supabaseFetch<any[]>(
              `vendors?id=in.(${cVendorIds.map((id: string) => encodeURIComponent(id)).join(",")})&deleted_at=is.null&select=${vendorSelect}&limit=10`,
              {},
              userJwt
            );
            if (vByContactRes.error) {
              vendorLookupFailed = true;
              vendorLookupError = vendorLookupError || vByContactRes.error.message;
            } else if (Array.isArray(vByContactRes.data) && vByContactRes.data.length > 0) {
              const bestContactVendor = pickPreferredVendorRow(vByContactRes.data);
              if (bestContactVendor && (!vendorRecord || bestContactVendor.category_id)) {
                vendorRecord = formatLoginVendor(bestContactVendor);
                isVendorAccount = Boolean(vendorRecord);
                if (isVendorAccount && !userRoles.includes("vendor")) userRoles.push("vendor");
              }
            }
          }
        }
      }
      if (!vendorRecord && serviceKeyRejected && rpcMissing && !userJwt) {
        vendorLookupFailed = true;
        vendorLookupError = vendorLookupError || "Unable to verify vendor profile without a valid database key or RPC.";
      }
    }

    // Reject customer accounts attempting to use the vendor portal.
    if ((requestedRole === "vendor" || requestedRole === "partner") && !userRoles.includes("vendor") && !isVendorAccount) {
      return NextResponse.json(
        { success: false, statusCode: 403, error: { code: "ROLE_MISMATCH", message: "This email is registered as a customer account. Please log in through the user portal or register as a vendor." } },
        { status: 403 }
      );
    }

    // Partner/Vendor portal specific role assignment
    if (requestedRole === "vendor" || requestedRole === "partner") {
      if (!userRoles.includes("vendor")) userRoles.push("vendor");
      isVendorAccount = true;

      if (vendorRecord && vendorRecord.publication_status === "suspended") {
        return NextResponse.json(
          { success: false, statusCode: 403, error: { code: "VENDOR_SUSPENDED", message: "Your vendor account is suspended. Please contact support." } },
          { status: 403 }
        );
      }
    } else if (requestedRole === "admin") {
      if (!userRoles.includes("admin") && !userRoles.includes("super_admin")) {
        return NextResponse.json(
          { success: false, statusCode: 403, error: { code: "UNAUTHORIZED_ROLE", message: "Access denied. Admin authorization required." } },
          { status: 403 }
        );
      }
    }

    if (userRoles.length === 0) {
      userRoles = [requestedRole === "vendor" || requestedRole === "partner" ? "vendor" : "customer"];
    }

    if (!userRoles.includes("customer") && !userRoles.includes("user")) {
      userRoles.push("customer");
    }

    // SCENARIO 5: Successful Response & Session Cookie Generation
    const isAdmin = userRoles.includes("admin") || userRoles.includes("super_admin");
    const primaryRole = (requestedRole === "vendor" || requestedRole === "partner")
      ? "vendor"
      : (requestedRole === "admin" || (isAdmin && requestedRole !== "customer") ? "admin" : "user");

    const jwtToken = signJwtToken({
      userId,
      email: cleanEmail,
      fullName: displayName,
      roles: userRoles,
    });

    const userObj = {
      id: userId,
      email: cleanEmail,
      fullName: displayName,
      name: displayName,
      full_name: displayName,
      roles: userRoles,
      role: primaryRole,
    };

    let redirectTo = "/vendor/dashboard";
    let vendorCategory: string | null = null;
    if ((requestedRole === "vendor" || requestedRole === "partner") && userId) {
      let tok = `${vendorRecord?.category_slug || ""} ${vendorRecord?.category_name || ""}`.toLowerCase();
      if (!tok.trim()) {
        const catRes = await supabaseFetch<any[]>(
          `vendors?user_id=eq.${encodeURIComponent(userId)}&deleted_at=is.null&select=id,vendor_categories(slug,name)&limit=1`,
          {},
          authResult?.session?.access_token
        );
        if (!catRes.error && Array.isArray(catRes.data) && catRes.data[0]) {
          const catObj = Array.isArray(catRes.data[0]?.vendor_categories)
            ? catRes.data[0].vendor_categories[0]
            : catRes.data[0]?.vendor_categories;
          tok = `${catObj?.slug || ""} ${catObj?.name || ""}`.toLowerCase();
        }
      }
      if (tok.includes("videograph")) {
        vendorCategory = "videographers";
        redirectTo = "/vendor/dashboard";
      } else if (tok.includes("photograph")) {
        vendorCategory = "photographers";
        redirectTo = "/vendor/photographer";
      } else if (tok.includes("mehendi") || tok.includes("mehndi") || tok.includes("henna")) {
        vendorCategory = "mehendi";
        redirectTo = "/vendor/mehendi";
      } else if (tok.includes("makeup") || tok.includes("beauty")) {
        vendorCategory = "makeup";
        redirectTo = "/vendor/makeup";
      } else if (tok.includes("bridal") || tok.includes("lehenga") || tok.includes("gown") || tok.includes("boutique")) {
        vendorCategory = "brides-story";
        redirectTo = "/vendor/brides-story";
      } else if (tok.includes("groom") || tok.includes("sherwani")) {
        vendorCategory = "grooms-story";
        redirectTo = "/vendor/grooms-story";
      } else if (tok.includes("studio") || tok.includes("wedding-story")) {
        vendorCategory = "wedding-story";
        redirectTo = "/vendor/wedding-story";
      } else if (tok.includes("venue") || tok.includes("banquet") || tok.includes("palace") || tok.includes("resort")) {
        vendorCategory = "venues";
        redirectTo = "/vendor/venues";
      } else if (tok.includes("cater") || tok.includes("food")) {
        vendorCategory = "catering";
        redirectTo = "/vendor/catering";
      } else if (tok.includes("decor") || tok.includes("planner")) {
        vendorCategory = "decor";
        redirectTo = "/vendor/decor";
      } else if (tok.includes("jewel")) {
        vendorCategory = "jewellery";
        redirectTo = "/vendor/jewellery";
      } else if (tok.includes("invit") || tok.includes("card")) {
        vendorCategory = "invitations";
        redirectTo = "/vendor/invitations";
      }
    }

    const vendorLookupStatus = vendorRecord
      ? "found"
      : (vendorLookupFailed ? "error" : "not_found");

    const response = NextResponse.json(
      {
        success: true,
        statusCode: 200,
        message: "Login successful.",
        data: {
          user: userObj,
          token: jwtToken,
          supabaseSession: authResult?.session || null,
          vendor: vendorRecord || null,
          vendorLookupStatus,
          vendorLookupError: vendorRecord ? null : vendorLookupError,
          redirectTo,
          vendorCategory,
        },
      },
      { status: 200 }
    );

    const maxAge = SESSION_EXPIRY_DAYS * 24 * 60 * 60;

    response.cookies.set(AUTH_COOKIE_NAME, jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge,
      path: "/",
    });

    response.cookies.set("auth_token", jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge,
      path: "/",
    });

    response.cookies.set("user_role", primaryRole, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge,
      path: "/",
    });

    if (isAdmin) {
      const adminTokenVal = process.env.ADMIN_TOKEN || "admin-session-secure-token";
      response.cookies.set("adminToken", adminTokenVal, {
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge,
        path: "/",
      });
    }

    response.cookies.set(
      "user_data",
      encodeURIComponent(JSON.stringify(userObj)),
      {
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge,
        path: "/",
      }
    );

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, statusCode: 500, error: { code: "SERVER_ERROR", message: "An unexpected server error occurred." } },
      { status: 500 }
    );
  }
}
