import type { ReactNode } from "react";

export default function VendorMarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0F4C45] px-4 py-6 sm:px-8 sm:py-8">
      <div className="max-w-6xl mx-auto rounded-2xl bg-[#FFFFFF] text-[#0F4C45] border border-[#C49A45]/25 p-5 sm:p-8">
        {children}
      </div>
    </div>
  );
}
