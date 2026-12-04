import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, SESSION_EXPIRY_DAYS, hashPassword, hashPasswordBcrypt, signJwtToken } from "@/lib/auth";
import {
  getSupabaseAuthHeaders,
  getSupabaseConfig,
  getSupabaseConfigError,
  signUpWithSupabaseAuth,
} from "@/lib/supabase";

async function tryRegisterCustomerViaRpc(
  url: string,
  apiKey: string,
  payload: {
    id: string;
    email: string;
    passwordHash: string;
    fullName: string;
    phone: string | null;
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
      p_phone: payload.phone,
      p_role: "customer",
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
          "An account with this email address already exists. Please log in instead.",
      };
    }
    return { ok: false, message: rpcJson?.message || "Could not create user account." };
  }
  return {
    ok: true,
    userId: rpcJson?.user_id ? String(rpcJson.user_id) : payload.id,
  };
}

export async function POST(req: Request) {
  const logPrefix = "[AUTH_SIGNUP_API]";

  try {
    const body = await req.json();
    const { email, password, fullName, phone } = body;

    if (!email || !password || !fullName) {
      return NextResponse.json(
        {
          success: false,
          statusCode: 400,
          error: {
            code: "VALIDATION_ERROR",
            message: "Email, password, and full name are required.",
          },
        },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanName = String(fullName).trim();
    const cleanPhone = phone ? String(phone).trim() : null;

    const { url, serviceKey, anonKey } = getSupabaseConfig();
    const configError = getSupabaseConfigError({ anon: true });

    if (configError || (!serviceKey && !anonKey)) {
      return NextResponse.json(
        {
          success: false,
          statusCode: 503,
          error: {
            code: "CONFIG_ERROR",
            message: configError || "Supabase configuration missing.",
          },
        },
        { status: 503 }
      );
    }

    // Step 1: Check for existing account in public.users when serviceKey is configured
    if (serviceKey) {
      const existingRes = await fetch(
        `${url}/rest/v1/users?email=ilike.${encodeURIComponent(cleanEmail)}&select=id&limit=1`,
        {
          headers: getSupabaseAuthHeaders(serviceKey),
          cache: "no-store",
        }
      ).catch(() => null);

      if (existingRes?.ok) {
        const existingRows = await existingRes.json().catch(() => []);
        if (Array.isArray(existingRows) && existingRows.length > 0) {
          return NextResponse.json(
            {
              success: false,
              statusCode: 409,
              error: {
                code: "EMAIL_EXISTS",
                message: "An account with this email address already exists. Please log in instead.",
              },
            },
            { status: 409 }
          );
        }
      }
    }

    // Step 2: Optionally create confirmed Supabase Auth user via Admin API (never sends verification email)
    let authUserId: string | null = null;
    if (serviceKey) {
      const authResult = await signUpWithSupabaseAuth(cleanEmail, password, {
        full_name: cleanName,
        role: "customer",
      });
      if (authResult.error) {
        const errMsg = authResult.error.message || "User creation failed.";
        if (errMsg.toLowerCase().includes("already registered")) {
          return NextResponse.json(
            {
              success: false,
              statusCode: 409,
              error: {
                code: "EMAIL_EXISTS",
                message: "An account with this email address already exists. Please log in instead.",
              },
            },
            { status: 409 }
          );
        }
      }
      if (authResult.user?.id) {
        authUserId = String(authResult.user.id);
      }
    }

    if (!authUserId) {
      authUserId = crypto.randomUUID();
    }

    const passwordHash = hashPassword(password);
    const nowIso = new Date().toISOString();
    let userId = authUserId;
    let needsRpcFallback = !serviceKey;

    // Step 3: Insert user directly as active & verified via serviceKey, or fallback to SECURITY DEFINER RPC
    if (serviceKey) {
      const userPayload: Record<string, any> = {
        id: authUserId,
        email: cleanEmail,
        password_hash: passwordHash,
        full_name: cleanName,
        name: cleanName,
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
        body: JSON.stringify(userPayload),
      }).catch(() => null);

      if (insertRes && !insertRes.ok && cleanPhone) {
        const errText = await insertRes.clone().text().catch(() => "");
        if (errText.includes("users_phone_key") || errText.includes("phone")) {
          userPayload.phone = null;
          insertRes = await fetch(`${url}/rest/v1/users`, {
            method: "POST",
            headers: getSupabaseAuthHeaders(serviceKey, {
              "Content-Type": "application/json",
              Prefer: "return=representation",
            }),
            body: JSON.stringify(userPayload),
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
          console.error(`${logPrefix} User creation failed:`, errText);
          return NextResponse.json(
            {
              success: false,
              statusCode: 500,
              error: {
                code: "CUSTOM_DB_INSERT_FAILED",
                message: errText || "Could not create user account.",
              },
            },
            { status: 500 }
          );
        }
      } else {
        const inserted = await insertRes.json().catch(() => []);
        userId = String((Array.isArray(inserted) && inserted[0]?.id) || authUserId);

        // Assign customer role
        const roleRes = await fetch(`${url}/rest/v1/roles?name=eq.customer&select=id&limit=1`, {
          headers: getSupabaseAuthHeaders(serviceKey),
          cache: "no-store",
        }).catch(() => null);
        let roleId: string | null = null;
        if (roleRes?.ok) {
          const roles = await roleRes.json().catch(() => []);
          if (Array.isArray(roles) && roles[0]?.id) roleId = String(roles[0].id);
        }
        if (!roleId) {
          const createRoleRes = await fetch(`${url}/rest/v1/roles`, {
            method: "POST",
            headers: getSupabaseAuthHeaders(serviceKey, {
              "Content-Type": "application/json",
              Prefer: "return=representation",
            }),
            body: JSON.stringify({ name: "customer", description: "Customer role" }),
          }).catch(() => null);
          if (createRoleRes?.ok) {
            const created = await createRoleRes.json().catch(() => []);
            if (Array.isArray(created) && created[0]?.id) roleId = String(created[0].id);
          }
        }
        if (roleId) {
          await fetch(`${url}/rest/v1/user_roles`, {
            method: "POST",
            headers: getSupabaseAuthHeaders(serviceKey, {
              "Content-Type": "application/json",
              Prefer: "return=minimal",
            }),
            body: JSON.stringify({ user_id: userId, role_id: roleId }),
          }).catch(() => null);
        }
      }
    }

    if (needsRpcFallback) {
      const rpcKey = anonKey || serviceKey;
      const rpcResult = await tryRegisterCustomerViaRpc(url, rpcKey, {
        id: authUserId,
        email: cleanEmail,
        passwordHash: hashPasswordBcrypt(password),
        fullName: cleanName,
        phone: cleanPhone,
      });

      if (!rpcResult.ok) {
        if (rpcResult.conflict) {
          return NextResponse.json(
            {
              success: false,
              statusCode: 409,
              error: { code: "EMAIL_EXISTS", message: rpcResult.message },
            },
            { status: 409 }
          );
        }
        const serviceHint = getSupabaseConfigError({ serviceRole: true });
        return NextResponse.json(
          {
            success: false,
            statusCode: 500,
            error: {
              code: "CUSTOM_DB_INSERT_FAILED",
              message: rpcResult.notFound
                ? serviceHint ||
                  "Server database key lacks permission to create accounts. Configure SUPABASE_SERVICE_ROLE_KEY or apply migration 20261202000002_direct_registration_rpc.sql."
                : rpcResult.message || "Could not create user account.",
            },
          },
          { status: 500 }
        );
      }

      if (rpcResult.userId) {
        userId = rpcResult.userId;
      }
    }

    // Step 4: Issue immediate Cloche JWT session
    const userRoles = ["customer"];
    const jwtToken = signJwtToken({
      userId,
      email: cleanEmail,
      fullName: cleanName,
      roles: userRoles,
    });

    const userObj = {
      id: userId,
      supabaseUserId: authUserId,
      email: cleanEmail,
      fullName: cleanName,
      name: cleanName,
      full_name: cleanName,
      phone: cleanPhone || "",
      roles: userRoles,
      role: "user",
      isVerified: true,
    };

    const response = NextResponse.json(
      {
        success: true,
        statusCode: 201,
        message: "Account created successfully! Your account is active and ready to use.",
        data: {
          user: userObj,
          token: jwtToken,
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
    response.cookies.set("user_role", "user", {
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
    console.error(`${logPrefix} CRITICAL ERROR:`, err);
    return NextResponse.json(
      { success: false, statusCode: 500, error: { code: "SERVER_ERROR", message: err.message } },
      { status: 500 }
    );
  }
}
