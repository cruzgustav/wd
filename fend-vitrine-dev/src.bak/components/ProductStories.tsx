import { useState, useMemo, memo } from "react";
import { StoryView } from "./StoryView";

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
        <div className="md:px-0 px-4 mb-2">
          <h2 className="text-[9px] md:text-xs font-bold uppercase tracking-[0.15em] md:tracking-[0.2em] text-zinc-400">Destaques</h2>
        </div>
        {/* Mobile: horizontal scroll */}
        <div className="flex gap-3 overflow-x-auto px-4 md:px-0 pb-1 scrollbar-hide md:hidden">
          {featured.map((product, index) => (
            <button
              key={product._id}
              onClick={() => setSelectedIndex(index)}
              className="flex flex-shrink-0 flex-col items-center gap-1"
            >
              <div className="h-14 w-14 rounded-full p-[2px] bg-zinc-300">
                <div className="h-full w-full overflow-hidden rounded-full border-2 border-white">
                  <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                </div>
              </div>
              <span className="max-w-[60px] truncate text-[9px] font-medium text-zinc-500">{product.name}</span>
            </button>
          ))}
        </div>

        {/* Desktop: flex wrap with larger circles */}
        <div className="hidden md:flex gap-4 flex-wrap pb-1">
          {featured.map((product, index) => (
            <button
              key={product._id}
              onClick={() => setSelectedIndex(index)}
              className="flex flex-col items-center gap-2 group"
            >
              <div className="h-20 w-20 rounded-full p-[2px] bg-zinc-300 group-hover:bg-zinc-400 transition-colors">
                <div className="h-full w-full overflow-hidden rounded-full border-2 border-white">
                  <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                </div>
              </div>
              <span className="max-w-[80px] truncate text-[11px] font-medium text-zinc-500 group-hover:text-zinc-700 transition-colors">{product.name}</span>
            </button>
          ))}
        </div>
      </div>

      {selectedIndex !== null && (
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
      )}
    </section>
  );
});
