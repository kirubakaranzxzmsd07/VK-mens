export default function ShopLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-8 py-12 lg:py-16 space-y-10">
      <div className="border-b border-[#CE936D]/50 pb-8 space-y-3 animate-pulse">
        <div className="h-3 w-48 bg-[#E7CBB4]/50" />
        <div className="h-10 w-72 bg-[#E7CBB4]/50" />
        <div className="h-4 w-96 max-w-full bg-[#E7CBB4]/50" />
      </div>
      <div className="h-16 bg-[#E7CBB4]/45 border border-[#CE936D]/50 animate-pulse" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-10 sm:gap-x-7">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="space-y-3 animate-pulse">
            <div className="aspect-[3/4] w-full bg-[#E7CBB4]/45 border border-[#CE936D]/50" />
            <div className="h-3 w-20 bg-[#E7CBB4]/50" />
            <div className="h-5 w-3/4 bg-[#E7CBB4]/50" />
            <div className="h-4 w-16 bg-[#E7CBB4]/50" />
          </div>
        ))}
      </div>
    </div>
  );
}
