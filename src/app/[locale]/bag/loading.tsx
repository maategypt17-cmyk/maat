export default function BagLoading() {
  return (
    <div className="mx-auto max-w-[1160px] px-4 sm:px-8 py-12 sm:py-20 space-y-12">
      <div className="h-10 w-44 bg-line/50 border-b border-line pb-6" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="flex gap-6 py-5 border-b border-line">
              <div className="w-24 aspect-[3/4] bg-line/40 shrink-0" />
              <div className="flex-1 space-y-3">
                <div className="h-4 w-2/3 bg-line/50" />
                <div className="h-3 w-1/3 bg-line/40" />
                <div className="h-8 w-28 bg-line/40" />
              </div>
            </div>
          ))}
        </div>
        <div className="lg:col-span-5 border-t border-gold pt-8 lg:pt-0 lg:border-t-0 lg:border-s lg:border-line lg:ps-10 space-y-4">
          <div className="h-10 w-full bg-line/40" />
          <div className="h-4 w-full bg-line/40" />
          <div className="h-4 w-full bg-line/40" />
          <div className="h-12 w-full bg-line/50" />
        </div>
      </div>
    </div>
  );
}
