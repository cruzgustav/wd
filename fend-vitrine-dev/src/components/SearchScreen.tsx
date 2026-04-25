import { useState, useMemo, useRef, useEffect, useCallback, memo } from "react";
import Search from "lucide-react/dist/esm/icons/search";
import X from "lucide-react/dist/esm/icons/x";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";
import { formatCurrency, optimizeImageUrl } from "../lib/utils";
import type { FrontendProduct } from "../lib/backend";

interface SearchScreenProps {
  products: FrontendProduct[];
  collections: { id: string; name: string; slug: string }[];
  onProductClick: (product: FrontendProduct) => void;
  onApplyFilter: (type: "category" | "brand" | "price", value: string, extra?: number) => void;
  onClose: () => void;
}

const PRICE_RANGES = [
  { label: "Até R$ 50", min: 0, max: 50 },
  { label: "R$ 50 — R$ 100", min: 50, max: 100 },
  { label: "R$ 100 — R$ 200", min: 100, max: 200 },
  { label: "R$ 200 — R$ 500", min: 200, max: 500 },
  { label: "Acima de R$ 500", min: 500, max: Infinity },
];

export const SearchScreen = memo(function SearchScreen({
  products, collections, onProductClick, onApplyFilter, onClose,
}: SearchScreenProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const brands = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach(p => { if (p.brand) map.set(p.brand, (map.get(p.brand) || 0) + 1); });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10);
  }, [products]);

  const normalizedQuery = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!normalizedQuery || !products.length) return [];
    const nq = normalizedQuery.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return products.filter(p => {
      const name = (p.name || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const brand = (p.brand || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const cat = (p.category || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return name.includes(nq) || brand.includes(nq) || cat.includes(nq);
    }).slice(0, 20);
  }, [normalizedQuery, products]);

  const isSearching = normalizedQuery.length > 0;

  const handleSelect = useCallback((p: FrontendProduct) => { onProductClick(p); onClose(); }, [onProductClick, onClose]);

  const handleFilter = useCallback((type: "category" | "brand" | "price", value: string, extra?: number) => { onApplyFilter(type, value, extra); onClose(); }, [onApplyFilter, onClose]);

  return (
    <div className="fixed inset-0 z-50 md:relative md:inset-auto md:z-auto md:flex-1 flex flex-col bg-white animate-[slideUp_200ms_ease-out] md:overflow-hidden">
      {/* Header */}
      <div className="shrink-0 flex items-center gap-2 px-3 h-14 border-b border-zinc-100 md:max-w-3xl md:mx-auto w-full">
        <button onClick={onClose} className="p-1.5 -ml-1 hover:bg-zinc-100 rounded-xl shrink-0">
          <ArrowLeft className="h-5 w-5 text-zinc-700" />
        </button>
        <div className="flex-1 flex items-center rounded-xl px-3 py-2 bg-zinc-100">
          <Search className="h-4 w-4 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="search"
            placeholder="Buscar produtos, marcas..."
            className="bg-transparent border-none outline-none text-sm w-full text-zinc-900 placeholder:text-zinc-400 ml-2 font-medium"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query && (
            <button onClick={() => { setQuery(""); inputRef.current?.focus(); }} className="text-zinc-400 p-0.5 shrink-0">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="md:max-w-3xl md:mx-auto">
          {isSearching ? (
            results.length > 0 ? (
              <div>
                <div className="px-4 py-2.5 border-b border-zinc-50">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                    {results.length} {results.length === 1 ? "resultado" : "resultados"}
                  </p>
                </div>
                <div className="divide-y divide-zinc-50">
                  {results.map(p => {
                    const disc = !!(p.comparePrice && p.comparePrice > p.price);
                    return (
                      <button key={p._id} onClick={() => handleSelect(p)}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-zinc-50 active:bg-zinc-100 text-left transition-colors">
                        <div className="h-12 w-12 flex-shrink-0 rounded-xl overflow-hidden bg-zinc-100">
                          {p.images?.[0] ? <img src={optimizeImageUrl(p.images[0], 48)} alt={p.name} className="h-full w-full object-cover" loading="lazy" decoding="async" /> : <div className="h-full w-full flex items-center justify-center text-zinc-300">📦</div>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-zinc-900 truncate">{p.name}</p>
                          <div className="flex items-baseline gap-1.5 mt-0.5">
                            <span className={`text-sm font-bold ${disc ? "text-emerald-600" : "text-zinc-900"}`}>{formatCurrency(p.price)}</span>
                            {disc && <span className="text-xs text-zinc-400 line-through">{formatCurrency(p.comparePrice!)}</span>}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
                <Search className="h-10 w-10 mb-3 opacity-30" />
                <p className="text-sm font-medium">Nenhum produto para "<span className="text-zinc-700">{query}</span>"</p>
              </div>
            )
          ) : (
            <div className="py-3">
              {collections.length > 0 && (
                <div className="mb-5">
                  <h3 className="px-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">Categorias</h3>
                  <div className="flex flex-wrap gap-2 px-4">
                    {collections.map(c => (
                      <button key={c.id} onClick={() => handleFilter("category", c.slug)}
                        className="px-3.5 py-2 rounded-xl bg-zinc-100 text-xs font-semibold text-zinc-700 hover:bg-zinc-200 active:scale-95 transition-all">
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {brands.length > 0 && (
                <div className="mb-5">
                  <h3 className="px-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">Marcas</h3>
                  <div className="flex flex-wrap gap-2 px-4">
                    {brands.map(([brand, count]) => (
                      <button key={brand} onClick={() => handleFilter("brand", brand)}
                        className="px-3.5 py-2 rounded-xl bg-zinc-100 text-xs font-semibold text-zinc-700 hover:bg-zinc-200 active:scale-95 transition-all">
                        {brand} <span className="text-zinc-400 font-normal">({count})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="mb-5">
                <h3 className="px-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">Faixa de Preço</h3>
                <div className="flex flex-wrap gap-2 px-4">
                  {PRICE_RANGES.map(r => (
                    <button key={r.label} onClick={() => handleFilter("price", String(r.min), r.max === Infinity ? Infinity : r.max)}
                      className="px-3.5 py-2 rounded-xl bg-zinc-100 text-xs font-semibold text-zinc-700 hover:bg-zinc-200 active:scale-95 transition-all">
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="px-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">Populares</h3>
                <div className="divide-y divide-zinc-50">
                  {products.filter(p => p.isFeatured).slice(0, 5).map(p => (
                    <button key={p._id} onClick={() => handleSelect(p)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-zinc-50 active:bg-zinc-100 text-left transition-colors">
                      <div className="h-10 w-10 flex-shrink-0 rounded-lg overflow-hidden bg-zinc-100">
                        {p.images?.[0] ? <img src={optimizeImageUrl(p.images[0], 40)} alt={p.name} className="h-full w-full object-cover" loading="lazy" decoding="async" /> : <div className="h-full w-full flex items-center justify-center text-zinc-300 text-sm">📦</div>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-zinc-900 truncate">{p.name}</p>
                        <p className="text-xs font-bold text-zinc-700">{formatCurrency(p.price)}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
