export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-8 sm:py-14 animate-pulse">
      <div className="h-3 w-48 bg-[#EFEAE0] mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/5] bg-[#EFEAE0]" />
          <div className="grid grid-cols-5 gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="aspect-[4/5] bg-[#EFEAE0]" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 space-y-6">
          <div className="h-3 w-24 bg-[#EFEAE0]" />
          <div className="h-10 w-4/5 bg-[#EFEAE0]" />
          <div className="h-6 w-32 bg-[#EFEAE0]" />
          <div className="h-24 w-full bg-[#EFEAE0]" />
          <div className="h-12 w-full bg-[#EFEAE0]" />
          <div className="h-14 w-full bg-[#EFEAE0]" />
        </div>
      </div>
    </div>
  );
}
