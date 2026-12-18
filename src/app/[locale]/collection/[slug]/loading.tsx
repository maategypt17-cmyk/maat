export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-10 sm:py-16">
      <div className="h-3 w-48 bg-line/40 mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[3/4] bg-line/40" />
          <div className="grid grid-cols-5 gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="aspect-[3/4] bg-line/40" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 space-y-6">
          <div className="h-3 w-24 bg-line/40" />
          <div className="h-10 w-4/5 bg-line/50" />
          <div className="h-6 w-32 bg-line/40" />
          <div className="h-24 w-full bg-line/40" />
          <div className="h-12 w-full bg-line/40" />
          <div className="h-14 w-full bg-line/50" />
        </div>
      </div>
    </div>
  );
}
