/**
 * ProductCardSkeleton — lightweight placeholder that reserves layout space
 * while real cards are loading. Uses CSS shimmer animation.
 */
export function ProductCardSkeleton({ count = 1 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="product-card-skeleton" aria-hidden="true">
          {/* Image placeholder */}
          <div className="aspect-square w-full rounded-sm md:rounded-xl bg-zinc-100 skeleton-shimmer" />
          {/* Text placeholders */}
          <div className="mt-1.5 md:mt-2 px-0.5 md:px-1 space-y-1.5">
            <div className="h-3 w-3/4 rounded bg-zinc-100 skeleton-shimmer" />
            <div className="h-4 w-1/2 rounded bg-zinc-100 skeleton-shimmer" />
          </div>
        </div>
      ))}
    </>
  );
}
