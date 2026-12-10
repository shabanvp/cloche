export default function GlobalLoading() {
  return (
    <div className="min-h-[65vh] bg-[#FAF9F6] px-4 sm:px-6 lg:px-8 py-8 max-w-7xl mx-auto animate-pulse space-y-6">
      <div className="h-8 w-56 rounded-xl bg-[#EBE4D8]/80" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-64 rounded-2xl bg-white border border-[#E8DFD1]" />
        ))}
      </div>
    </div>
  );
}
