/**
 * HomeSkeleton — ultra-lightweight placeholder
 * Minimal DOM nodes, no expensive animations on mobile
 * Uses simple opacity pulse instead of gradient shimmer
 */
export function HomeSkeleton() {
  return (
    <div className="app-shell bg-zinc-50 text-zinc-900">
      {/* Announcement bar */}
      <div className="h-8 md:h-10 w-full bg-zinc-200 animate-pulse" />

      {/* Header — mobile only */}
      <div className="flex md:hidden items-center gap-2.5 px-4 py-3">
        <div className="h-9 w-9 rounded-full bg-zinc-200 animate-pulse" />
        <div className="space-y-1.5">
          <div className="h-3 w-28 rounded bg-zinc-200 animate-pulse" />
          <div className="h-2 w-16 rounded bg-zinc-100 animate-pulse" />
        </div>
      </div>

      {/* Search bar — mobile only */}
      <div className="px-4 pb-3 md:hidden">
        <div className="h-9 w-full rounded-xl bg-zinc-100 animate-pulse" />
      </div>

      {/* Stories — minimal, just circles */}
      <div className="flex gap-3 overflow-x-auto px-4 pb-3 md:hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-14 w-14 flex-shrink-0 rounded-full bg-zinc-200 animate-pulse" />
        ))}
      </div>

      {/* Banner */}
      <div className="px-4 pb-4">
        <div className="h-36 md:h-64 lg:h-80 w-full rounded-2xl bg-zinc-200 animate-pulse" />
      </div>

      {/* Filter tags — minimal */}
      <div className="px-4">
        <div className="mb-2 flex gap-1.5 md:flex-wrap md:gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-7 md:h-8 flex-1 md:flex-none md:w-20 rounded-full bg-zinc-100 animate-pulse" />
          ))}
        </div>

        {/* Product grid — matches actual grid for zero layout shift */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 md:gap-3 gap-y-4 md:gap-y-5 pb-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="aspect-square w-full rounded-sm md:rounded-xl bg-zinc-200 animate-pulse" />
              <div className="h-2.5 w-3/4 rounded bg-zinc-200 animate-pulse" />
              <div className="h-3 w-1/2 rounded bg-zinc-100 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
