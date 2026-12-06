import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json(
    {
      success: true,
      statusCode: 200,
      message: "Logged out successfully",
    },
    { status: 200 }
  );

  const cookiesToClear: Array<{ name: string; httpOnly: boolean }> = [
    { name: AUTH_COOKIE_NAME, httpOnly: true },
    { name: "auth_token", httpOnly: true },
    { name: "user_role", httpOnly: false },
    { name: "user_data", httpOnly: false },
    { name: "adminToken", httpOnly: false },
  ];

  for (const c of cookiesToClear) {
    response.cookies.set({
      name: c.name,
      value: "",
      httpOnly: c.httpOnly,
      expires: new Date(0),
      path: "/",
    });
  }

  return response;
}
