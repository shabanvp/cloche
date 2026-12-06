import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  SESSION_EXPIRY_DAYS,
  hashPassword,
  hashPasswordBcrypt,
  signJwtToken,
} from "@/lib/auth";
import {
  getSupabaseAuthHeaders,
  getSupabaseConfig,
  getSupabaseConfigError,
  signInWithSupabaseAuth,
} from "@/lib/supabase";

async function findAuthUserByEmail(
  url: string,
  serviceKey: string,
  cleanEmail: string
): Promise<any | null> {
  const tryLookup = async (endpoint: string) => {
    const res = await fetch(`${url}/auth/v1/${endpoint}`, {
      headers: getSupabaseAuthHeaders(serviceKey),
      cache: "no-store",
    }).catch(() => null);
    if (!res || !res.ok) return null;
    const data = await res.json().catch(() => ({}));
    const users = Array.isArray(data?.users) ? data.users : [];
    return (
      users.find(
        (u: any) => String(u?.email || "").trim().toLowerCase() === cleanEmail
      ) || null
    );
  };

  const filtered = await tryLookup(
    `admin/users?filter=${encodeURIComponent(cleanEmail)}&per_page=100`
  );
  if (filtered?.id) return filtered;

  return tryLookup(`admin/users?per_page=200`);
}

async function ensureVendorRoleAssigned(
  url: string,
  apiKey: string,
  userId: string
): Promise<void> {
  let roleId: string | null = null;
  const roleRes = await fetch(
    `${url}/rest/v1/roles?name=eq.vendor&select=id&limit=1`,
    {
      headers: getSupabaseAuthHeaders(apiKey),
      cache: "no-store",
    }
  ).catch(() => null);

  if (roleRes?.ok) {
    const roles = await roleRes.json().catch(() => []);
    if (Array.isArray(roles) && roles[0]?.id) {
      roleId = String(roles[0].id);
    }
  }

  if (!roleId) {
    const createRoleRes = await fetch(`${url}/rest/v1/roles`, {
      method: "POST",
      headers: getSupabaseAuthHeaders(apiKey, {
        "Content-Type": "application/json",
        Prefer: "return=representation",
      }),
      body: JSON.stringify({ name: "vendor", description: "VENDOR role" }),
    }).catch(() => null);

    if (createRoleRes?.ok) {
      const created = await createRoleRes.json().catch(() => []);
      if (Array.isArray(created) && created[0]?.id) {
        roleId = String(created[0].id);
      }
    }
  }

  if (roleId) {
    await fetch(`${url}/rest/v1/user_roles`, {
      method: "POST",
      headers: getSupabaseAuthHeaders(apiKey, {
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      }),
      body: JSON.stringify({ user_id: userId, role_id: roleId }),
    }).catch(() => null);
  }
}

async function tryRegisterViaRpc(
  url: string,
  apiKey: string,
  payload: {
    id: string;
    email: string;
    passwordHash: string;
    fullName: string;
    phone: string;
  }
): Promise<{ ok: boolean; conflict?: boolean; userId?: string; message?: string; notFound?: boolean }> {
  const rpcRes = await fetch(`${url}/rest/v1/rpc/register_account_direct`, {
    method: "POST",
    headers: getSupabaseAuthHeaders(apiKey, { "Content-Type": "application/json" }),
    body: JSON.stringify({
      p_id: payload.id,
      p_email: payload.email,
      p_password_hash: payload.passwordHash,
      p_full_name: payload.fullName,
      p_phone: payload.phone || null,
      p_role: "vendor",
    }),
  }).catch(() => null);

  if (!rpcRes) {
    return { ok: false, message: "Database unreachable." };
  }
  const rpcJson = await rpcRes.json().catch(() => ({}));
  if (!rpcRes.ok) {
    const code = String(rpcJson?.code || "");
    if (rpcRes.status === 404 || code === "PGRST202") {
      return { ok: false, notFound: true, message: rpcJson?.message };
    }
    return { ok: false, message: rpcJson?.message || "Direct registration RPC failed." };
  }
  if (rpcJson?.success === false) {
    if (rpcJson?.code === "ALREADY_EXISTS") {
      return {
        ok: false,
        conflict: true,
        message:
          rpcJson?.message ||
          "An account with this email already exists. Please use Vendor Log In instead.",
      };
    }
    return { ok: false, message: rpcJson?.message || "Could not create partner account." };
  }
  return {
    ok: true,
    userId: rpcJson?.user_id ? String(rpcJson.user_id) : payload.id,
  };
}

