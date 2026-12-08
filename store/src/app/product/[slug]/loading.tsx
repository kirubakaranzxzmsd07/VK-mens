export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 animate-pulse">
      <div className="lg:col-span-7 space-y-4">
        <div className="aspect-[4/5] w-full bg-[#E7CBB4]/45 border border-[#CE936D]/50" />
        <div className="grid grid-cols-6 gap-2.5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[3/4] bg-[#E7CBB4]/45 border border-[#CE936D]/50"
            />
          ))}
        </div>
      </div>
      <div className="lg:col-span-5 space-y-6">
        <div className="h-3 w-32 bg-[#E7CBB4]/50" />
        <div className="h-10 w-3/4 bg-[#E7CBB4]/50" />
        <div className="h-8 w-28 bg-[#E7CBB4]/50" />
        <div className="h-24 w-full bg-[#E7CBB4]/50" />
        <div className="h-12 w-full bg-[#E7CBB4]/50" />
      </div>
    </div>
  );
}
