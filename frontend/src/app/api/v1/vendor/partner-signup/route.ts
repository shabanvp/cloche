import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, SESSION_EXPIRY_DAYS, hashPassword, signJwtToken } from "@/lib/auth";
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

/**
 * Direct, verification-free partner account registration endpoint.
 * - Never triggers confirmation emails or requires inbox email verification.
 * - Synchronizes Supabase Auth silently only when Admin API is available (email_confirm: true).
 * - Always provisions/updates public.users (is_verified: true), assigns vendor role,
 *   and issues an immediate Cloche JWT session so registration never stalls.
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
    const dbKey = serviceKey || anonKey;
    if (!url || !dbKey) {
      const configError = getSupabaseConfigError({ serviceRole: true, anon: true });
      return NextResponse.json(
        { success: false, error: configError || "Supabase configuration missing." },
        { status: 500 }
      );
    }

    const passwordHash = hashPassword(password);
    const nowIso = new Date().toISOString();
    let existingUserRow: any = null;
    let authUserId: string | null = null;
    let adminApiUnavailable = !serviceKey;

    // 1. Check if email already exists in public.users (along with any vendor record)
    const existingRes = await fetch(
      `${url}/rest/v1/users?email=ilike.${encodeURIComponent(cleanEmail)}&select=id,email,phone,vendors(id)`,
      {
        headers: getSupabaseAuthHeaders(dbKey),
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

    // 3. Provision or update user directly in public.users (active & verified immediately)
    if (!authUserId) {
      authUserId = crypto.randomUUID();
    }

    const displayName = cleanEmail.split("@")[0] || "Partner";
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
          headers: getSupabaseAuthHeaders(dbKey, { "Content-Type": "application/json" }),
          body: JSON.stringify(patchBody),
        }
      ).catch(() => null);

      if (patchRes && !patchRes.ok && cleanPhone) {
        delete patchBody.phone;
        patchRes = await fetch(
          `${url}/rest/v1/users?id=eq.${encodeURIComponent(existingUserRow.id)}`,
          {
            method: "PATCH",
            headers: getSupabaseAuthHeaders(dbKey, { "Content-Type": "application/json" }),
            body: JSON.stringify(patchBody),
          }
        ).catch(() => null);
      }

      if (!patchRes || !patchRes.ok) {
        const errText = patchRes ? await patchRes.text().catch(() => "") : "Database unreachable";
        return NextResponse.json(
          { success: false, error: errText || "Could not update partner account." },
          { status: 500 }
        );
      }
      authUserId = String(existingUserRow.id);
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
        headers: getSupabaseAuthHeaders(dbKey, {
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
            headers: getSupabaseAuthHeaders(dbKey, {
              "Content-Type": "application/json",
              Prefer: "return=representation",
            }),
            body: JSON.stringify(insertBody),
          }).catch(() => null);
        }
      }

      if (!insertRes || !insertRes.ok) {
        const errText = insertRes ? await insertRes.text().catch(() => "") : "Database unreachable";
        return NextResponse.json(
          { success: false, error: errText || "Could not create partner account." },
          { status: 500 }
        );
      }

      const inserted = await insertRes.json().catch(() => []);
      if (Array.isArray(inserted) && inserted[0]?.id) {
        authUserId = String(inserted[0].id);
      }
    }

    await ensureVendorRoleAssigned(url, dbKey, authUserId);

    // 4. Obtain optional Supabase session only if Admin API was active; never fail or gate on email verification
    let supabaseSession: any = null;
    if (!adminApiUnavailable) {
      const loginCheck = await signInWithSupabaseAuth(cleanEmail, password).catch(() => null);
      if (loginCheck && !loginCheck.error && loginCheck.session?.access_token) {
        supabaseSession = loginCheck.session;
      }
    }

    // 5. Mint immediate Cloche JWT session and cookies
    const userRoles = ["vendor", "customer"];
    const jwtToken = signJwtToken({
      userId: authUserId,
      email: cleanEmail,
      fullName: displayName,
      roles: userRoles,
    });

    const userObj = {
      id: authUserId,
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
    response.cookies.set("user_data", encodeURIComponent(JSON.stringify(userObj)), {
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