/**
 * Direct, verification-free partner account registration endpoint.
 * - Never triggers confirmation emails or requires inbox email verification.
 * - Uses serviceKey REST writes when valid, or SECURITY DEFINER RPC `register_account_direct`
 *   when `SUPABASE_SERVICE_ROLE_KEY` is unavailable or restricted by RLS.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const cleanEmail = String(body?.email || "").trim().toLowerCase();
    const cleanPhone = String(body?.phone || "").replace(/\D/g, "").slice(-10);
    const password = String(body?.password || "");

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const { url, serviceKey, anonKey } = getSupabaseConfig();
    if (!url || (!serviceKey && !anonKey)) {
      const configError = getSupabaseConfigError({ serviceRole: true, anon: true });
      return NextResponse.json(
        { success: false, error: configError || "Supabase configuration missing." },
        { status: 500 }
      );
    }

    const passwordHash = hashPassword(password);
    const nowIso = new Date().toISOString();
    const displayName = cleanEmail.split("@")[0] || "Partner";
    let existingUserRow: any = null;
    let authUserId: string | null = null;
    let adminApiUnavailable = !serviceKey;

    // 1. Check if email already exists in public.users when a real serviceKey is configured
    if (serviceKey) {
      const existingRes = await fetch(
        `${url}/rest/v1/users?email=ilike.${encodeURIComponent(cleanEmail)}&select=id,email,phone,vendors(id)`,
        {
          headers: getSupabaseAuthHeaders(serviceKey),
          cache: "no-store",
        }
      ).catch(() => null);

      if (existingRes?.ok) {
        const rows = await existingRes.json().catch(() => []);
        if (Array.isArray(rows) && rows.length > 0) {
          existingUserRow = rows[0];
          const hasVendor =
            Array.isArray(existingUserRow.vendors) && existingUserRow.vendors.length > 0;
          if (hasVendor) {
            return NextResponse.json(
              {
                success: false,
                error:
                  "An account with this email already exists. Please use Vendor Log In instead.",
              },
              { status: 409 }
            );
          }
          authUserId = existingUserRow.id ? String(existingUserRow.id) : null;
        }
      }
    }

    // 2. Optionally provision/confirm via Supabase Admin API (NEVER calls /auth/v1/signup)
    if (serviceKey && !adminApiUnavailable) {
      if (authUserId) {
        const putRes = await fetch(
          `${url}/auth/v1/admin/users/${encodeURIComponent(authUserId)}`,
          {
            method: "PUT",
            headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
            body: JSON.stringify({
              password,
              email_confirm: true,
              user_metadata: { phone: cleanPhone || "", role: "vendor" },
            }),
          }
        ).catch(() => null);

        if (putRes && (putRes.status === 401 || putRes.status === 403)) {
          adminApiUnavailable = true;
        }
      } else {
        const createRes = await fetch(`${url}/auth/v1/admin/users`, {
          method: "POST",
          headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
          body: JSON.stringify({
            email: cleanEmail,
            password,
            email_confirm: true,
            user_metadata: { phone: cleanPhone || "", role: "vendor" },
          }),
        }).catch(() => null);

        const adminData = createRes ? await createRes.json().catch(() => ({})) : {};
        if (createRes?.ok && adminData?.id) {
          authUserId = String(adminData.id);
        } else if (
          !createRes ||
          createRes.status === 401 ||
          createRes.status === 403
        ) {
          adminApiUnavailable = true;
        } else {
          const foundUser = await findAuthUserByEmail(url, serviceKey, cleanEmail);
          if (foundUser?.id) {
            authUserId = String(foundUser.id);
            await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(authUserId)}`, {
              method: "PUT",
              headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
              body: JSON.stringify({
                password,
                email_confirm: true,
                user_metadata: { phone: cleanPhone || "", role: "vendor" },
              }),
            }).catch(() => null);
          }
        }
      }
    }

    if (!authUserId) {
      authUserId = crypto.randomUUID();
    }

    // 3. Provision user directly via serviceKey REST when available, else fallback to SECURITY DEFINER RPC
    let needsRpcFallback = !serviceKey;
    if (serviceKey) {
      if (existingUserRow?.id) {
        const patchBody: Record<string, any> = {
          password_hash: passwordHash,
          is_active: true,
          is_verified: true,
          email_verified_at: nowIso,
        };
        if (cleanPhone) patchBody.phone = cleanPhone;

        let patchRes = await fetch(
          `${url}/rest/v1/users?id=eq.${encodeURIComponent(existingUserRow.id)}`,
          {
            method: "PATCH",
            headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
            body: JSON.stringify(patchBody),
          }
        ).catch(() => null);

        if (patchRes && !patchRes.ok && cleanPhone) {
          delete patchBody.phone;
          patchRes = await fetch(
            `${url}/rest/v1/users?id=eq.${encodeURIComponent(existingUserRow.id)}`,
            {
              method: "PATCH",
              headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
              body: JSON.stringify(patchBody),
            }
          ).catch(() => null);
        }

        if (patchRes && (patchRes.status === 401 || patchRes.status === 403)) {
          needsRpcFallback = true;
        } else if (!patchRes || !patchRes.ok) {
          const errText = patchRes ? await patchRes.text().catch(() => "") : "";
          if (errText.includes("42501") || errText.toLowerCase().includes("row-level security")) {
            needsRpcFallback = true;
          } else {
            return NextResponse.json(
              { success: false, error: errText || "Could not update partner account." },
              { status: 500 }
            );
          }
        } else {
          authUserId = String(existingUserRow.id);
        }
      } else {
        const insertBody: Record<string, any> = {
          id: authUserId,
          email: cleanEmail,
          password_hash: passwordHash,
          full_name: displayName,
          name: displayName,
          phone: cleanPhone || null,
          is_active: true,
          is_verified: true,
          email_verified_at: nowIso,
        };

        let insertRes = await fetch(`${url}/rest/v1/users`, {
          method: "POST",
          headers: getSupabaseAuthHeaders(serviceKey, {
            "Content-Type": "application/json",
            Prefer: "return=representation",
          }),
          body: JSON.stringify(insertBody),
        }).catch(() => null);

        if (insertRes && !insertRes.ok && cleanPhone) {
          const errText = await insertRes.clone().text().catch(() => "");
          if (errText.includes("users_phone_key") || errText.includes("phone")) {
            insertBody.phone = null;
            insertRes = await fetch(`${url}/rest/v1/users`, {
              method: "POST",
              headers: getSupabaseAuthHeaders(serviceKey, {
                "Content-Type": "application/json",
                Prefer: "return=representation",
              }),
              body: JSON.stringify(insertBody),
            }).catch(() => null);
          }
        }

        if (insertRes && (insertRes.status === 401 || insertRes.status === 403)) {
          needsRpcFallback = true;
        } else if (!insertRes || !insertRes.ok) {
          const errText = insertRes ? await insertRes.text().catch(() => "") : "";
          if (errText.includes("42501") || errText.toLowerCase().includes("row-level security")) {
            needsRpcFallback = true;
          } else {
            return NextResponse.json(
              { success: false, error: errText || "Could not create partner account." },
              { status: 500 }
            );
          }
        } else {
          const inserted = await insertRes.json().catch(() => []);
          if (Array.isArray(inserted) && inserted[0]?.id) {
            authUserId = String(inserted[0].id);
          }
        }
      }

      if (!needsRpcFallback && authUserId) {
        await ensureVendorRoleAssigned(url, serviceKey, authUserId);
      }
    }

    if (needsRpcFallback) {
      const rpcKey = anonKey || serviceKey;
      const rpcResult = await tryRegisterViaRpc(url, rpcKey, {
        id: authUserId,
        email: cleanEmail,
        passwordHash: hashPasswordBcrypt(password),
        fullName: displayName,
        phone: cleanPhone,
      });

      if (!rpcResult.ok) {
        if (rpcResult.conflict) {
          return NextResponse.json(
            { success: false, error: rpcResult.message },
            { status: 409 }
          );
        }
        const configHint = getSupabaseConfigError({ serviceRole: true });
        return NextResponse.json(
          {
            success: false,
            error: rpcResult.notFound
              ? configHint ||
                "Server database key lacks permission to create accounts. Configure SUPABASE_SERVICE_ROLE_KEY or apply migration 20261202000002_direct_registration_rpc.sql."
              : rpcResult.message || "Could not create partner account.",
          },
          { status: 500 }
        );
      }

      if (rpcResult.userId) {
        authUserId = rpcResult.userId;
      }
    }

    // 4. Obtain optional Supabase session only if Admin API was active; never fail or gate on email verification
    let supabaseSession: any = null;
    if (!adminApiUnavailable) {
      const loginCheck = await signInWithSupabaseAuth(cleanEmail, password).catch(() => null);
      if (loginCheck && !loginCheck.error && loginCheck.session?.access_token) {
        supabaseSession = loginCheck.session;
      }
    }

    // 5. Mint partner session JWT and establish vendor session cookies so /vendor/register recognizes the new vendor
    const userRoles = ["vendor", "customer"];
    const jwtToken = signJwtToken({
      userId: authUserId!,
      email: cleanEmail,
      fullName: displayName,
      roles: userRoles,
    });

    const userObj = {
      id: authUserId!,
      email: cleanEmail,
      phone: cleanPhone,
      fullName: displayName,
      name: displayName,
      full_name: displayName,
      roles: userRoles,
      role: "vendor",
      isVerified: true,
    };

    const response = NextResponse.json(
      {
        success: true,
        data: {
          userId: authUserId,
          email: cleanEmail,
          phone: cleanPhone,
          token: jwtToken,
          user: userObj,
          supabaseSession,
        },
      },
      { status: 201 }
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
    response.cookies.set("user_role", "vendor", {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge,
      path: "/",
    });
    response.cookies.set("user_data", JSON.stringify(userObj), {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge,
      path: "/",
    });

    return response;
  } catch (err: any) {
    console.error("[PartnerSignup] Error caught:", err?.message, err?.cause || err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Unexpected error during partner signup.",
        details: String(err?.cause || err),
      },
      { status: 500 }
    );
  }
}
