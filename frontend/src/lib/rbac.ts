/**
 * CLOCHE WEDDING PLATFORM - ROLE-BASED ACCESS CONTROL (RBAC) GUARDS
 * File: frontend/src/lib/rbac.ts
 */

import { verifyJwtToken, TokenPayload } from "./auth";

export type RoleName = "super_admin" | "admin" | "vendor" | "customer";

export interface AuthenticatedUser extends TokenPayload {
  id: string;
}

/**
 * Extract authenticated user from Authorization header, custom headers, or auth cookies
 */
export function getAuthenticatedUser(request: Request | { cookies?: any; headers?: any }): AuthenticatedUser | null {
  const candidates: string[] = [];

  const parseCookieStr = (cookieStr: string) => {
    const map: Record<string, string> = {};
    if (!cookieStr || typeof cookieStr !== "string") return map;
    cookieStr.split(";").forEach((part) => {
      const idx = part.indexOf("=");
      if (idx > 0) {
        const key = part.slice(0, idx).trim();
        const val = part.slice(idx + 1).trim();
        map[key] = val;
      }
    });
    return map;
  };

  // 1. Collect tokens from signed header/cookie channels only (never trust unsigned x-user-id / user_data)
  if ("headers" in request && typeof request.headers?.get === "function") {
    const xToken = request.headers.get("x-auth-token");
    if (xToken && xToken.trim()) candidates.push(xToken.trim());

    const authHeader = request.headers.get("authorization");
    if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
      const bearer = authHeader.substring(7).trim();
      if (bearer) candidates.push(bearer);
    }

    const cookieHeader = request.headers.get("cookie");
    if (cookieHeader) {
      const cm = parseCookieStr(cookieHeader);
      if (cm["cloche_auth_token"]) candidates.push(cm["cloche_auth_token"]);
      if (cm["auth_token"]) candidates.push(cm["auth_token"]);
    }
  }

  // 2. Collect tokens from Next.js request.cookies object
  if ("cookies" in request) {
    const reqCookies = (request as any).cookies;
    if (typeof reqCookies?.get === "function") {
      const c1 = reqCookies.get("cloche_auth_token")?.value;
      const c2 = reqCookies.get("auth_token")?.value;
      if (c1) candidates.push(c1);
      if (c2) candidates.push(c2);
    } else if (typeof reqCookies === "string") {
      const cm = parseCookieStr(reqCookies);
      if (cm["cloche_auth_token"]) candidates.push(cm["cloche_auth_token"]);
      if (cm["auth_token"]) candidates.push(cm["auth_token"]);
    }
  }

  // 3. Only accept cryptographically verified HMAC-SHA256 tokens
  for (const cand of candidates) {
    const payload = verifyJwtToken(cand);
    if (payload && payload.userId) {
      return {
        ...payload,
        id: payload.userId,
      };
    }
  }

  return null;
}

/**
 * Check if authenticated user has any of the target roles
 */
export function hasRole(user: AuthenticatedUser | null, allowedRoles: RoleName[]): boolean {
  if (!user || !user.roles || !Array.isArray(user.roles)) return false;
  if (user.roles.includes("super_admin")) return true;
  return allowedRoles.some((role) => user.roles.includes(role));
}

/**
 * RBAC Guard for API routes. Returns null if authorized, or a 401/403 Response if rejected.
 */
export function requireAuth(
  request: Request,
  allowedRoles?: RoleName[]
): { user: AuthenticatedUser | null; response: Response | null } {
  const user = getAuthenticatedUser(request);

  if (!user) {
    return {
      user: null,
      response: new Response(
        JSON.stringify({
          success: false,
          statusCode: 401,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication token missing or invalid. Please log in.",
          },
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      ),
    };
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasRole(user, allowedRoles)) {
    return {
      user,
      response: new Response(
        JSON.stringify({
          success: false,
          statusCode: 403,
          error: {
            code: "FORBIDDEN",
            message: `Access denied. Requires one of the following roles: [${allowedRoles.join(", ")}]`,
          },
        }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      ),
    };
  }

  return { user, response: null };
}
