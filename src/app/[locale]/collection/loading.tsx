export default function CollectionLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-10 sm:py-14 space-y-10 animate-pulse">
      <div className="space-y-4 border-b border-[rgba(23,22,20,0.12)] pb-8">
        <div className="h-9 w-48 bg-[#EFEAE0]" />
        <div className="h-4 w-80 max-w-full bg-[#EFEAE0]" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-10">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="space-y-3">
            <div className="aspect-[4/5] bg-[#EFEAE0]" />
            <div className="h-4 w-3/4 bg-[#EFEAE0]" />
            <div className="h-3 w-1/3 bg-[#EFEAE0]" />
          </div>
        ))}
      </div>
    </div>
  );
}
