import Search from "lucide-react/dist/esm/icons/search";
import X from "lucide-react/dist/esm/icons/x";
import { useState, useMemo, useRef, useEffect, memo } from "react";
import { formatCurrency } from "../lib/utils";

interface SearchBarProps {
  products?: any[];
  onProductClick?: (product: any) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

export const SearchBar = memo(function SearchBar({ products = [], onProductClick, searchQuery: externalQuery, onSearchChange }: SearchBarProps) {
  const [localQuery, setLocalQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync with external search state
  const query = externalQuery !== undefined ? externalQuery : localQuery;
  const setQuery = onSearchChange
    ? (q: string) => { onSearchChange(q); }
    : setLocalQuery;

  const normalizedQuery = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!normalizedQuery || products.length === 0) return [];
    return products.filter((p) => {
      const name = (p.name || "").toLowerCase();
      const brand = (p.brand || "").toLowerCase();
      const category = (p.category || "").toLowerCase();
      const tags = (p.tags || []).join(" ").toLowerCase();
      return name.includes(normalizedQuery) || brand.includes(normalizedQuery) || category.includes(normalizedQuery) || tags.includes(normalizedQuery);
    }).slice(0, 5);
  }, [normalizedQuery, products]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current && !inputRef.current.contains(e.target as Node)
      ) { setIsFocused(false); }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const showDropdown = isFocused && normalizedQuery.length > 0;

  return (
    <div className="px-4 py-2 relative">
      <div className={`relative flex items-center rounded-xl px-3.5 py-2.5 ${isFocused ? "bg-white ring-2 ring-zinc-900/10" : "bg-zinc-100"}`}>
        <Search className={`h-4 w-4 shrink-0 ${isFocused ? "text-zinc-900" : "text-zinc-400"}`} />
        <input
          ref={inputRef}
          type="search"
          placeholder="Buscar produtos, marcas..."
          className="bg-transparent border-none outline-none text-sm w-full text-zinc-900 placeholder:text-zinc-400 ml-2.5 font-medium"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
        />
        {query && (
          <button onClick={() => { setQuery(""); inputRef.current?.focus(); }} className="text-zinc-400 p-0.5">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          ref={dropdownRef}
          className="absolute left-4 right-4 top-full mt-1 bg-white rounded-2xl shadow-xl border border-zinc-100 overflow-hidden z-50"
        >
          {results.length > 0 ? (
            <div className="max-h-[250px] overflow-y-auto">
              <div className="px-3 py-2 border-b border-zinc-50">
                <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">
                  {results.length} {results.length === 1 ? "resultado" : "resultados"} — toque para ver no grid
                </p>
              </div>
              {results.map((product) => {
                const hasDiscount = product.comparePrice && product.comparePrice > product.price;
                return (
                  <button
                    key={product._id}
                    onClick={() => { onProductClick?.(product); setQuery(""); setIsFocused(false); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-zinc-50 text-left"
                  >
                    <div className="h-10 w-10 flex-shrink-0 rounded-lg overflow-hidden bg-zinc-100">
                      <img src={product.images?.[0]} alt={product.name} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-zinc-900 truncate">{product.name}</p>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-xs font-bold text-zinc-900">{formatCurrency(product.price)}</span>
                        {hasDiscount && <span className="text-[9px] text-zinc-400 line-through">{formatCurrency(product.comparePrice)}</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="px-3 py-6 text-center">
              <p className="text-xs text-zinc-500">Nenhum produto para "<span className="font-semibold text-zinc-700">{query}</span>"</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
