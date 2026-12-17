export default function BagLoading() {
  return (
    <div className="mx-auto max-w-[1040px] px-4 sm:px-8 py-10 sm:py-14 space-y-10 animate-pulse">
      <div className="h-9 w-40 bg-[#EFEAE0] border-b border-[rgba(23,22,20,0.12)] pb-6" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="flex gap-5 py-4 border-b border-[rgba(23,22,20,0.12)]">
              <div className="w-24 aspect-[4/5] bg-[#EFEAE0] shrink-0" />
              <div className="flex-1 space-y-3">
                <div className="h-4 w-2/3 bg-[#EFEAE0]" />
                <div className="h-3 w-1/3 bg-[#EFEAE0]" />
                <div className="h-8 w-28 bg-[#EFEAE0]" />
              </div>
            </div>
          ))}
        </div>
        <div className="lg:col-span-5 border border-[rgba(23,22,20,0.14)] p-6 space-y-4">
          <div className="h-10 w-full bg-[#EFEAE0]" />
          <div className="h-4 w-full bg-[#EFEAE0]" />
          <div className="h-4 w-full bg-[#EFEAE0]" />
          <div className="h-12 w-full bg-[#EFEAE0]" />
        </div>
      </div>
    </div>
  );
}
