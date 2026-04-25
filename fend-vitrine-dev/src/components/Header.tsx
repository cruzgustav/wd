import { Heart, ShoppingCart, Trash2, ArrowLeft, Search, X, User } from "lucide-react";
import { useState, useMemo, useRef, useEffect, lazy, Suspense, memo } from "react";
import { useCart } from "../store/useCart";
import { useFavorites } from "../store/useFavorites";
import { formatCurrency, optimizeImageUrl } from "../lib/utils";
import { useCartUI } from "../store/useCartUI";
import { getStoreBasePath } from "../lib/backend";
import { AccountOverlay } from "./AccountOverlay";

// Lazy-load — only renders when user opens favorites
const FavoritesModal = lazy(() => import("./FavoritesModal").then(m => ({ default: m.FavoritesModal })));

interface HeaderBlockProps {
  style?: 'standard' | 'centered' | 'minimal' | 'split';
  showSearch?: boolean;
  showCart?: boolean;
  showFavorites?: boolean;
  showAccount?: boolean;
  sticky?: boolean;
  logoHeight?: string;
  navItems?: { label: string; href: string }[];
  transparent?: boolean;
}

interface HeaderProps {
  storeName: string;
  ownerName?: string;
  logoUrl?: string;
  accentColor?: string;
  products?: any[];
  onProductClick?: (product: any) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onSearchOpen?: () => void;
  headerBlockProps?: HeaderBlockProps;
  storeSlug?: string; // Store identifier from Astro page — avoids SSR window issue
}

// Stable Zustand selectors — avoid creating new function references each render
const selectCartCount = (state: { getItemCount: () => number }) => state.getItemCount();
const selectCartItems = (state: { items: any[] }) => state.items;
const selectCartTotal = (state: { getTotal: () => number }) => state.getTotal();
const selectUpdateQuantity = (state: { updateQuantity: any }) => state.updateQuantity;
const selectRemoveItem = (state: { removeItem: any }) => state.removeItem;
const selectFavoritesCount = (state: { items: any[] }) => state.items.length;

