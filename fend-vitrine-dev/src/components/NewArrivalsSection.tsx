import { memo } from "react";
import { formatCurrency, optimizeImageUrl } from "../lib/utils";
import type { FrontendProduct } from "../lib/backend";

interface NewArrivalsSectionProps {
  products: FrontendProduct[];
  onProductClick: (product: FrontendProduct) => void;
}

export const NewArrivalsSection = memo(function NewArrivalsSection({ products, onProductClick }: NewArrivalsSectionProps) {
  if (!products || products.length === 0) return null;

  return (
    <section className="mt-6 px-4 md:px-0">
      <div className="store-container">
        <div className="mb-2 flex items-baseline justify-between px-4 md:px-0">
          <h2 className="text-[9px] md:text-xs font-bold uppercase tracking-[0.2em] text-zinc-400">Novidades</h2>
          <span className="text-[9px] md:text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Chegou agora</span>
        </div>

        {/* Mobile: horizontal scroll */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-4 px-4 md:hidden">
          {products.slice(0, 6).map(product => (
            <button key={product._id} onClick={() => onProductClick(product)}
              className="flex w-28 flex-shrink-0 flex-col rounded-xl bg-white p-1.5 text-left">
              <div className="relative mb-1 aspect-square w-full overflow-hidden rounded-lg bg-zinc-100">
                {product.images?.[0] ? (
                  <img src={optimizeImageUrl(product.images[0], 112)} alt={product.name} className="h-full w-full object-cover" loading="lazy" decoding="async" sizes="112px" />
                ) : (
                  <div className="h-full w-full flex items-center justify-center"><span className="text-lg opacity-20">📦</span></div>
                )}
                <span className="absolute left-1 top-1 bg-emerald-500 text-white text-[6px] font-bold px-1 py-0.5 rounded-full leading-none">Novo</span>
              </div>
              <p className="line-clamp-1 text-[9px] font-semibold text-zinc-800 leading-tight">{product.name}</p>
              <span className="text-[10px] font-black text-zinc-900">{formatCurrency(product.price)}</span>
            </button>
          ))}
        </div>

        {/* Desktop: grid layout — limit to 5 items */}
        <div className="hidden md:grid md:grid-cols-5 gap-4">
          {products.slice(0, 5).map(product => (
            <button key={product._id} onClick={() => onProductClick(product)}
              className="group flex flex-col rounded-xl bg-white p-2 text-left hover:shadow-md transition-shadow">
              <div className="relative mb-1.5 aspect-square w-full overflow-hidden rounded-lg bg-zinc-100">
                {product.images?.[0] ? (
                  <img src={optimizeImageUrl(product.images[0], 200)} alt={product.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" decoding="async" sizes="(min-width: 768px) 200px, 112px" />
                ) : (
                  <div className="h-full w-full flex items-center justify-center"><span className="text-lg opacity-20">📦</span></div>
                )}
                <span className="absolute left-1.5 top-1.5 bg-emerald-500 text-white text-[7px] font-bold px-1.5 py-0.5 rounded-full leading-none">Novo</span>
              </div>
              <p className="line-clamp-1 text-xs font-semibold text-zinc-800 leading-tight">{product.name}</p>
              <span className="text-sm font-black text-zinc-900">{formatCurrency(product.price)}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
});
