"use client";

import { UniversalVendorDashboard } from "@/components/vendor/photographer/PhotographerVendorDashboard";

interface UnifiedVendorDashboardProps {
  categoryKey?: string;
  initialTab?: string | null;
}

export function UnifiedVendorDashboard({}: UnifiedVendorDashboardProps) {
  return <UniversalVendorDashboard />;
}
