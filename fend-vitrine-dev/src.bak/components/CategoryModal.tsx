import { ArrowLeft, ArrowRight } from "lucide-react";
import { formatCurrency } from "../lib/utils";
import { useMemo } from "react";

interface CategoryModalProps {
  category: string;
  products: any[];
  isOpen: boolean;
  onClose: () => void;
  onProductClick: (product: any) => void;
}

export function CategoryModal({ category, products, isOpen, onClose, onProductClick }: CategoryModalProps) {
  const filteredProducts = useMemo(() => {
    if (!category || !products) return [];
    const normalize = (str: string) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const searchSlug = normalize(category);
    return products.filter((p) => {
      const inCollection = Array.isArray(p.collections) && p.collections.some((c: any) => {
        const colSlug = normalize(c.slug || "");
        const colId = normalize(c.id || "");
        return colSlug === searchSlug || colId === searchSlug;
      });
      const productCat = normalize(p.category || "");
      const productCatId = normalize(p.categoryId || "");
      return inCollection || productCat === searchSlug || productCatId === searchSlug;
    });
  }, [category, products]);

  if (!isOpen) return null;

  const displayName = category.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="app-overlay animate-slide-in-bottom">
      <div className="flex flex-col h-full max-w-lg md:max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-zinc-100 shrink-0">
          <button onClick={onClose} className="p-1.5 -ml-1.5 hover:bg-zinc-100 rounded-xl transition-colors">
            <ArrowLeft className="h-5 w-5 text-zinc-700" />
          </button>
          <div className="flex-1 min-w-0">
            <h2 className="text-base md:text-lg font-black uppercase tracking-tighter truncate">{displayName}</h2>
            <p className="text-[9px] md:text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
              {filteredProducts.length} {filteredProducts.length === 1 ? "item" : "itens"}
            </p>
          </div>
        </div>

        {/* Products */}
        <div className="flex-1 overflow-y-auto p-4 bg-zinc-50/50">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-zinc-400 gap-3">
              <div className="h-14 w-14 rounded-full bg-zinc-100 flex items-center justify-center"><span className="text-xl">🔍</span></div>
              <p className="font-medium text-sm">Nenhum produto encontrado.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 gap-y-5 md:gap-y-6">
              {filteredProducts.map((product) => {
                const hasDiscount = product.comparePrice && product.comparePrice > product.price;
                const discountPercent = hasDiscount ? Math.round(100 - (product.price / product.comparePrice) * 100) : 0;
                return (
                  <article
                    key={product._id || product.id}
                    className="group cursor-pointer"
                    onClick={() => onProductClick(product)}
                  >
                    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-white border border-zinc-100 shadow-sm group-hover:shadow-md transition-shadow">
                      {product.images && product.images[0] ? (
                        <img src={Array.isArray(product.images) ? product.images[0] : product.images} alt={product.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-zinc-100"><span className="text-3xl opacity-30">📦</span></div>
                      )}
                      {product.isNew && <span className="absolute top-2 right-2 bg-emerald-500 text-white px-1.5 py-0.5 rounded-full text-[7px] md:text-[9px] font-bold uppercase shadow-sm">Novo</span>}
                      {hasDiscount && <span className="absolute top-2 left-2 bg-red-500 text-white px-1.5 py-0.5 rounded-full text-[7px] md:text-[9px] font-bold uppercase shadow-sm">-{discountPercent}%</span>}
                    </div>
                    <div className="mt-2 px-0.5">
                      <h3 className="text-[10px] md:text-xs font-bold tracking-tight uppercase text-zinc-900 line-clamp-1">{product.name}</h3>
                      <span className="text-sm md:text-base font-black text-zinc-900">{formatCurrency(product.price)}</span>
                      {hasDiscount && <span className="text-[9px] md:text-xs text-zinc-400 line-through font-medium ml-1">{formatCurrency(product.comparePrice)}</span>}
                      <div className="mt-0.5 hidden md:flex items-center gap-0.5 text-[9px] md:text-[10px] font-bold uppercase tracking-widest text-zinc-400 group-hover:text-zinc-900 transition-colors">
                        Ver <ArrowRight className="h-2.5 w-2.5" />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
