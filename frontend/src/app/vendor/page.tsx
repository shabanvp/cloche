import { cookies } from "next/headers";
import { UniversalVendorDashboard } from "@/components/vendor/photographer/PhotographerVendorDashboard";
import { requireAuthenticatedPhotographer } from "@/lib/photographerAuth";
import { getVendorDashboardBootstrap } from "@/lib/photographerData";

export default async function VendorDashboardPage() {
  let initialBootstrap = null;
  let initialAuthGate = null;

  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore
      .getAll()
      .map((c) => `${c.name}=${encodeURIComponent(c.value)}`)
      .join("; ");

    if (cookieHeader) {
      const req = new Request("http://localhost/vendor/dashboard", {
        headers: { cookie: cookieHeader },
      });
      const { context, response } = await requireAuthenticatedPhotographer(req);
      if (context) {
        initialBootstrap = await getVendorDashboardBootstrap(context).catch(() => null);
      } else if (response && response.status === 403) {
        const gateData = await response.json().catch(() => null);
        if (gateData?.approvalStatus) {
          initialAuthGate = {
            approvalStatus: gateData.approvalStatus,
            code: gateData.code || "VENDOR_PENDING_APPROVAL",
            message:
              gateData.error ||
              "Your vendor application is pending admin approval.",
            businessName: gateData.businessName,
            categoryName: gateData.categoryName,
            onboardingStage: gateData.onboardingStage,
          };
        }
      }
    }
  } catch {
    initialBootstrap = null;
  }

  return (
    <UniversalVendorDashboard
      initialBootstrap={initialBootstrap as any}
      initialAuthGate={initialAuthGate}
    />
  );
}
