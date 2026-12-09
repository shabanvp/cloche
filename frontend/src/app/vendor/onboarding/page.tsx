import { redirect } from "next/navigation";

export default function LegacyVendorOnboardingPage() {
  redirect("/vendor/register");
}
