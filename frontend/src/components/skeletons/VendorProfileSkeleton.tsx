"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, MapPin, Star } from "lucide-react";
import { readPendingVendorPreview, type PendingVendorPreview } from "@/lib/vendorPreviewStore";

export function VendorProfileSkeleton() {
  const router = useRouter();
  const [preview, setPreview] = useState<PendingVendorPreview | null>(() => readPendingVendorPreview());

  useEffect(() => {
    if (!preview) {
      setPreview(readPendingVendorPreview());
    }
  }, [preview]);

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/vendors");
    }
  };

  if (preview) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#1F2937]">
        {/* Mobile Hero Preview */}
        <div className="lg:hidden relative h-[280px] w-full bg-[#0F4C45] overflow-hidden">
          {preview.image ? (
            <img src={preview.image} alt={preview.name} className="h-full w-full object-cover" />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-black/30" />
          <div className="absolute top-4 left-4 z-10">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Back"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Desktop Hero Preview */}
        <div className="hidden lg:block w-[min(94vw,1320px)] mx-auto pt-6 px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-12 gap-8 items-start">
            <div className="col-span-7 relative w-full h-[460px] rounded-2xl overflow-hidden shadow-md bg-[#0F4C45]">
              {preview.image ? (
                <img src={preview.image} alt={preview.name} className="h-full w-full object-cover" />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
              <button
                type="button"
                onClick={handleBack}
                aria-label="Back"
                className="absolute top-4 left-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            </div>
            <div className="col-span-5 space-y-4 pt-2">
              {preview.category && (
                <span className="inline-block rounded-full bg-[#0F4C45]/10 px-3 py-1 text-xs font-semibold text-[#0F4C45]">
                  {preview.category}
                </span>
              )}
              <h1 className="font-serif text-3xl font-bold text-[#0F4C45]">{preview.name}</h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-[#4B5563]">
                {preview.city && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-[#C49A45]" />
                    {preview.city}
                  </span>
                )}
                {Number(preview.rating || 0) > 0 && (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0F4C45]">
                    <Star className="h-4 w-4 fill-[#C49A45] text-[#C49A45]" />
                    {Number(preview.rating).toFixed(1)}
                  </span>
                )}
              </div>
              {preview.startingPrice && (
                <p className="text-lg font-bold text-[#0F4C45]">{preview.startingPrice}</p>
              )}
              <div className="h-28 w-full rounded-2xl bg-white border border-[#E8DFD1] animate-pulse" />
            </div>
          </div>
        </div>

        {/* Mobile Title + Progressive Body */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-4">
          <div className="lg:hidden space-y-2">
            {preview.category && (
              <span className="inline-block rounded-full bg-[#0F4C45]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F4C45]">
                {preview.category}
              </span>
            )}
            <h1 className="font-serif text-2xl font-bold text-[#0F4C45]">{preview.name}</h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#4B5563]">
              {preview.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#C49A45]" />
                  {preview.city}
                </span>
              )}
              {preview.startingPrice && (
                <span className="font-bold text-[#0F4C45]">{preview.startingPrice}</span>
              )}
            </div>
          </div>
          <div className="h-24 w-full rounded-2xl bg-white border border-[#E8DFD1] animate-pulse" />
          <div className="h-36 w-full rounded-2xl bg-white border border-[#E8DFD1] animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] animate-pulse">
      <div className="lg:hidden h-[280px] w-full bg-[#0F4C45]/15" />
      <div className="hidden lg:block w-[min(94vw,1320px)] mx-auto pt-6 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-12 gap-8">
          <div className="col-span-7 h-[460px] rounded-2xl bg-[#0F4C45]/15" />
          <div className="col-span-5 space-y-4 pt-4">
            <div className="h-8 w-3/4 rounded-lg bg-[#0F4C45]/12" />
            <div className="h-4 w-1/2 rounded bg-[#0F4C45]/10" />
            <div className="h-32 w-full rounded-2xl bg-white border border-[#E8DFD1]" />
            <div className="h-12 w-full rounded-xl bg-[#0F4C45]/15" />
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        <div className="h-7 w-2/3 rounded bg-[#0F4C45]/12 lg:hidden" />
        <div className="h-24 w-full rounded-2xl bg-white border border-[#E8DFD1]" />
        <div className="h-40 w-full rounded-2xl bg-white border border-[#E8DFD1]" />
      </div>
    </div>
  );
}
