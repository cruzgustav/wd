import { memo } from "react";
import { formatCurrency } from "../lib/utils";
import type { FrontendProduct } from "../lib/backend";

interface NewArrivalsSectionProps {
  products: FrontendProduct[];
  onProductClick: (product: FrontendProduct) => void;
}

export const NewArrivalsSection = memo(function NewArrivalsSection({ products, onProductClick }: NewArrivalsSectionProps) {
  if (!products || products.length === 0) return null;

  return (
    <section className="mt-6 md:mt-8">
      <div className="store-container">
        <div className="md:px-0 px-4 mb-2 flex items-baseline justify-between">
          <h2 className="text-[9px] md:text-xs font-bold uppercase tracking-[0.15em] md:tracking-[0.2em] text-zinc-400">Novidades</h2>
          <span className="text-[9px] md:text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Chegou agora</span>
        </div>

        {/* Mobile: horizontal scroll */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-4 px-4 md:hidden">
          {products.map(product => (
            <button key={product._id} onClick={() => onProductClick(product)}
              className="flex w-28 flex-shrink-0 flex-col rounded-xl bg-white p-1.5 text-left">
              <div className="relative mb-1 aspect-square w-full overflow-hidden rounded-lg bg-zinc-100">
                {product.images?.[0] ? (
                  <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" loading="lazy" decoding="async" />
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

        {/* Desktop: grid */}
        <div className="hidden md:grid md:grid-cols-4 lg:grid-cols-5 gap-4">
          {products.slice(0, 10).map(product => (
            <button key={product._id} onClick={() => onProductClick(product)}
              className="flex flex-col rounded-xl bg-white p-2 text-left hover:shadow-md transition-shadow group">
              <div className="relative mb-2 aspect-square w-full overflow-hidden rounded-lg bg-zinc-100">
                {product.images?.[0] ? (
                  <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" decoding="async" />
                ) : (
                  <div className="h-full w-full flex items-center justify-center"><span className="text-2xl opacity-20">📦</span></div>
                )}
                <span className="absolute left-2 top-2 bg-emerald-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full leading-none">Novo</span>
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
