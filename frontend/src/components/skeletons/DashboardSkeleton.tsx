import React from "react";

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-white animate-pulse p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div className="h-8 w-48 bg-[#F3F4F6] rounded-xl" />
          <div className="h-10 w-32 bg-[#F3F4F6] rounded-full" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white p-5 rounded-2xl border border-[#E5E7EB] space-y-2">
              <div className="h-4 w-20 bg-[#F3F4F6] rounded" />
              <div className="h-7 w-16 bg-[#F3F4F6] rounded" />
            </div>
          ))}
        </div>

        <div className="bg-white p-6 rounded-3xl border border-[#E5E7EB] space-y-4">
          <div className="h-6 w-36 bg-[#F3F4F6] rounded" />
          <div className="h-32 w-full bg-[#F3F4F6] rounded-xl" />
        </div>
      </div>
    </div>
  );
}
