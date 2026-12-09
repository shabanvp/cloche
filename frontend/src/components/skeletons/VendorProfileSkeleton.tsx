export function VendorProfileSkeleton() {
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
