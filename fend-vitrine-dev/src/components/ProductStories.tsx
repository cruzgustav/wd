import { useState, useMemo, memo, lazy, Suspense } from "react";
import { optimizeImageUrl } from "../lib/utils";

// Lazy-load — pre-cached after hydration via HomeApp
const StoryView = lazy(() => import("./StoryView").then(m => ({ default: m.StoryView })));

interface ProductStoriesProps {
  products: any[];
  onProductClick?: (product: any) => void;
}

export const ProductStories = memo(function ProductStories({ products, onProductClick }: ProductStoriesProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const featured = useMemo(() => products.filter((p) => p.isFeatured && p.images && p.images.length > 0), [products]);

  if (featured.length === 0) return null;

  return (
    <section className="py-3 md:py-4">
      <div className="store-container">
        <div className="px-4 md:px-0 mb-2">
          <h2 className="text-[9px] md:text-xs font-bold uppercase tracking-[0.2em] text-zinc-400">Destaques</h2>
        </div>

        {/* Mobile: horizontal scroll */}
        <div className="flex gap-3.5 overflow-x-auto px-4 md:hidden pb-1 scrollbar-hide">
          {featured.map((product, index) => (
            <button
              key={product._id}
              onClick={() => setSelectedIndex(index)}
              className="flex flex-shrink-0 flex-col items-center gap-1.5"
            >
              <div className="h-[68px] w-[68px] rounded-full p-[2.5px] bg-gradient-to-br from-[var(--primary,#000)] via-[var(--accent,#666)] to-[var(--primary,#000)]">
                <div className="h-full w-full overflow-hidden rounded-full border-2 border-white">
                  <img src={optimizeImageUrl(product.images[0], 68)} alt={product.name} className="h-full w-full object-cover" loading="lazy" decoding="async" sizes="68px" />
                </div>
              </div>
              <span className="max-w-[72px] truncate text-[11px] font-medium text-zinc-500">{product.name}</span>
            </button>
          ))}
        </div>

        {/* Desktop: flex-wrap with larger circles */}
        <div className="hidden md:flex md:flex-wrap gap-4">
          {featured.map((product, index) => (
            <button
              key={product._id}
              onClick={() => setSelectedIndex(index)}
              className="flex flex-col items-center gap-1.5"
            >
              <div className="h-20 w-20 rounded-full p-[2px] bg-gradient-to-br from-[var(--primary,#000)] via-[var(--accent,#666)] to-[var(--primary,#000)] hover:opacity-80 transition-opacity">
                <div className="h-full w-full overflow-hidden rounded-full border-2 border-white">
                  <img src={optimizeImageUrl(product.images[0], 80)} alt={product.name} className="h-full w-full object-cover" loading="lazy" decoding="async" sizes="80px" />
                </div>
              </div>
              <span className="max-w-[80px] truncate text-[10px] font-medium text-zinc-500">{product.name}</span>
            </button>
          ))}
        </div>
      </div>

      {selectedIndex !== null && (
        <Suspense fallback={null}>
          <StoryView
            product={featured[selectedIndex]}
            onClose={() => setSelectedIndex(null)}
            onNext={() => {
              if (selectedIndex < featured.length - 1) setSelectedIndex(selectedIndex + 1);
              else setSelectedIndex(null);
            }}
            onPrev={() => {
              if (selectedIndex > 0) setSelectedIndex(selectedIndex - 1);
            }}
            onProductClick={onProductClick}
          />
        </Suspense>
      )}
    </section>
  );
});
