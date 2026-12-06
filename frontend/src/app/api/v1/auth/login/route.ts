import { NextResponse } from "next/server";
import { getSupabaseAuthHeaders, getSupabaseConfig, getSupabaseConfigError, signInWithSupabaseAuth } from "@/lib/supabase";
import { AUTH_COOKIE_NAME, SESSION_EXPIRY_DAYS, signJwtToken, verifyPassword, hashPassword } from "@/lib/auth";

const USER_LOGIN_SELECT =
  "id,email,password_hash,full_name,name,phone,is_active,is_verified,vendors(id,vendor_code,status,publication_status,category_id,onboarding_stage,deleted_at,vendor_categories(slug,name),vendor_profiles(business_name,slug,city,state)),user_roles(roles(name))";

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
    const configError = getSupabaseConfigError({ anon: true });
    const apiKey = serviceKey;

    if (!url || (!serviceKey && !anonKey)) {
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

    // Handle mobile number format vs email format
    const isEmail = cleanEmail.includes("@");
    if (serviceKey) {
      if (!isEmail) {
        const digits = cleanEmail.replace(/\D/g, "").slice(-10);
        if (digits.length >= 10) {
          // Query users by phone
          const phoneRes = await fetch(
            `${url}/rest/v1/users?phone=ilike.%25${digits}%25&select=${USER_LOGIN_SELECT}`,
            {
              headers: getSupabaseAuthHeaders(apiKey),
              cache: "no-store",
            }
          ).catch(() => null);
          if (phoneRes && phoneRes.ok) {
            const pUsers = await phoneRes.json();
            if (Array.isArray(pUsers) && pUsers.length > 0) {
              customUser = pUsers[0];
              cleanEmail = (customUser.email || "").toLowerCase();
            }
          }

          // Also check vendor_contacts by phone if user not found yet
          if (!customUser) {
            const vcRes = await fetch(
              `${url}/rest/v1/vendor_contacts?phone=ilike.%25${digits}%25&select=email,vendor_id,vendors(user_id)&limit=1`,
              {
                headers: getSupabaseAuthHeaders(apiKey),
                cache: "no-store",
              }
            ).catch(() => null);
            if (vcRes && vcRes.ok) {
              const vcList = await vcRes.json().catch(() => []);
              if (Array.isArray(vcList) && vcList.length > 0) {
                const vcVendor = vcList[0]?.vendors;
                const resolvedUid = Array.isArray(vcVendor) ? vcVendor[0]?.user_id : vcVendor?.user_id;
                if (resolvedUid) {
                  const linkedUserRes = await fetch(
                    `${url}/rest/v1/users?id=eq.${encodeURIComponent(resolvedUid)}&select=${USER_LOGIN_SELECT}&limit=1`,
                    { headers: getSupabaseAuthHeaders(apiKey), cache: "no-store" }
                  ).catch(() => null);
                  if (linkedUserRes?.ok) {
                    const linkedUsers = await linkedUserRes.json().catch(() => []);
                    if (Array.isArray(linkedUsers) && linkedUsers.length > 0) {
                      customUser = linkedUsers[0];
                      if (customUser.email) cleanEmail = String(customUser.email).toLowerCase();
                    }
                  }
                }
                if (!customUser && vcList[0]?.email) {
                  cleanEmail = vcList[0].email.toLowerCase();
                }
              }
            }
          }

          if (!customUser && !cleanEmail.includes("@")) {
            cleanEmail = `${digits}@partner.cloche.luxury`;
          }
        }
      }

      // 1. Query custom database users table by email (case-insensitive)
      if (!customUser && cleanEmail.includes("@")) {
        const userRes = await fetch(
          `${url}/rest/v1/users?email=ilike.${encodeURIComponent(cleanEmail)}&select=${USER_LOGIN_SELECT}`,
          {
            headers: getSupabaseAuthHeaders(apiKey),
            cache: "no-store",
          }
        ).catch(() => null);

        if (userRes && userRes.ok) {
          const users = await userRes.json();
          if (Array.isArray(users) && users.length > 0) {
            customUser = users[0];
          }
        }

        // Also check vendor_contacts.email -> vendors.user_id -> users (for phone-registered partners with business email)
        if (!customUser) {
          const vcEmailRes = await fetch(
            `${url}/rest/v1/vendor_contacts?email=ilike.${encodeURIComponent(cleanEmail)}&select=vendor_id,vendors(user_id)&limit=1`,
            {
              headers: getSupabaseAuthHeaders(apiKey),
              cache: "no-store",
            }
          ).catch(() => null);
          if (vcEmailRes && vcEmailRes.ok) {
            const vcRows = await vcEmailRes.json().catch(() => []);
            const vcVendor = Array.isArray(vcRows) && vcRows[0]?.vendors;
            const resolvedUid = Array.isArray(vcVendor) ? vcVendor[0]?.user_id : vcVendor?.user_id;
            if (resolvedUid) {
              const linkedUserRes = await fetch(
                `${url}/rest/v1/users?id=eq.${encodeURIComponent(resolvedUid)}&select=${USER_LOGIN_SELECT}&limit=1`,
                {
                  headers: getSupabaseAuthHeaders(apiKey),
                  cache: "no-store",
                }
              ).catch(() => null);
              if (linkedUserRes && linkedUserRes.ok) {
                const linkedUsers = await linkedUserRes.json().catch(() => []);
                if (Array.isArray(linkedUsers) && linkedUsers.length > 0) {
                  customUser = linkedUsers[0];
                  cleanEmail = (customUser.email || cleanEmail).toLowerCase();
                }
              }
            }
          }
        }
      }
    } else if (anonKey) {
      // Fallback when serviceKey is missing/misconfigured: verify via SECURITY DEFINER RPC
      const rpcRes = await fetch(`${url}/rest/v1/rpc/authenticate_account_direct`, {
        method: "POST",
        headers: getSupabaseAuthHeaders(anonKey, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          p_identifier: rawIdentifier,
          p_password: password,
        }),
        cache: "no-store",
      }).catch(() => null);

      if (rpcRes?.ok) {
        const rpcData = await rpcRes.json().catch(() => null);
        if (rpcData?.found) {
          if (rpcData.password_valid && rpcData.user) {
            customUser = rpcData.user;
            cleanEmail = (rpcData.user.email || cleanEmail).toLowerCase();
            rpcVerifiedPassword = true;
            if (Array.isArray(rpcData.roles)) {
              userRoles = rpcData.roles.filter((r: any) => typeof r === "string" && r);
            }
            if (rpcData.vendor) {
              vendorRecord = rpcData.vendor;
              isVendorAccount = true;
              if (!userRoles.includes("vendor")) userRoles.push("vendor");
            }
          } else {
            rpcPasswordRejected = true;
          }
        }
      } else if (rpcRes) {
        const rpcErr = await rpcRes.json().catch(() => ({}));
        const rpcMsg = String(rpcErr?.message || "");
        if (rpcRes.status === 404 || rpcErr?.code === "PGRST202" || rpcMsg.includes("authenticate_account_direct")) {
          rpcMissing = true;
        }
      }

      if (!isEmail && !customUser) {
        const digits = cleanEmail.replace(/\D/g, "").slice(-10);
        if (digits.length >= 10) {
          cleanEmail = `${digits}@partner.cloche.luxury`;
        }
      }
    }

    // 2. Parallel check against Supabase GoTrue Auth
    authResult = await signInWithSupabaseAuth(cleanEmail, password);
    let authUserExistsInSupabase = false;

    // 2b. If GoTrue login failed and serviceKey is configured, check auth.users (e.g. unconfirmed email or auth-only account)
    if (serviceKey && !customUser && (authResult.error || !authResult.user) && cleanEmail.includes("@")) {
      const adminSearchRes = await fetch(
        `${url}/auth/v1/admin/users?filter=${encodeURIComponent(cleanEmail)}&per_page=50`,
        {
          headers: getSupabaseAuthHeaders(serviceKey),
          cache: "no-store",
        }
      ).catch(() => null);
      if (adminSearchRes?.ok) {
        const adminData = await adminSearchRes.json().catch(() => ({}));
        const adminUsers = Array.isArray(adminData?.users) ? adminData.users : [];
        const matchedAuth = adminUsers.find(
          (u: any) => String(u?.email || "").trim().toLowerCase() === cleanEmail
        );
        if (matchedAuth?.id) {
          authUserExistsInSupabase = true;
          if (!matchedAuth.email_confirmed_at) {
            await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(matchedAuth.id)}`, {
              method: "PUT",
              headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
              body: JSON.stringify({ email_confirm: true }),
            }).catch(() => null);
            const retryConfirmed = await signInWithSupabaseAuth(cleanEmail, password);
            if (!retryConfirmed.error && retryConfirmed.user) {
              authResult = retryConfirmed;
            }
          }
        }
      }
    }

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
      if (authResult.error && serviceKey && customUser.id) {
        await fetch(`${url}/auth/v1/admin/users/${customUser.id}`, {
          method: "PUT",
          headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
          body: JSON.stringify({ password: password, email_confirm: true }),
        }).catch(() => null);

        // Retry Supabase Auth login to obtain valid session tokens
        const retryAuth = await signInWithSupabaseAuth(cleanEmail, password);
        if (!retryAuth.error && retryAuth.user) {
          authResult = retryAuth;
        }
      }
    } else if (!authResult.error && authResult.user) {
      isPasswordValid = true;

      // Sync public.users password_hash if out of sync when serviceKey is configured
      if (serviceKey) {
        const syncHash = hashPassword(password);
        await fetch(`${url}/rest/v1/users?email=eq.${encodeURIComponent(cleanEmail)}`, {
          method: "PATCH",
          headers: getSupabaseAuthHeaders(apiKey, { "Content-Type": "application/json" }),
          body: JSON.stringify({ password_hash: syncHash, is_active: true, is_verified: true }),
        }).catch(() => null);
      }
    }

    // SCENARIO 1: Account Not Found
    if (!isSystemAdminLogin && !customUser && !rpcPasswordRejected && !authUserExistsInSupabase && (authResult.error || !authResult.user)) {
      if (String(authResult.error?.message || "").toLowerCase().includes("email not confirmed")) {
        return NextResponse.json(
          {
            success: false,
            statusCode: 403,
            error: {
              code: "EMAIL_NOT_CONFIRMED",
              message: "This account is awaiting email confirmation in Supabase Auth. Please check SUPABASE_SERVICE_ROLE_KEY or disable Confirm Email in Supabase Auth.",
            },
          },
          { status: 403 }
        );
      }
      if (!serviceKey && rpcMissing) {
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
    if (!customUser && serviceKey && cleanEmail.includes("@")) {
      const reFetchRes = await fetch(
        `${url}/rest/v1/users?email=ilike.${encodeURIComponent(cleanEmail)}&select=${USER_LOGIN_SELECT}`,
        { headers: getSupabaseAuthHeaders(apiKey), cache: "no-store" }
      ).catch(() => null);
      if (reFetchRes && reFetchRes.ok) {
        const rows = await reFetchRes.json();
        if (Array.isArray(rows) && rows.length > 0) customUser = rows[0];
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
      const activeVendor = customUser.vendors.find((v: any) => !v?.deleted_at);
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

    // Query vendors table directly if not resolved via relation
    if (!vendorRecord && userId && serviceKey) {
      const vRes = await fetch(
        `${url}/rest/v1/vendors?user_id=eq.${encodeURIComponent(userId)}&deleted_at=is.null&select=id,vendor_code,status,publication_status,category_id,onboarding_stage,deleted_at,vendor_categories(slug,name),vendor_profiles(business_name,slug,city,state)&limit=1`,
        { headers: getSupabaseAuthHeaders(apiKey), cache: "no-store" }
      ).catch(() => null);
      if (vRes && vRes.ok) {
        const vRows = await vRes.json();
        if (Array.isArray(vRows) && vRows.length > 0) {
          vendorRecord = formatLoginVendor(vRows[0]);
          isVendorAccount = Boolean(vendorRecord);
          if (isVendorAccount && !userRoles.includes("vendor")) userRoles.push("vendor");
        }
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
      if (vendorRecord?.category_slug || vendorRecord?.category_name) {
        const tok = `${vendorRecord.category_slug || ""} ${vendorRecord.category_name || ""}`.toLowerCase();
        if (tok.includes("photograph")) {
          vendorCategory = "photographers";
          redirectTo = "/vendor/photographer";
        }
      } else if (serviceKey) {
        const catRes = await fetch(
          `${url}/rest/v1/vendors?user_id=eq.${encodeURIComponent(userId)}&deleted_at=is.null&select=id,vendor_categories(slug,name)&limit=1`,
          { headers: getSupabaseAuthHeaders(apiKey), cache: "no-store" }
        ).catch(() => null);
        if (catRes && catRes.ok) {
          const rows = await catRes.json();
          const row = Array.isArray(rows) ? rows[0] : null;
          const catObj = Array.isArray(row?.vendor_categories) ? row.vendor_categories[0] : row?.vendor_categories;
          const tok = `${catObj?.slug || ""} ${catObj?.name || ""}`.toLowerCase();
          if (tok.includes("photograph")) {
            vendorCategory = "photographers";
            redirectTo = "/vendor/photographer";
          }
        }
      }
    }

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
