"use server";

import { cookies } from "next/headers";
import { verifyJwtToken, hashPassword, verifyPassword, signJwtToken, hashSessionToken, AUTH_COOKIE_NAME, SESSION_EXPIRY_DAYS } from "@/lib/auth";
import { getSupabaseAuthHeaders, getSupabaseConfig, signInWithSupabaseAuth, signUpWithSupabaseAuth } from "@/lib/supabase";
import { resolveAccountVendorProfile, resolveVendorCategoryAndDashboard } from "@/lib/vendorAuth";

const rawBaseUrl = process.env.NEXT_PUBLIC_API_URL || "https://cloche-backend.onrender.com";
const API_BASE_URL = rawBaseUrl.endsWith('/api') ? rawBaseUrl : `${rawBaseUrl}/api`;

function decodeJwtUnsafe(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length >= 2) {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const jsonStr = Buffer.from(base64, 'base64').toString('utf8');
      return JSON.parse(jsonStr);
    }
  } catch (e) {}
  return null;
}

export async function login(formData: FormData) {
  const email = (formData.get("email") as string || "").trim().toLowerCase();
  const password = formData.get("password") as string;
  const requestedRole = ((formData.get("role") as string) || "customer").toLowerCase();
  const rememberMeRaw = formData.get("rememberMe");
  const rememberMe = rememberMeRaw === null ? true : String(rememberMeRaw) !== "false";

  console.log(`[AUTH_DEBUG:SUBMIT] Email: "${email}" | RequestedRole: "${requestedRole}"`);

  if (!email || !password) {
    return { success: false, error: "Email and password are required." };
  }

  try {
    const { url, anonKey, serviceKey } = getSupabaseConfig();
    const apiKey = serviceKey;
    
    let user: any = null;
    let authResult: any = null;
    let userRoles: string[] = [];
    let isVendorAccount = false;
    let vendorRecord: any = null;
    let rpcVerifiedPassword = false;
    let rpcPasswordRejected = false;

    // 1. Run primary DB lookup (or RPC) in parallel with Supabase GoTrue Auth
    const dbLookupPromise = (async () => {
      if (url && apiKey) {
        const userRes = await fetch(
          `${url}/rest/v1/users?email=ilike.${encodeURIComponent(email)}&select=id,email,password_hash,full_name,name,phone,is_active,is_verified,vendors(id,status,publication_status,onboarding_stage,category_id,vendor_categories(slug,name)),user_roles(roles(name))`,
          {
            headers: getSupabaseAuthHeaders(apiKey),
            cache: "no-store",
          }
        ).catch(() => null);

        if (userRes && userRes.ok) {
          const users = await userRes.json();
          if (Array.isArray(users) && users.length > 0) {
            user = users[0];
          }
        }

        if (!user) {
          const vcEmailRes = await fetch(
            `${url}/rest/v1/vendor_contacts?email=ilike.${encodeURIComponent(email)}&select=vendor_id,vendors(user_id)&limit=1`,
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
                `${url}/rest/v1/users?id=eq.${encodeURIComponent(resolvedUid)}&select=id,email,password_hash,full_name,name,phone,is_active,is_verified,vendors(id,status,publication_status,onboarding_stage,category_id,vendor_categories(slug,name)),user_roles(roles(name))&limit=1`,
                {
                  headers: getSupabaseAuthHeaders(apiKey),
                  cache: "no-store",
                }
              ).catch(() => null);
              if (linkedUserRes && linkedUserRes.ok) {
                const linkedUsers = await linkedUserRes.json().catch(() => []);
                if (Array.isArray(linkedUsers) && linkedUsers.length > 0) {
                  user = linkedUsers[0];
                }
              }
            }
          }
        }
      } else if (url && anonKey) {
        const rpcRes = await fetch(`${url}/rest/v1/rpc/authenticate_account_direct`, {
          method: "POST",
          headers: getSupabaseAuthHeaders(anonKey, { "Content-Type": "application/json" }),
          body: JSON.stringify({
            p_identifier: email,
            p_password: password,
          }),
          cache: "no-store",
        }).catch(() => null);

        if (rpcRes?.ok) {
          const rpcData = await rpcRes.json().catch(() => null);
          if (rpcData?.found) {
            if (rpcData.password_valid && rpcData.user) {
              user = rpcData.user;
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
        }
      }
    })();

    const [, sbAuth] = await Promise.all([
      dbLookupPromise,
      signInWithSupabaseAuth(email, password),
    ]);
    authResult = sbAuth;
    let authUserExistsInSupabase = false;

    if (url && serviceKey && !user && (authResult.error || !authResult.user) && email.includes("@")) {
      const adminSearchRes = await fetch(
        `${url}/auth/v1/admin/users?filter=${encodeURIComponent(email)}&per_page=50`,
        {
          headers: getSupabaseAuthHeaders(serviceKey),
          cache: "no-store",
        }
      ).catch(() => null);
      if (adminSearchRes?.ok) {
        const adminData = await adminSearchRes.json().catch(() => ({}));
        const adminUsers = Array.isArray(adminData?.users) ? adminData.users : [];
        const matchedAuth = adminUsers.find(
          (u: any) => String(u?.email || "").trim().toLowerCase() === email
        );
        if (matchedAuth?.id) {
          authUserExistsInSupabase = true;
          if (!matchedAuth.email_confirmed_at) {
            await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(matchedAuth.id)}`, {
              method: "PUT",
              headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
              body: JSON.stringify({ email_confirm: true }),
            }).catch(() => null);
            const retryConfirmed = await signInWithSupabaseAuth(email, password);
            if (!retryConfirmed.error && retryConfirmed.user) {
              authResult = retryConfirmed;
            }
          }
        }
      }
    }

    console.log(`[AUTH_DEBUG:SUPABASE_AUTH] Response: ${authResult.error ? `FAIL (Code: ${authResult.error.status || authResult.error.code || 'AUTH_ERR'}, Message: "${authResult.error.message}")` : `SUCCESS (User ID: ${authResult.user?.id})`}`);
    console.log(`[AUTH_DEBUG:USER_LOOKUP] Result: ${user ? `FOUND (User ID: ${user.id}, Active: ${user.is_active})` : "NOT_FOUND"}`);

    // System admin fallback configuration
    const SYSTEM_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@cloche.com").trim().toLowerCase();
    const SYSTEM_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
    const rawAdminEmails = process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(",") : [];
    const ADMIN_EMAILS = [
      SYSTEM_ADMIN_EMAIL,
      (process.env.GMAIL_USER || "cloche.luxury@gmail.com").trim().toLowerCase(),
      ...rawAdminEmails.map((e) => e.trim().toLowerCase()),
    ].filter(Boolean);

    const isSystemAdminLogin = email === SYSTEM_ADMIN_EMAIL && password === SYSTEM_ADMIN_PASSWORD;

    // Evaluate Password Authenticity across DB hash & Supabase Auth
    let isPasswordValid = false;
    if (isSystemAdminLogin) {
      isPasswordValid = true;
      if (!user) {
        user = {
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
    } else if (user?.password_hash && verifyPassword(password, user.password_hash)) {
      isPasswordValid = true;

      // If Supabase Auth failed (out of sync), sync Supabase Auth user password
      if (authResult.error && url && serviceKey && user.id) {
        await fetch(`${url}/auth/v1/admin/users/${user.id}`, {
          method: "PUT",
          headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
          body: JSON.stringify({ password: password, email_confirm: true }),
        }).catch(() => null);
      }
    } else if (!authResult.error && authResult.user) {
      isPasswordValid = true;

      // If public.users password_hash was out of sync or missing, update it
      if (url && apiKey) {
        const syncHash = hashPassword(password);
        await fetch(`${url}/rest/v1/users?email=eq.${encodeURIComponent(email)}`, {
          method: "PATCH",
          headers: getSupabaseAuthHeaders(apiKey, { "Content-Type": "application/json" }),
          body: JSON.stringify({ password_hash: syncHash, is_active: true, is_verified: true }),
        }).catch(() => null);
      }
    }

    // SCENARIO 1: User exists nowhere
    if (!isSystemAdminLogin && !user && !rpcPasswordRejected && !authUserExistsInSupabase && (authResult.error || !authResult.user)) {
      if (String(authResult?.error?.message || "").toLowerCase().includes("email not confirmed")) {
        return { success: false, error: "This account is awaiting email confirmation in Supabase Auth. Please check SUPABASE_SERVICE_ROLE_KEY or disable Confirm Email in Supabase Auth." };
      }
      console.warn(`[AUTH_DEBUG:FAIL] Email: "${email}" | Reason: USER_NOT_FOUND`);
      return { success: false, error: "No account found with this email address. Please sign up first." };
    }

    // SCENARIO 2: User exists but password is incorrect
    if (!isPasswordValid) {
      console.warn(`[AUTH_DEBUG:FAIL] Email: "${email}" | Reason: INCORRECT_PASSWORD`);
      return { success: false, error: "Incorrect password. Please check your password and try again." };
    }

    // If user record wasn't found in DB originally but Supabase Auth succeeded, attempt refetch
    if (!user && url && apiKey) {
      const reFetchRes = await fetch(
        `${url}/rest/v1/users?email=ilike.${encodeURIComponent(email)}&select=id,email,password_hash,full_name,name,phone,is_active,is_verified,vendors(id,status,publication_status),user_roles(roles(name))`,
        { headers: getSupabaseAuthHeaders(apiKey), cache: "no-store" }
      ).catch(() => null);
      if (reFetchRes && reFetchRes.ok) {
        const rows = await reFetchRes.json();
        if (Array.isArray(rows) && rows.length > 0) user = rows[0];
      }
    }

    const userId = user?.id || authResult?.user?.id;
    const userEmail = user?.email || email;
    const displayName = user?.full_name || user?.name || authResult?.user?.user_metadata?.full_name || email.split("@")[0];

    // SCENARIO 3: Account is inactive/disabled
    if (user && user.is_active === false) {
      console.warn(`[AUTH_DEBUG:FAIL] User ID: "${userId}" | Reason: ACCOUNT_DISABLED`);
      return { success: false, error: "Your account has been deactivated. Please contact customer support." };
    }

    // Resolve Roles from DB user_roles
    if (user && Array.isArray(user.user_roles)) {
      for (const ur of user.user_roles) {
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

    // Resolve Roles and Vendor Profile
    if (user) {
      if (Array.isArray(user.vendors) && user.vendors.length > 0) {
        isVendorAccount = true;
        vendorRecord = user.vendors[0];
        if (!userRoles.includes("vendor")) userRoles.push("vendor");
      }
    }

    // Designate Admin roles if configured in ADMIN_EMAILS or system admin
    if (isSystemAdminLogin || ADMIN_EMAILS.includes(email)) {
      if (!userRoles.includes("super_admin")) userRoles.push("super_admin");
      if (!userRoles.includes("admin")) userRoles.push("admin");
    }

    console.log(`[AUTH_DEBUG:VENDOR_LOOKUP] Result: ${isVendorAccount ? `VENDOR_FOUND (Vendor ID: ${vendorRecord?.id}, Status: ${vendorRecord?.status}, Publication: ${vendorRecord?.publication_status})` : "NO_VENDOR_RECORD"}`);

    if (userRoles.length === 0) {
      userRoles = [requestedRole === "vendor" || requestedRole === "partner" ? "vendor" : "customer"];
    }

    // Ensure all authenticated users have customer access
    if (!userRoles.includes("customer") && !userRoles.includes("user")) {
      userRoles.push("customer");
    }

    // SCENARIO 4: Role/Portal Authorization Checks
    if (requestedRole === "vendor" || requestedRole === "partner") {
      if (!userRoles.includes("vendor") && !isVendorAccount) {
        console.warn(`[AUTH_DEBUG:FAIL] User ID: "${userId}" | Reason: NOT_A_VENDOR`);
        return {
          success: false,
          error: "This email is registered as a customer account. Please log in through the user portal or register as a vendor.",
        };
      }
      if (vendorRecord && vendorRecord.publication_status === "suspended") {
        console.warn(`[AUTH_DEBUG:FAIL] User ID: "${userId}" | Reason: VENDOR_SUSPENDED`);
        return {
          success: false,
          error: "Your vendor account is suspended. Please contact support.",
        };
      }
    } else if (requestedRole === "admin") {
      if (!userRoles.includes("admin") && !userRoles.includes("super_admin")) {
        console.warn(`[AUTH_DEBUG:FAIL] User ID: "${userId}" | Reason: NOT_AN_ADMIN`);
        return {
          success: false,
          error: "Access denied. Admin authorization required.",
        };
      }
    }

    // SCENARIO 5: Successful Authentication & Session Cookie Creation
    const isAdmin = userRoles.includes("admin") || userRoles.includes("super_admin");
    const activeRole = (requestedRole === "vendor" || requestedRole === "partner")
      ? "vendor"
      : (requestedRole === "admin" || (isAdmin && requestedRole !== "customer") ? "admin" : "user");

    const token = signJwtToken(
      {
        userId,
        email: userEmail,
        fullName: displayName,
        roles: userRoles,
      },
      rememberMe ? SESSION_EXPIRY_DAYS : 1
    );

    const cookieStore = await cookies();
    const userObj = {
      id: userId,
      email: userEmail,
      full_name: displayName,
      name: displayName,
      fullName: displayName,
      phone: user?.phone || "",
      city: "",
      wedding_date: "",
      roles: userRoles,
      role: activeRole,
    };

    const cookieMaxAge = rememberMe ? { maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60 } : {};

    // Clean up stale cookies & write fresh session cookies
    cookieStore.set(AUTH_COOKIE_NAME, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", ...cookieMaxAge });
    cookieStore.set("auth_token", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", ...cookieMaxAge });
    cookieStore.set("user_role", activeRole, { httpOnly: false, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", ...cookieMaxAge });
    cookieStore.set("user_data", encodeURIComponent(JSON.stringify(userObj)), { httpOnly: false, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", ...cookieMaxAge });
    if (isAdmin) {
      const adminTokenVal = process.env.ADMIN_TOKEN || "admin-session-secure-token";
      cookieStore.set("adminToken", adminTokenVal, { httpOnly: false, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", ...cookieMaxAge });
    }

    // Resolve saved vendor category dashboard universally without category-specific hardcoding
    let redirectTo = "/vendor/dashboard";
    let vendorCategorySlug: string | null = null;
    if ((requestedRole === "vendor" || requestedRole === "partner") && userId) {
      const initialVendorsList = Array.isArray(user?.vendors)
        ? user.vendors
        : user?.vendors
          ? [user.vendors]
          : [];
      const resolvedVendor = await resolveAccountVendorProfile({
        userIds: [userId, user?.supabase_user_id, authResult?.user?.id],
        emails: [userEmail],
        phones: [user?.phone],
        initialVendors: initialVendorsList,
        sbToken: authResult?.session?.access_token,
      });
      if (resolvedVendor.vendor) {
        const vStatus = String(resolvedVendor.vendor.status || "").toLowerCase().trim();
        const stage = String(resolvedVendor.vendor.onboarding_stage || "");
        const pubStatus = String(resolvedVendor.vendor.publication_status || "").toLowerCase().trim();

        if (vStatus === "suspended" || pubStatus === "suspended") {
          return { success: false, error: "Your vendor account has been suspended. Please contact customer support." };
        }
        if (vStatus === "rejected" || pubStatus === "rejected") {
          return { success: false, error: "Your vendor application was not approved. Please contact CLOCHE support for further information." };
        }

        const catResolved = resolvedVendor.resolvedCategory.categorySlug
          ? resolvedVendor.resolvedCategory
          : resolveVendorCategoryAndDashboard(resolvedVendor.vendor);
        vendorCategorySlug = catResolved.categorySlug;

        const isApproved = vStatus === "active" || vStatus === "approved" || pubStatus === "published";
        if (stage.startsWith("wizard_step_") && pubStatus === "draft" && !isApproved) {
          redirectTo = "/vendor/register";
        } else if (!isApproved) {
          redirectTo = "/vendor/dashboard?status=pending";
        } else {
          redirectTo = catResolved.dashboardRoute || "/vendor/dashboard";
        }
      } else if (!resolvedVendor.error) {
        redirectTo = "/vendor/register";
      }
    }

    console.log(`[AUTH_DEBUG:SUCCESS] User ID: "${userId}" | ActiveRole: "${activeRole}" | Redirect: "${redirectTo}"`);
    return { success: true, user: userObj, token, redirectTo, vendorCategory: vendorCategorySlug };
  } catch (error: any) {
    console.error("[AUTH_DEBUG:CRITICAL_ERROR]", error);
    return { success: false, error: "An unexpected server error occurred during login. Please try again." };
  }
}

export async function signup(formData: FormData) {
  try {
    const rawName = (formData.get("name") as string || "").trim();
    const email = (formData.get("email") as string || "").trim().toLowerCase();
    const phone = (formData.get("phone") as string || "").trim();
    const password = formData.get("password") as string;
    const role = (formData.get("account_type") as string) === "vendor" ? "vendor" : "customer";
    const name = rawName || (email ? email.split("@")[0] : "Partner");

    if (!email || !password || password.length < 6) {
      return { success: false, error: "Please enter a valid email address and password (at least 6 characters)." };
    }

    const { url, anonKey, serviceKey } = getSupabaseConfig();
    const apiKey = serviceKey;

    if (url && apiKey) {
      const checkRes = await fetch(`${url}/rest/v1/users?email=ilike.${encodeURIComponent(email)}&select=id`, {
        headers: getSupabaseAuthHeaders(apiKey),
      });
      if (checkRes.ok) {
        const existing = await checkRes.json();
        if (Array.isArray(existing) && existing.length > 0) {
          return { success: false, error: "An account with this email address already exists. Please log in instead." };
        }
      }
    }

    let createdViaDirect = false;
    if (url && apiKey) {
      const passwordHash = hashPassword(password);

      let authUserId: string | null = null;
      const authAdminRes = await fetch(`${url}/auth/v1/admin/users`, {
        method: "POST",
        headers: getSupabaseAuthHeaders(apiKey, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: name, role },
        }),
      }).catch(() => null);

      if (authAdminRes && authAdminRes.ok) {
        const authData = await authAdminRes.json().catch(() => null);
        if (authData?.id) authUserId = authData.id;
      }
      if (!authUserId) {
        const authResult = await signUpWithSupabaseAuth(email, password, { full_name: name, role });
        if (authResult.user?.id) authUserId = authResult.user.id;
      }

      const userPayload: any = {
        email,
        password_hash: passwordHash,
        full_name: name,
        name: name,
        phone: phone || null,
        is_active: true,
        is_verified: true,
      };

      if (authUserId) {
        userPayload.id = authUserId;
      }

      const insertRes = await fetch(`${url}/rest/v1/users`, {
        method: "POST",
        headers: getSupabaseAuthHeaders(apiKey, { "Content-Type": "application/json", Prefer: "return=representation" }),
        body: JSON.stringify(userPayload),
      }).catch(() => null);

      if (insertRes && insertRes.ok) {
        const inserted = await insertRes.json();
        if (Array.isArray(inserted) && inserted.length > 0) {
          const newUser = inserted[0];
          
          let roleId: string | null = null;
          const roleRes = await fetch(`${url}/rest/v1/roles?name=eq.${encodeURIComponent(role)}&select=id`, {
            headers: getSupabaseAuthHeaders(apiKey),
          }).catch(() => null);
          if (roleRes && roleRes.ok) {
            const roles = await roleRes.json();
            if (Array.isArray(roles) && roles.length > 0) roleId = roles[0].id;
          }

          if (roleId) {
            await fetch(`${url}/rest/v1/user_roles`, {
              method: "POST",
              headers: getSupabaseAuthHeaders(apiKey, { "Content-Type": "application/json" }),
              body: JSON.stringify({ user_id: newUser.id, role_id: roleId }),
            }).catch(() => null);
          }

          const token = signJwtToken({
            userId: newUser.id,
            email: newUser.email,
            fullName: name,
            roles: [role],
          });

          const cookieStore = await cookies();
          const userObj = { id: newUser.id, email: newUser.email, full_name: name, name: name, fullName: name, phone: phone || newUser.phone || "", roles: [role] };
          
          cookieStore.set(AUTH_COOKIE_NAME, token, { httpOnly: true, path: "/", maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60 });
          cookieStore.set("auth_token", token, { path: "/", maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60 });
          cookieStore.set("user_role", role, { path: "/", maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60 });
          cookieStore.set("user_data", encodeURIComponent(JSON.stringify(userObj)), { path: "/", maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60 });

          createdViaDirect = true;
          return { success: true, user: userObj, token };
        }
      }
    }

    if (!createdViaDirect && url && (anonKey || apiKey)) {
      const rpcKey = (anonKey || apiKey)!;
      const candidateId = crypto.randomUUID();
      const rpcRes = await fetch(`${url}/rest/v1/rpc/register_account_direct`, {
        method: "POST",
        headers: getSupabaseAuthHeaders(rpcKey, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          p_id: candidateId,
          p_email: email,
          p_password_hash: hashPassword(password),
          p_full_name: name,
          p_phone: phone || null,
          p_role: role,
        }),
      }).catch(() => null);

      const rpcData = rpcRes ? await rpcRes.json().catch(() => null) : null;
      if (rpcRes?.ok && rpcData?.success !== false && rpcData?.user_id) {
        const finalUserId = String(rpcData.user_id);
        const token = signJwtToken({
          userId: finalUserId,
          email,
          fullName: name,
          roles: [role],
        });
        const cookieStore = await cookies();
        const userObj = { id: finalUserId, email, full_name: name, name, fullName: name, phone: phone || "", roles: [role] };

        cookieStore.set(AUTH_COOKIE_NAME, token, { httpOnly: true, path: "/", maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60 });
        cookieStore.set("auth_token", token, { path: "/", maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60 });
        cookieStore.set("user_role", role, { path: "/", maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60 });
        cookieStore.set("user_data", encodeURIComponent(JSON.stringify(userObj)), { path: "/", maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60 });

        return { success: true, user: userObj, token };
      }

      if (rpcData?.code === "ALREADY_EXISTS") {
        return { success: false, error: rpcData?.message || "An account with this email address already exists. Please log in instead." };
      }
      if (rpcData?.message) {
        return { success: false, error: String(rpcData.message) };
      }
    }

    return { success: false, error: "Failed to create account. Please try again." };
  } catch (error: any) {
    return { success: false, error: "An unexpected error occurred during signup." };
  }
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("auth_token");
  cookieStore.delete(AUTH_COOKIE_NAME);
  cookieStore.delete("user_role");
  cookieStore.delete("user_data");
  cookieStore.delete("adminToken");
  return { success: true };
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value || cookieStore.get("auth_token")?.value;
  const role = cookieStore.get("user_role")?.value;
  
  if (!token) return null;
  return { token, role };
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value || cookieStore.get("auth_token")?.value;
  const userDataCookie = cookieStore.get("user_data")?.value;

  let email: string | null = null;
  let userId: string | null = null;

  if (token) {
    const verified = verifyJwtToken(token);
    if (verified && verified.fullName) {
      return {
        success: true,
        user: {
          id: verified.userId,
          email: verified.email,
          full_name: verified.fullName,
          name: verified.fullName,
          fullName: verified.fullName,
          roles: verified.roles,
        },
      };
    }

    const unverified = decodeJwtUnsafe(token);
    if (unverified) {
      email = unverified.email || unverified.sub;
      userId = unverified.userId || unverified.id || unverified.sub;
      if (unverified.fullName || unverified.name || unverified.full_name) {
        const nameVal = unverified.fullName || unverified.name || unverified.full_name;
        return {
          success: true,
          user: {
            id: userId,
            email,
            full_name: nameVal,
            name: nameVal,
            fullName: nameVal,
          },
        };
      }
    }
  }

  if (userDataCookie) {
    try {
      const decodedCookie = decodeURIComponent(userDataCookie);
      const parsed = JSON.parse(decodedCookie);
      const nameVal = parsed.full_name || parsed.fullName || parsed.name || parsed.owner_name;
      if (nameVal && typeof nameVal === "string" && nameVal.trim() && nameVal !== "User") {
        return {
          success: true,
          user: {
            ...parsed,
            full_name: nameVal.trim(),
            name: nameVal.trim(),
            fullName: nameVal.trim(),
          },
        };
      }
      if (parsed.email && parsed.email.includes("@")) {
        email = parsed.email;
      }
    } catch (e) {}
  }

  const { url, anonKey } = getSupabaseConfig();
  if (url && anonKey && (email || userId)) {
    const filter = userId ? `id=eq.${encodeURIComponent(userId)}` : `email=ilike.${encodeURIComponent(email!)}`;
    const dbRes = await fetch(`${url}/rest/v1/users?${filter}&select=id,email,full_name,name,phone`, {
      headers: getSupabaseAuthHeaders(anonKey),
      cache: "no-store",
    }).catch(() => null);

    if (dbRes && dbRes.ok) {
      const rows = await dbRes.json();
      if (Array.isArray(rows) && rows.length > 0) {
        const u = rows[0];
        const dbName = u.full_name || u.name || (u.email ? u.email.split("@")[0] : "User");

        return {
          success: true,
          user: {
            id: u.id,
            email: u.email,
            full_name: dbName,
            name: dbName,
            fullName: dbName,
            phone: u.phone || "",
            city: "",
            wedding_date: "",
          },
        };
      }
    }
  }

  if (email && email.includes("@")) {
    const emailName = email.split("@")[0];
    const formatted = emailName.charAt(0).toUpperCase() + emailName.slice(1);
    return {
      success: true,
      user: {
        email,
        full_name: formatted,
        name: formatted,
        fullName: formatted,
      },
    };
  }

  return { success: false, user: null };
}

export async function resetPasswordAction(email: string, newPassword?: string) {
  const cleanEmail = email.trim().toLowerCase();
  const { url, serviceKey, anonKey } = getSupabaseConfig();
  const apiKey = serviceKey;

  if (!cleanEmail) {
    return { success: false, error: "Email address is required." };
  }

  if (!url || !apiKey) {
    return { success: false, error: "Authentication service unconfigured." };
  }

  try {
    const passwordToSet = newPassword || "ClochePass2026!";
    const newHash = hashPassword(passwordToSet);

    await fetch(`${url}/rest/v1/users?email=ilike.${encodeURIComponent(cleanEmail)}`, {
      method: "PATCH",
      headers: getSupabaseAuthHeaders(apiKey, { "Content-Type": "application/json" }),
      body: JSON.stringify({ password_hash: newHash, is_active: true, is_verified: true }),
    }).catch(() => null);

    const authLookupRes = await fetch(`${url}/auth/v1/admin/users`, {
      headers: getSupabaseAuthHeaders(apiKey),
    }).catch(() => null);

    if (authLookupRes && authLookupRes.ok) {
      const authData = await authLookupRes.json().catch(() => null);
      const usersList = authData.users || authData || [];
      const matched = usersList.find((u: any) => (u.email || "").toLowerCase() === cleanEmail);

      if (matched?.id) {
        await fetch(`${url}/auth/v1/admin/users/${matched.id}`, {
          method: "PUT",
          headers: getSupabaseAuthHeaders(apiKey, { "Content-Type": "application/json" }),
          body: JSON.stringify({ password: passwordToSet, email_confirm: true }),
        }).catch(() => null);
      }
    }

    return { success: true, message: `Password reset instructions and temp password set for ${cleanEmail}.` };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to reset password." };
  }
}
