import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";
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

/**
 * Robust, rate-limit-free pre-registration endpoint for the Partner Onboarding flow.
 * - Creates/synchronizes confirmed Supabase Auth accounts server-side via the Admin API.
 * - Zero transactional confirmation emails -> Zero rate limits.
 * - If a vendor or user email already exists, it seamlessly synchronizes the new password
 *   and ensures vendor role/credentials are up to date, eliminating "Invalid login credentials"
 *   traps during vendor registration.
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
    let authUserId: string | null = null;
    let adminApiUnavailable = !serviceKey;

    // 1. Check if user already exists in public.users when serviceKey is configured
    if (serviceKey) {
      const existingRes = await fetch(
        `${url}/rest/v1/users?email=ilike.${encodeURIComponent(cleanEmail)}&select=id,email`,
        {
          headers: getSupabaseAuthHeaders(serviceKey),
          cache: "no-store",
        }
      ).catch(() => null);

      if (existingRes && existingRes.ok) {
        const rows = await existingRes.json().catch(() => []);
        if (Array.isArray(rows) && rows.length > 0) {
          authUserId = rows[0]?.id || null;
        }
      }
    }

    // 2. If user already exists in public.users, sync their password in auth.users and public.users
    if (authUserId && serviceKey) {
      const adminUpdateRes = await fetch(
        `${url}/auth/v1/admin/users/${encodeURIComponent(authUserId)}`,
        {
          method: "PUT",
          headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
          body: JSON.stringify({
            password,
            email_confirm: true,
            user_metadata: {
              phone: cleanPhone || "",
              role: "vendor",
            },
          }),
        }
      ).catch(() => null);

      if (adminUpdateRes && (adminUpdateRes.status === 401 || adminUpdateRes.status === 403)) {
        adminApiUnavailable = true;
      } else if (!adminUpdateRes || !adminUpdateRes.ok) {
        // User was in public.users but not in auth.users with the same ID: try creating or finding exact email match
        const adminCreateWithIdRes = await fetch(`${url}/auth/v1/admin/users`, {
          method: "POST",
          headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
          body: JSON.stringify({
            id: authUserId,
            email: cleanEmail,
            password,
            email_confirm: true,
            user_metadata: {
              phone: cleanPhone || "",
              role: "vendor",
            },
          }),
        }).catch(() => null);

        if (
          adminCreateWithIdRes &&
          (adminCreateWithIdRes.status === 401 || adminCreateWithIdRes.status === 403)
        ) {
          adminApiUnavailable = true;
        } else if (!adminCreateWithIdRes || !adminCreateWithIdRes.ok) {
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

      if (!adminApiUnavailable && authUserId) {
        await fetch(`${url}/rest/v1/users?id=eq.${encodeURIComponent(authUserId)}`, {
          method: "PATCH",
          headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
          body: JSON.stringify({
            password_hash: passwordHash,
            phone: cleanPhone || null,
            is_active: true,
            is_verified: true,
          }),
        }).catch(() => null);

        const loginCheck = await signInWithSupabaseAuth(cleanEmail, password);
        return NextResponse.json(
          {
            success: true,
            data: {
              userId: authUserId,
              email: cleanEmail,
              phone: cleanPhone,
              supabaseSession: loginCheck.session || null,
            },
          },
          { status: 200 }
        );
      }
    }

    // 3. Create or synchronize user in auth.users via Admin API when available
    if (serviceKey && !adminApiUnavailable) {
      const adminCreateRes = await fetch(`${url}/auth/v1/admin/users`, {
        method: "POST",
        headers: getSupabaseAuthHeaders(serviceKey, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          email: cleanEmail,
          password,
          email_confirm: true,
          user_metadata: {
            phone: cleanPhone || "",
            role: "vendor",
          },
        }),
      }).catch(() => null);

      const adminData = adminCreateRes ? await adminCreateRes.json().catch(() => ({})) : {};
      const adminErrorMsg = String(
        adminData?.msg || adminData?.message || adminData?.error_description || ""
      );

      if (adminCreateRes?.ok && adminData?.id) {
        authUserId = String(adminData.id);
      } else if (
        adminCreateRes &&
        (adminCreateRes.status === 401 || adminCreateRes.status === 403)
      ) {
        adminApiUnavailable = true;
      } else {
        // User may already exist in auth.users without a public.users row
        const foundUser = await findAuthUserByEmail(url, serviceKey, cleanEmail);
        if (foundUser?.id) {
          authUserId = String(foundUser.id);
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
          if (!putRes || !putRes.ok) {
            return NextResponse.json(
              {
                success: false,
                error: "An account with this email already exists. Please use Vendor Log In instead.",
              },
              { status: 409 }
            );
          }
        } else {
          return NextResponse.json(
            {
              success: false,
              error: adminErrorMsg || "Could not create partner account. Please try again.",
            },
            { status: adminCreateRes && adminCreateRes.status >= 400 ? adminCreateRes.status : 400 }
          );
        }
      }
    }

    // 4. Fallback to public Supabase signup if Admin API is unavailable
    if (adminApiUnavailable) {
      if (!anonKey) {
        return NextResponse.json(
          {
            success: false,
            error: "Partner signup is temporarily unavailable due to server configuration.",
          },
          { status: 503 }
        );
      }

      const signupRes = await fetch(`${url}/auth/v1/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: anonKey,
        },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          data: {
            phone: cleanPhone || "",
            role: "vendor",
          },
          options: {
            emailRedirectTo: "https://cloche-six.vercel.app/auth/callback",
          },
        }),
      });
      const signupData = await signupRes.json().catch(() => ({}));
      if (!signupRes.ok) {
        const rawMsg = String(
          signupData?.msg ||
            signupData?.message ||
            signupData?.error_description ||
            "Could not create partner account."
        );
        const lower = rawMsg.toLowerCase();
        if (lower.includes("already") || lower.includes("registered")) {
          return NextResponse.json(
            {
              success: false,
              error: "An account with this email already exists. Please use Vendor Log In instead.",
            },
            { status: 409 }
          );
        }
        return NextResponse.json(
          {
            success: false,
            error: lower.includes("rate limit")
              ? "Too many signup attempts. Please wait a minute and try again."
              : rawMsg,
          },
          { status: signupRes.status >= 400 ? signupRes.status : 400 }
        );
      }

      const createdUser = signupData?.user || signupData;
      // Supabase returns 200 with identities: [] when the email is already registered (anti-enumeration)
      if (Array.isArray(createdUser?.identities) && createdUser.identities.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: "An account with this email already exists. Please use Vendor Log In instead.",
          },
          { status: 409 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          data: {
            userId: createdUser?.id || null,
            email: cleanEmail,
            phone: cleanPhone,
            requiresEmailVerification: !signupData?.session,
            supabaseSession: signupData?.session || null,
          },
        },
        { status: 201 }
      );
    }

    // 5. Ensure matching public.users row exists cleanly with hashed password
    if (serviceKey && authUserId) {
      await fetch(`${url}/rest/v1/users?on_conflict=email`, {
        method: "POST",
        headers: getSupabaseAuthHeaders(serviceKey, {
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        }),
        body: JSON.stringify({
          id: authUserId,
          email: cleanEmail,
          password_hash: passwordHash,
          phone: cleanPhone || null,
          is_active: true,
          is_verified: true,
        }),
      }).catch(() => null);
    }

    // 6. Verify credentials immediately and return session so client doesn't fail signInWithPassword
    const loginCheck = await signInWithSupabaseAuth(cleanEmail, password);
    if (loginCheck.error && /email not confirmed/i.test(loginCheck.error.message)) {
      return NextResponse.json(
        {
          success: true,
          data: {
            userId: authUserId,
            email: cleanEmail,
            phone: cleanPhone,
            requiresEmailVerification: true,
            supabaseSession: null,
          },
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          userId: authUserId || loginCheck.user?.id || null,
          email: cleanEmail,
          phone: cleanPhone,
          supabaseSession: loginCheck.session || null,
        },
      },
      { status: 201 }
    );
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
