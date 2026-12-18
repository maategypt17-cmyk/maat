export default function CollectionLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-14 sm:py-20 space-y-12">
      <div className="space-y-4 border-b border-line pb-8">
        <div className="h-10 w-56 bg-line/50" />
        <div className="h-4 w-80 max-w-full bg-line/40" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="space-y-3">
            <div className="aspect-[3/4] bg-line/40" />
            <div className="h-4 w-3/4 bg-line/50" />
            <div className="h-3 w-1/3 bg-line/40" />
          </div>
        ))}
      </div>
    </div>
  );
}
