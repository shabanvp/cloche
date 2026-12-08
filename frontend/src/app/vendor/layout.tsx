"use client";

import { ReactNode, useEffect } from "react";
import { usePathname } from "next/navigation";
import { VendorToast } from "@/components/VendorToast";
import { ErrorBoundary } from "@/components/ErrorBoundaryFallback";

export default function VendorLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "";
  const isAuthPage =
    pathname.startsWith("/vendor/login") ||
    pathname.startsWith("/vendor/register") ||
    pathname.startsWith("/vendor/verify-email");

  useEffect(() => {
    if (isAuthPage || typeof document === "undefined") return;
    const prevBg = document.body.style.backgroundColor;
    document.body.style.backgroundColor = "#0F4C45";
    return () => {
      document.body.style.backgroundColor = prevBg;
    };
  }, [isAuthPage]);

  return (
    <div className="min-h-screen bg-[#0F4C45] text-[#FFFFFF] font-sans">
      <ErrorBoundary
        title="Vendor Portal Issue"
        message="Something went wrong while loading this vendor section. Please refresh or try again."
      >
        <main className="w-full">
          {children}
        </main>
      </ErrorBoundary>
      <VendorToast />
    </div>
  );
}
