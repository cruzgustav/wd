export function HomeSkeleton() {
  return (
    <div className="app-shell bg-zinc-50 text-zinc-900">
      <div className="h-10 w-full animate-pulse bg-zinc-200" />
      <div className="store-container">
        <div className="flex items-center gap-2.5 px-4 md:px-0 py-3">
          <div className="h-9 w-9 md:h-12 md:w-12 rounded-full bg-zinc-200 animate-pulse" />
          <div className="space-y-1.5">
            <div className="h-3 w-28 rounded bg-zinc-200 animate-pulse" />
            <div className="h-2 w-16 rounded bg-zinc-100 animate-pulse" />
          </div>
        </div>
        <div className="px-4 md:hidden pb-3">
          <div className="h-9 w-full rounded-xl bg-zinc-100 animate-pulse" />
        </div>
        <div className="flex gap-3 overflow-x-auto px-4 md:hidden pb-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 w-14 flex-shrink-0 rounded-full bg-gradient-to-tr from-zinc-200 to-zinc-100 animate-pulse" />
          ))}
        </div>
        <div className="px-4 md:px-0 pb-4">
          <div className="h-36 md:h-64 w-full rounded-2xl bg-zinc-200 animate-pulse" />
        </div>
        <div className="px-4 md:px-0">
          <div className="mb-2 flex gap-1.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-7 flex-1 rounded-full bg-zinc-100 animate-pulse" />
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4 gap-y-5 pb-8">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="aspect-[4/5] w-full rounded-2xl bg-zinc-200 animate-pulse" />
                <div className="h-2.5 w-20 rounded bg-zinc-200 animate-pulse" />
                <div className="h-2.5 w-14 rounded bg-zinc-100 animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
