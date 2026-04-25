import { memo, useState, useCallback } from "react";
import Heart from "lucide-react/dist/esm/icons/heart";
import ShoppingBag from "lucide-react/dist/esm/icons/shopping-bag";
import Star from "lucide-react/dist/esm/icons/star";
import { useFavorites } from "../store/useFavorites";
import { useCart } from "../store/useCart";
import { formatCurrency, optimizeImageUrl } from "../lib/utils";
import type { FrontendProduct } from "../lib/backend";

interface ProductCardProps {
  product: FrontendProduct;
  onClick?: (product: FrontendProduct) => void;
  cardStyle?: string;
  showReviews?: boolean;
  accentColor?: string;
  isAboveFold?: boolean;
}

export const ProductCard = memo(function ProductCard({ product, onClick, cardStyle = "card", showReviews = true, accentColor, isAboveFold = false }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const isFav = useFavorites((s) => s.items.some(i => i.id === product._id));
  const toggleFavorite = useFavorites((s) => s.toggleFavorite);
  const addItem = useCart((s) => s.addItem);
  const [justAdded, setJustAdded] = useState(false);

  const mainImage = product.images?.[0] || "";
  const optimizedImage = optimizeImageUrl(mainImage, 300, 300);
  const hasDiscount = !!(product.comparePrice && product.comparePrice > product.price);
  const discountPercent = hasDiscount ? Math.round(100 - (product.price / product.comparePrice!) * 100) : 0;
  const outOfStock = product.quantity === 0;
  const lowStock = product.quantity > 0 && product.quantity <= product.lowStockThreshold;

  const handleClick = useCallback(() => { onClick?.(product); }, [onClick, product]);

  const handleQuickAdd = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock) return;
    addItem({ id: product._id, name: product.name, price: product.price, image: mainImage, quantity: 1 });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  }, [outOfStock, addItem, product._id, product.name, product.price, mainImage]);

  const handleFavorite = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite({ id: product._id, name: product.name, price: product.price, image: mainImage });
  }, [toggleFavorite, product._id, product.name, product.price, mainImage]);

  const handleImgError = useCallback(() => { setImgError(true); }, []);

  // List style
  if (cardStyle === "list") {
    return (
      <article
        className="flex items-center gap-3 p-3 bg-white rounded-2xl border border-zinc-100 cursor-pointer"
        onClick={handleClick}
        role="button"
        tabIndex={0}
        aria-label={`${product.name} — ${formatCurrency(product.price)}`}
      >
        <div className="w-16 h-16 flex-shrink-0 overflow-hidden rounded-xl bg-zinc-100 relative">
          {mainImage && !imgError ? (
            <img src={optimizedImage} alt={product.name} width={64} height={64} className="h-full w-full object-cover" loading="lazy" decoding="async" onError={handleImgError} />
          ) : (
            <div className="h-full w-full flex items-center justify-center"><span className="text-lg opacity-30">📦</span></div>
          )}
          {hasDiscount && <span className="absolute top-0.5 left-0.5 bg-red-500 text-white text-[6px] font-bold px-1.5 py-0.5 rounded-md leading-none">-{discountPercent}%</span>}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-xs font-semibold text-zinc-900 line-clamp-1">{product.name}</h3>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className={`text-sm font-black ${hasDiscount ? "text-emerald-600" : "text-zinc-900"}`}>{formatCurrency(product.price)}</span>
            {hasDiscount && <span className="text-[9px] text-zinc-400 line-through">{formatCurrency(product.comparePrice!)}</span>}
          </div>
        </div>
        <button onClick={handleFavorite} className="p-2 shrink-0" aria-label={isFav ? "Remover dos favoritos" : "Adicionar aos favoritos"}>
          <Heart className={`h-4 w-4 ${isFav ? "fill-red-500 text-red-500" : "text-zinc-400"}`} />
        </button>
      </article>
    );
  }

  // Grid card — optimized for performance
  return (
    <div
      className="group cursor-pointer rounded-xl overflow-hidden shadow-sm md:hover:shadow-md transition-shadow duration-200"
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick?.(product); } }}
      aria-label={`${product.name} — ${formatCurrency(product.price)}`}
    >
      {/* Square image — explicit dimensions prevent reflow */}
      <div className="aspect-square w-full overflow-hidden bg-zinc-100 relative">
        {mainImage && !imgError ? (
          <img
            src={optimizedImage}
            alt={product.name}
            className="product-img h-full w-full object-cover"
            width={300}
            height={300}
            loading={isAboveFold ? "eager" : "lazy"}
            decoding={isAboveFold ? "sync" : "async"}
            fetchPriority={isAboveFold ? "high" : "low"}
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
            onError={handleImgError}
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center">
            <span className="text-xl opacity-20">📦</span>
          </div>
        )}

        {/* Badges — only discount, minimal */}
        {hasDiscount && (
          <span className="absolute top-1.5 left-1.5 md:top-2 md:left-2 bg-red-500 text-white text-[7px] md:text-[8px] font-bold px-2 md:px-2.5 py-0.5 md:py-1 rounded-md leading-none shadow-sm">-{discountPercent}%</span>
        )}
        {product.isNew && !hasDiscount && (
          <span className="absolute top-1.5 left-1.5 md:top-2 md:left-2 bg-emerald-500 text-white text-[7px] md:text-[8px] font-bold px-2 md:px-2.5 py-0.5 md:py-1 rounded-md leading-none shadow-sm">Novo</span>
        )}

        {/* Favorite */}
        <button
          onClick={handleFavorite}
          className="absolute top-1.5 right-1.5 md:top-2 md:right-2 h-7 w-7 md:h-8 md:w-8 rounded-full bg-white/90 shadow-sm flex items-center justify-center active:scale-90 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
          aria-label={isFav ? "Remover dos favoritos" : "Favoritar"}
        >
          <Heart className={`h-3.5 w-3.5 md:h-4 md:w-4 ${isFav ? "fill-red-500 text-red-500" : "text-zinc-500"}`} />
        </button>

        {/* Quick add */}
        {!outOfStock && (
          <button
            onClick={handleQuickAdd}
            className={`absolute bottom-1.5 right-1.5 md:bottom-2 md:right-2 h-7 w-7 md:h-8 md:w-8 rounded-full shadow-sm flex items-center justify-center active:scale-90 md:opacity-0 md:group-hover:opacity-100 transition-opacity ${
              justAdded ? "bg-emerald-500 text-white" : "bg-white/90 text-zinc-600"
            }`}
            aria-label="Adicionar ao carrinho"
          >
            {justAdded ? <span className="text-[9px] md:text-[10px] font-bold">✓</span> : <ShoppingBag className="h-3.5 w-3.5 md:h-4 md:w-4" />}
          </button>
        )}

        {/* Out of stock */}
        {outOfStock && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
            <span className="text-[8px] md:text-[10px] font-bold uppercase tracking-wider text-zinc-500 bg-white/90 px-2 md:px-3 py-0.5 md:py-1 rounded-full">Esgotado</span>
          </div>
        )}

        {/* Low stock */}
        {lowStock && !outOfStock && (
          <span className="absolute bottom-1.5 left-1.5 md:bottom-2 md:left-2 bg-amber-500 text-white text-[7px] md:text-[8px] font-bold px-2 md:px-2.5 py-0.5 rounded-md leading-none shadow-sm">Últimas</span>
        )}
      </div>

      {/* Text info */}
      <div className="mt-1.5 md:mt-2 px-0.5 md:px-1">
        <h3 className="text-[11px] md:text-sm font-semibold text-zinc-800 line-clamp-1 leading-tight">{product.name}</h3>
        <div className="flex items-baseline gap-1 mt-0.5">
          <span className={`text-xs md:text-base font-black ${hasDiscount ? "text-emerald-600" : "text-zinc-900"}`}>{formatCurrency(product.price)}</span>
          {hasDiscount && <span className="text-[9px] md:text-xs text-zinc-400 line-through">{formatCurrency(product.comparePrice!)}</span>}
        </div>
        {showReviews && product.reviewCount > 0 && (
          <div className="flex items-center gap-0.5 mt-0.5">
            <Star className="h-2.5 w-2.5 md:h-3 md:w-3 fill-amber-400 text-amber-400" />
            <span className="text-[8px] md:text-[10px] text-zinc-400">{product.averageRating}</span>
          </div>
        )}
      </div>
    </div>
  );
});
