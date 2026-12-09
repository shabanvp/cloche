import { redirect } from "next/navigation";

export default function LegacyVendorRedirectPage() {
  redirect("/vendor/dashboard?tab=collections");
}

