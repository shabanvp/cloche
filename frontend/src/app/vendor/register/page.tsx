import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/app/actions/auth";
import { VendorRegistrationWizard } from "@/components/vendor/registration/VendorRegistrationWizard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vendor Registration",
  description: "Create your CLOCHE vendor profile and showcase your wedding business to couples.",
};

export default async function VendorRegisterPage() {
  const session = await getSession();
  if (!session?.token) {
    redirect("/signup?account_type=vendor");
  }

  return <VendorRegistrationWizard />;
}