export const Header = memo(function Header({ storeName, ownerName, logoUrl, accentColor, products = [], onProductClick, searchQuery: externalSearchQuery, onSearchChange, onSearchOpen, headerBlockProps, storeSlug }: HeaderProps) {
  // Merge PageBuilder header block props with defaults
  const hb = headerBlockProps || {};
  const headerStyle = hb.style || 'standard';
  const showSearch = hb.showSearch !== false;
  const showCart = hb.showCart !== false;
  const showFavorites = hb.showFavorites !== false;
  const isSticky = hb.sticky !== false;
  const logoHeight = hb.logoHeight || '40px';
  const navItems = hb.navItems || [];
  const isTransparent = hb.transparent === true;

  // Parse logoHeight to a numeric pixel value for rendering
  const logoHeightNum = parseInt(logoHeight, 10) || 40;
  const logoHeightMobile = Math.max(28, Math.round(logoHeightNum * 0.75));
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const showAccount = hb.showAccount !== false;
  const [localSearchQuery, setLocalSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Sync with external search state if provided
  const searchQuery = externalSearchQuery !== undefined ? externalSearchQuery : localSearchQuery;
  const setSearchQuery = onSearchChange
    ? (q: string) => { onSearchChange(q); }
    : setLocalSearchQuery;
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isCartOpen = useCartUI((state) => state.isOpen);
  const openCart = useCartUI((state) => state.open);
  const closeCart = useCartUI((state) => state.close);

  // Use stable selectors — prevents unnecessary re-renders
  const cartCount = useCart(selectCartCount);
  const cartItems = useCart(selectCartItems);
  const cartTotal = useCart(selectCartTotal);
  const updateQuantity = useCart(selectUpdateQuantity);
  const removeItem = useCart(selectRemoveItem);

  const favoritesCount = useFavorites(selectFavoritesCount);

  // Use storeSlug from props (always available, even during SSR) over getStoreBasePath() (needs window)
  const basePath = storeSlug ? `/${storeSlug}` : getStoreBasePath();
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
      <header
        className={`z-40 border-b transition-colors ${
          isSticky ? 'sticky top-0' : 'relative'
        } ${
          isTransparent ? 'bg-transparent border-transparent absolute inset-x-0 top-0' : 'bg-white border-zinc-100'
        }`}
      >
        {/* ── CENTERED LAYOUT ── Logo center, nav below */}
        {headerStyle === 'centered' && (
          <div className="hidden md:block">
            {/* Top row: logo center + actions */}
            <div className="store-container flex items-center justify-between h-20">
              {/* Left actions */}
              <div className="flex items-center gap-2">
                {showFavorites && (
                  <button onClick={() => setIsFavoritesOpen(true)} className="relative p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Favoritos">
                    <Heart className={`h-5 w-5 ${favoritesCount > 0 ? "fill-red-500 text-red-500" : "text-zinc-600"}`} />
                    {favoritesCount > 0 && <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[8px] font-bold h-4 w-4 rounded-full flex items-center justify-center">{favoritesCount}</span>}
                  </button>
                )}
                {showCart && (
                  <button onClick={openCart} className="relative p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Carrinho">
                    <ShoppingCart className="h-5 w-5 text-zinc-600" />
                    {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 text-white text-[8px] font-bold h-4 w-4 rounded-full flex items-center justify-center" style={{ backgroundColor: accent }}>{cartCount}</span>}
                  </button>
                )}
              </div>

              {/* Center: Logo */}
              <a href={basePath || "/"} className="flex items-center gap-2.5">
                {logoUrl && (
                  <img
                    src={optimizeImageUrl(logoUrl, logoHeightNum * 2)}
                    alt={storeName}
                    style={{ height: logoHeightNum, width: logoHeightNum }}
                    className="object-cover rounded-full shrink-0"
                    loading="lazy"
                  />
                )}
                <div className="flex flex-col items-center">
                  <h1 className="text-xl font-black uppercase tracking-tighter leading-none">{storeName}</h1>
                  {ownerName && <span className="text-[10px] text-zinc-400 font-medium mt-0.5 uppercase tracking-wider">por {ownerName}</span>}
                </div>
              </a>

              {/* Right: Account + Search */}
              <div className="flex items-center gap-2">
                {showAccount && (
                  <button onClick={() => setIsAccountOpen(true)} className="p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Minha conta">
                    <User className="h-5 w-5 text-zinc-600" />
                  </button>
                )}
                {showSearch && (
                  <button onClick={onSearchOpen} className="p-2.5 hover:bg-zinc-50 rounded-xl transition-colors">
                    <Search className="h-5 w-5 text-zinc-500" />
                  </button>
                )}
              </div>
            </div>
            {/* Bottom row: nav links */}
            {navItems.length > 0 && (
              <div className="store-container flex items-center justify-center gap-6 pb-3 -mt-1">
                {navItems.map((item, idx) => (
                  <a key={idx} href={item.href} className="text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors">{item.label}</a>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── MINIMAL LAYOUT ── Logo + icons only, no nav */}
        {headerStyle === 'minimal' && (
          <div className="hidden md:block">
            <div className="store-container flex items-center justify-between h-16">
              <a href={basePath || "/"} className="flex items-center gap-3">
                {logoUrl && (
                  <img src={optimizeImageUrl(logoUrl, logoHeightNum * 2)} alt={storeName} style={{ height: logoHeightNum, width: logoHeightNum }} className="object-cover rounded-full shrink-0" loading="lazy" />
                )}
                <h1 className="text-lg font-black uppercase tracking-tighter leading-none">{storeName}</h1>
              </a>
              <div className="flex items-center gap-2">
                {showAccount && (
                  <button onClick={() => setIsAccountOpen(true)} className="p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Minha conta">
                    <User className="h-5 w-5 text-zinc-600" />
                  </button>
                )}
                {showSearch && (
                  <button onClick={onSearchOpen} className="p-2.5 hover:bg-zinc-50 rounded-xl transition-colors">
                    <Search className="h-5 w-5 text-zinc-500" />
                  </button>
                )}
                {showFavorites && (
                  <button onClick={() => setIsFavoritesOpen(true)} className="relative p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Favoritos">
                    <Heart className={`h-5 w-5 ${favoritesCount > 0 ? "fill-red-500 text-red-500" : "text-zinc-600"}`} />
                    {favoritesCount > 0 && <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[8px] font-bold h-4 w-4 rounded-full flex items-center justify-center">{favoritesCount}</span>}
                  </button>
                )}
                {showCart && (
                  <button onClick={openCart} className="relative p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Carrinho">
                    <ShoppingCart className="h-5 w-5 text-zinc-600" />
                    {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 text-white text-[8px] font-bold h-4 w-4 rounded-full flex items-center justify-center" style={{ backgroundColor: accent }}>{cartCount}</span>}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── SPLIT LAYOUT ── Logo center, nav + actions on sides */}
        {headerStyle === 'split' && (
          <div className="hidden md:block">
            <div className="store-container grid grid-cols-[1fr_auto_1fr] items-center h-20 gap-4">
              {/* Left: Nav */}
              <div className="flex items-center gap-5 justify-self-start">
                {navItems.map((item, idx) => (
                  <a key={idx} href={item.href} className="text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors">{item.label}</a>
                ))}
              </div>
              {/* Center: Logo */}
              <a href={basePath || "/"} className="flex items-center gap-2.5 justify-self-center">
                {logoUrl && (
                  <img src={optimizeImageUrl(logoUrl, logoHeightNum * 2)} alt={storeName} style={{ height: logoHeightNum, width: logoHeightNum }} className="object-cover rounded-full shrink-0" loading="lazy" />
                )}
                <h1 className="text-xl font-black uppercase tracking-tighter leading-none">{storeName}</h1>
              </a>
              {/* Right: Actions */}
              <div className="flex items-center gap-2 justify-self-end">
                {showAccount && (
                  <button onClick={() => setIsAccountOpen(true)} className="p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Minha conta">
                    <User className="h-5 w-5 text-zinc-600" />
                  </button>
                )}
                {showSearch && (
                  <button onClick={onSearchOpen} className="p-2.5 hover:bg-zinc-50 rounded-xl transition-colors">
                    <Search className="h-5 w-5 text-zinc-500" />
                  </button>
                )}
                {showFavorites && (
                  <button onClick={() => setIsFavoritesOpen(true)} className="relative p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Favoritos">
                    <Heart className={`h-5 w-5 ${favoritesCount > 0 ? "fill-red-500 text-red-500" : "text-zinc-600"}`} />
                    {favoritesCount > 0 && <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[8px] font-bold h-4 w-4 rounded-full flex items-center justify-center">{favoritesCount}</span>}
                  </button>
                )}
                {showCart && (
                  <button onClick={openCart} className="relative p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Carrinho">
                    <ShoppingCart className="h-5 w-5 text-zinc-600" />
                    {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 text-white text-[8px] font-bold h-4 w-4 rounded-full flex items-center justify-center" style={{ backgroundColor: accent }}>{cartCount}</span>}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── STANDARD LAYOUT (default) ── Logo left, search center, actions right */}
        {headerStyle === 'standard' && (
          <div className="hidden md:block">
            <div className="store-container grid grid-cols-[1fr_auto_1fr] items-center h-20 gap-4">
              {/* Logo — left */}
              <a href={basePath || "/"} className="flex items-center gap-3 justify-self-start">
                {logoUrl && (
                  <img
                    src={optimizeImageUrl(logoUrl, logoHeightNum * 2)}
                    alt={storeName}
                    style={{ height: logoHeightNum, width: logoHeightNum }}
                    className="object-cover rounded-full shrink-0"
                    loading="lazy"
                  />
                )}
                <div className="flex flex-col items-start">
                  <h1 className="text-xl font-black uppercase tracking-tighter leading-none">{storeName}</h1>
                  {ownerName && (
                    <span className="text-[10px] text-zinc-400 font-medium mt-0.5 uppercase tracking-wider">por {ownerName}</span>
                  )}
                </div>
              </a>

              {/* Search Bar — Desktop */}
              {showSearch ? (
                <button onClick={onSearchOpen} className="w-full max-w-xl justify-self-center">
                  <div className="relative flex items-center rounded-full px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200/70 transition-colors">
                    <Search className="h-4 w-4 shrink-0 text-zinc-400" />
                    <span className="text-sm text-zinc-400 ml-3 font-medium">Buscar produtos, marcas...</span>
                  </div>
                </button>
              ) : (
                <div className="justify-self-center">
                  {navItems.length > 0 && (
                    <div className="flex items-center gap-5">
                      {navItems.map((item, idx) => (
                        <a key={idx} href={item.href} className="text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors">{item.label}</a>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Actions — right */}
              <div className="flex items-center gap-2 justify-self-end">
                {showSearch && navItems.length > 0 && (
                  <nav className="hidden lg:flex items-center gap-4 mr-2">
                    {navItems.map((item, idx) => (
                      <a key={idx} href={item.href} className="text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors">{item.label}</a>
                    ))}
                  </nav>
                )}
                {showAccount && (
                  <button onClick={() => setIsAccountOpen(true)} className="p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Minha conta">
                    <User className="h-5 w-5 text-zinc-600" />
                  </button>
                )}
                {showFavorites && (
                  <button onClick={() => setIsFavoritesOpen(true)} className="relative p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Favoritos">
                    <Heart className={`h-5 w-5 ${favoritesCount > 0 ? "fill-red-500 text-red-500" : "text-zinc-600"}`} />
                    {favoritesCount > 0 && <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[8px] font-bold h-4 w-4 rounded-full flex items-center justify-center">{favoritesCount}</span>}
                  </button>
                )}
                {showCart && (
                  <button onClick={openCart} className="relative p-2.5 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Carrinho">
                    <ShoppingCart className="h-5 w-5 text-zinc-600" />
                    {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 text-white text-[8px] font-bold h-4 w-4 rounded-full flex items-center justify-center" style={{ backgroundColor: accent }}>{cartCount}</span>}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Mobile Header (all styles) ── */}
        <div className="md:hidden">
          <div className="px-4 h-16 flex items-center justify-between">
            <a href={basePath || "/"} className="flex items-center gap-2.5">
              {logoUrl && (
                <img
                  src={optimizeImageUrl(logoUrl, logoHeightMobile * 2)}
                  alt={storeName}
                  style={{ height: logoHeightMobile, width: logoHeightMobile }}
                  className="object-cover rounded-full shrink-0"
                  loading="lazy"
                />
              )}
              <div className="flex flex-col items-start">
                <h1 className="text-lg font-black uppercase tracking-tighter leading-none">{storeName}</h1>
                {ownerName && <span className="text-[10px] text-zinc-400 font-medium mt-0.5 uppercase tracking-wider">por {ownerName}</span>}
              </div>
            </a>

            <div className="flex items-center gap-0.5">
              {showSearch && (
                <button onClick={onSearchOpen} className="p-2 hover:bg-zinc-50 rounded-xl transition-colors">
                  <Search className="h-[18px] w-[18px] text-zinc-600" />
                </button>
              )}
              {showAccount && (
                <button onClick={() => setIsAccountOpen(true)} className="p-2 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Minha conta">
                  <User className="h-[18px] w-[18px] text-zinc-600" />
                </button>
              )}
              {showFavorites && (
                <button onClick={() => setIsFavoritesOpen(true)} className="relative p-2 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Favoritos">
                  <Heart className={`h-[18px] w-[18px] ${favoritesCount > 0 ? "fill-red-500 text-red-500" : "text-zinc-600"}`} />
                  {favoritesCount > 0 && <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[7px] font-bold h-3.5 w-3.5 rounded-full flex items-center justify-center">{favoritesCount}</span>}
                </button>
              )}
              {showCart && (
                <button onClick={openCart} className="relative p-2 hover:bg-zinc-50 rounded-xl transition-colors" aria-label="Carrinho">
                  <ShoppingCart className="h-[18px] w-[18px] text-zinc-600" />
                  {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 text-white text-[7px] font-bold h-3.5 w-3.5 rounded-full flex items-center justify-center" style={{ backgroundColor: accent }}>{cartCount}</span>}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Account Overlay */}
      <AccountOverlay
        isOpen={isAccountOpen}
        onClose={() => setIsAccountOpen(false)}
        onCheckoutOpen={() => { setIsAccountOpen(false); openCart(); }}
        onFavoritesOpen={() => { setIsAccountOpen(false); setIsFavoritesOpen(true); }}
      />

      {isFavoritesOpen && (
        <Suspense fallback={null}>
          <FavoritesModal isOpen={isFavoritesOpen} onClose={() => setIsFavoritesOpen(false)} />
        </Suspense>
      )}

      {/* Cart — Desktop: drawer from right, Mobile: full-screen overlay */}
      {isCartOpen && (
        <>
          <div className="cart-drawer-backdrop" onClick={closeCart} />
          <div className="cart-drawer-panel">
            <div className="flex flex-col h-full">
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
                    <div key={`${item.id}-${item.variant ? JSON.stringify(item.variant) : ""}`} className="flex gap-3">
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
        </>
      )}
    </>
  );
});
