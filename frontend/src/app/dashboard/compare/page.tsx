import { redirect } from "next/navigation";

export default function LegacyUserDashboardRedirectPage() {
  redirect("/user/dashboard/saved-vendors");
}

