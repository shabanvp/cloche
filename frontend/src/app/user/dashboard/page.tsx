import { cookies } from "next/headers";
import { getSession } from "@/app/actions/auth";
import { UserDashboardClient } from "@/components/UserDashboardClient";

export const metadata = {
  title: "User Dashboard - Cloche",
  description: "Personal wedding command desk, saved vendors, checklist, budget planner and enquiries.",
};

export default async function UserDashboardPage() {
  const [session, cookieStore] = await Promise.all([getSession(), cookies()]);
  let initialUser: { id?: string; name?: string; email?: string } | null = null;

  if (session?.token) {
    try {
      const rawUserData = cookieStore.get("user_data")?.value;
      if (rawUserData) {
        const parsed = JSON.parse(decodeURIComponent(rawUserData));
        if (parsed && typeof parsed === "object") {
          initialUser = {
            id: parsed.id ? String(parsed.id) : undefined,
            name: parsed.fullName || parsed.name ? String(parsed.fullName || parsed.name).trim() : undefined,
            email: parsed.email ? String(parsed.email).trim() : undefined,
          };
        }
      }
    } catch {
      initialUser = null;
    }
  }

  return <UserDashboardClient initialUser={initialUser} />;
}
