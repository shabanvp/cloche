import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, SESSION_EXPIRY_DAYS, hashPassword, signJwtToken } from "@/lib/auth";
import {
  getSupabaseAuthHeaders,
  getSupabaseConfig,
  getSupabaseConfigError,
  signUpWithSupabaseAuth,
} from "@/lib/supabase";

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
    const apiKey = serviceKey || anonKey;
    const configError = getSupabaseConfigError({ anon: true });

    if (configError || !apiKey) {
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

    // Step 1: Check for existing account in public.users
    const existingRes = await fetch(
      `${url}/rest/v1/users?email=ilike.${encodeURIComponent(cleanEmail)}&select=id&limit=1`,
      {
        headers: getSupabaseAuthHeaders(apiKey),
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

    // Step 3: Insert user directly as active & verified (no email verification needed)
    const nowIso = new Date().toISOString();
    const userPayload: Record<string, any> = {
      id: authUserId,
      email: cleanEmail,
      password_hash: hashPassword(password),
      full_name: cleanName,
      name: cleanName,
      phone: cleanPhone || null,
      is_active: true,
      is_verified: true,
      email_verified_at: nowIso,
    };

    let insertRes = await fetch(`${url}/rest/v1/users`, {
      method: "POST",
      headers: getSupabaseAuthHeaders(apiKey, {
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
          headers: getSupabaseAuthHeaders(apiKey, {
            "Content-Type": "application/json",
            Prefer: "return=representation",
          }),
          body: JSON.stringify(userPayload),
        }).catch(() => null);
      }
    }

    if (!insertRes || !insertRes.ok) {
      const errText = insertRes ? await insertRes.text().catch(() => "") : "Database unreachable";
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

    const inserted = await insertRes.json().catch(() => []);
    const userId = String((Array.isArray(inserted) && inserted[0]?.id) || authUserId);

    // Step 4: Assign customer role
    const roleRes = await fetch(`${url}/rest/v1/roles?name=eq.customer&select=id&limit=1`, {
      headers: getSupabaseAuthHeaders(apiKey),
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
        headers: getSupabaseAuthHeaders(apiKey, {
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
        headers: getSupabaseAuthHeaders(apiKey, {
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        }),
        body: JSON.stringify({ user_id: userId, role_id: roleId }),
      }).catch(() => null);
    }

    // Step 5: Issue immediate Cloche JWT session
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
