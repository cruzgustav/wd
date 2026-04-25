import { Heart, ShoppingCart, Trash2, ArrowLeft, Search, X } from "lucide-react";
import { useState, useMemo, useRef, useEffect } from "react";
import { useCart } from "../store/useCart";
import { useFavorites } from "../store/useFavorites";
import { FavoritesModal } from "./FavoritesModal";
import { formatCurrency } from "../lib/utils";
import { useCartUI } from "../store/useCartUI";
import { getStoreBasePath } from "../lib/backend";

interface HeaderProps {
  storeName: string;
  ownerName?: string;
  logoUrl?: string;
  accentColor?: string;
  products?: any[];
  onProductClick?: (product: any) => void;
}

export function Header({ storeName, ownerName, logoUrl, accentColor, products = [], onProductClick }: HeaderProps) {
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isCartOpen = useCartUI((state) => state.isOpen);
  const openCart = useCartUI((state) => state.open);
  const closeCart = useCartUI((state) => state.close);

  const cartCount = useCart((state) => state.getItemCount());
  const cartItems = useCart((state) => state.items);
  const cartTotal = useCart((state) => state.getTotal());
  const updateQuantity = useCart((state) => state.updateQuantity);
  const removeItem = useCart((state) => state.removeItem);

  const favoritesCount = useFavorites((state) => state.items.length);

  const basePath = getStoreBasePath();
  const accent = accentColor || "#000000";

  // Search logic
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!normalizedQuery || products.length === 0) return [];
    return products.filter((p) => {
      const name = (p.name || "").toLowerCase();
      const category = (p.category || "").toLowerCase();
      return name.includes(normalizedQuery) || category.includes(normalizedQuery);
    }).slice(0, 6);
  }, [normalizedQuery, products]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const showSearchDropdown = isSearchFocused && normalizedQuery.length > 0;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-zinc-100">
        {/* Desktop Header — 3-column grid for centered search */}
        <div className="hidden md:block">
          <div className="store-container grid grid-cols-[1fr_auto_1fr] items-center h-20 gap-4">
            {/* Logo — left */}
            <a href={`${basePath}/`} className="flex items-center gap-3 justify-self-start">
              {logoUrl && (
                <div className="h-12 w-12 overflow-hidden rounded-full border border-zinc-100 shrink-0">
                  <img src={logoUrl} alt={storeName} className="h-full w-full object-cover" />
                </div>
              )}
              <div className="flex flex-col items-start">
                <h1 className="text-xl font-black uppercase tracking-tighter leading-none">{storeName}</h1>
                {ownerName && (
                  <span className="text-[10px] text-zinc-400 font-medium mt-0.5 uppercase tracking-wider">por {ownerName}</span>
                )}
              </div>
            </a>

            {/* Search Bar — Desktop, centered */}
            <div ref={searchRef} className="w-full max-w-xl relative justify-self-center">
              <div className={`relative flex items-center rounded-full px-4 py-2.5 transition-all ${isSearchFocused ? "bg-white ring-2 ring-zinc-900/10 shadow-sm" : "bg-zinc-100"}`}>
                <Search className={`h-4 w-4 shrink-0 ${isSearchFocused ? "text-zinc-900" : "text-zinc-400"}`} />
                <input
                  ref={inputRef}
                  type="search"
                  placeholder="Buscar produtos..."
                  className="bg-transparent border-none outline-none text-sm w-full text-zinc-900 placeholder:text-zinc-400 ml-3 font-medium"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                />
                {searchQuery && (
                  <button onClick={() => { setSearchQuery(""); inputRef.current?.focus(); }} className="text-zinc-400 p-0.5">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Search Dropdown — Desktop */}
              {showSearchDropdown && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-zinc-100 overflow-hidden z-50">
                  {searchResults.length > 0 ? (
                    <div className="max-h-[320px] overflow-y-auto">
                      <div className="px-4 py-2 border-b border-zinc-50">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                          {searchResults.length} {searchResults.length === 1 ? "resultado" : "resultados"}
                        </p>
                      </div>
                      {searchResults.map((product) => {
                        const hasDiscount = product.comparePrice && product.comparePrice > product.price;
                        return (
                          <button
                            key={product._id}
                            onClick={() => { onProductClick?.(product); setSearchQuery(""); setIsSearchFocused(false); }}
                            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-zinc-50 text-left transition-colors"
                          >
                            <div className="h-12 w-12 flex-shrink-0 rounded-lg overflow-hidden bg-zinc-100">
                              <img src={product.images?.[0]} alt={product.name} className="h-full w-full object-cover" loading="lazy" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-zinc-900 truncate">{product.name}</p>
                              <div className="flex items-baseline gap-1.5 mt-0.5">
                                <span className="text-sm font-bold text-zinc-900">{formatCurrency(product.price)}</span>
                                {hasDiscount && <span className="text-xs text-zinc-400 line-through">{formatCurrency(product.comparePrice)}</span>}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="px-4 py-8 text-center">
                      <p className="text-sm text-zinc-500">Nenhum produto para "<span className="font-semibold text-zinc-700">{searchQuery}</span>"</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Actions — right */}
            <div className="flex items-center gap-2 justify-self-end">
              <button onClick={() => setIsFavoritesOpen(true)} className="relative p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Favoritos">
                <Heart className={`h-5 w-5 ${favoritesCount > 0 ? "fill-red-500 text-red-500" : "text-zinc-600"}`} />
                {favoritesCount > 0 && <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[8px] font-bold h-4 w-4 rounded-full flex items-center justify-center">{favoritesCount}</span>}
              </button>
              <button onClick={openCart} className="relative p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Carrinho">
                <ShoppingCart className="h-5 w-5 text-zinc-600" />
                {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 text-white text-[8px] font-bold h-4 w-4 rounded-full flex items-center justify-center" style={{ backgroundColor: accent }}>{cartCount}</span>}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Header */}
        <div className="md:hidden">
          <div className="px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {logoUrl && (
                <div className="h-10 w-10 overflow-hidden rounded-full border border-zinc-100 shrink-0">
                  <img src={logoUrl} alt={storeName} className="h-full w-full object-cover" />
                </div>
              )}
              <div className="flex flex-col items-start">
                <h1 className="text-base font-black uppercase tracking-tighter leading-none" style={{ fontFamily: "inherit" }}>{storeName}</h1>
                {ownerName && (
                  <span className="text-[9px] text-zinc-400 font-medium mt-0.5 uppercase tracking-wider">por {ownerName}</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-0.5">
              <button onClick={() => setIsFavoritesOpen(true)} className="relative p-2 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Favoritos">
                <Heart className={`h-[18px] w-[18px] ${favoritesCount > 0 ? "fill-red-500 text-red-500" : "text-zinc-600"}`} />
                {favoritesCount > 0 && <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[7px] font-bold h-3.5 w-3.5 rounded-full flex items-center justify-center">{favoritesCount}</span>}
              </button>
              <button onClick={openCart} className="relative p-2 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Carrinho">
                <ShoppingCart className="h-[18px] w-[18px] text-zinc-600" />
                {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 text-white text-[7px] font-bold h-3.5 w-3.5 rounded-full flex items-center justify-center" style={{ backgroundColor: accent }}>{cartCount}</span>}
              </button>
            </div>
          </div>
        </div>
      </header>

      <FavoritesModal isOpen={isFavoritesOpen} onClose={() => setIsFavoritesOpen(false)} />

      {/* Cart Drawer */}
      {isCartOpen && (
        <div className="app-overlay animate-slide-in-bottom">
          <div className="flex flex-col h-full max-w-lg mx-auto">
            <div className="flex items-center gap-3 px-4 h-14 border-b border-zinc-100 shrink-0">
              <button onClick={closeCart} className="p-1.5 -ml-1.5 hover:bg-zinc-100 rounded-xl transition-colors">
                <ArrowLeft className="h-5 w-5 text-zinc-700" />
              </button>
              <h2 className="text-base font-bold flex-1">Meu Carrinho</h2>
              {cartItems.length > 0 && <span className="text-[10px] text-zinc-400 font-semibold">{cartCount} {cartCount === 1 ? 'item' : 'itens'}</span>}
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {cartItems.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-zinc-400">
                  <ShoppingCart className="h-14 w-14 opacity-20" />
                  <p className="font-medium text-sm">Seu carrinho está vazio.</p>
                </div>
              ) : (
                cartItems.map((item) => (
                  <div key={`${item.id}-${JSON.stringify(item.variant)}`} className="flex gap-3">
                    <div className="h-18 w-18 flex-shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                      {item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : <div className="h-full w-full flex items-center justify-center text-zinc-300 text-xl">📦</div>}
                    </div>
                    <div className="flex flex-1 flex-col min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <h3 className="font-semibold text-sm line-clamp-2">{item.name}</h3>
                        <button onClick={() => removeItem(item.id, item.variant)} className="text-zinc-300 hover:text-red-400 transition-colors p-0.5 shrink-0"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                      {item.variant && <p className="text-[9px] text-zinc-400 mt-0.5">{Object.entries(item.variant).map(([k, v]) => `${k}: ${v}`).join(", ")}</p>}
                      <div className="flex items-center justify-between mt-auto pt-2">
                        <div className="flex items-center border border-zinc-200 rounded-lg overflow-hidden">
                          <button onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1), item.variant)} className="px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-50">−</button>
                          <span className="px-2 py-1 text-xs font-bold border-x border-zinc-200 min-w-[28px] text-center">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, item.quantity + 1, item.variant)} className="px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-50">+</button>
                        </div>
                        <p className="font-bold text-sm">{formatCurrency(item.price * item.quantity)}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            {cartItems.length > 0 && (
              <div className="p-4 border-t border-zinc-100 space-y-3 shrink-0">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-zinc-500">Total</span>
                  <span className="text-xl font-black">{formatCurrency(cartTotal)}</span>
                </div>
                <button className="w-full text-white py-3.5 rounded-2xl font-bold text-sm transition-colors active:scale-[0.98]" style={{ backgroundColor: accent }} onClick={() => { closeCart(); window.location.href = `${basePath}/checkout`; }}>
                  Finalizar Compra
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
