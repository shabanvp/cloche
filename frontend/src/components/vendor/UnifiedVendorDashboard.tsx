"use client";

import { UniversalVendorDashboard } from "@/components/vendor/photographer/PhotographerVendorDashboard";
import type { PhotographerTab } from "@/components/vendor/photographer/types";

interface UnifiedVendorDashboardProps {
  categoryKey?: string;
  initialTab?: PhotographerTab | string | null;
}

export function UnifiedVendorDashboard({ initialTab }: UnifiedVendorDashboardProps) {
  return <UniversalVendorDashboard initialTab={initialTab as PhotographerTab | null} />;
}
