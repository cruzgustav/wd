import { X, Heart, Share2, Truck, Shield, RotateCcw, Minus, Plus, Check, MessageCircle, Star, Tag, ShoppingCart, Zap } from "lucide-react";
import { useState, useEffect } from "react";
import { AddToCartButton } from "./AddToCartButton";
import { BuyNowButton } from "./BuyNowButton";
import { ProductMediaCarousel } from "./ProductMediaCarousel";
import { useFavorites } from "../store/useFavorites";
import { useCartUI } from "../store/useCartUI";
import { formatCurrency } from "../lib/utils";
import type { FrontendProduct, FrontendProductVariant } from "../lib/backend";

interface ProductModalProps {
  product: FrontendProduct;
  isOpen: boolean;
  onClose: () => void;
  showReviews?: boolean;
  accentColor?: string;
  freeShippingMin?: number | null;
  acceptPix?: boolean;
  acceptCreditCard?: boolean;
  acceptBoleto?: boolean;
}

type TabId = "info" | "details" | "reviews";

export function ProductModal({ product, isOpen, onClose, showReviews = true, accentColor, freeShippingMin, acceptPix, acceptCreditCard, acceptBoleto }: ProductModalProps) {
  const [activeTab, setActiveTab] = useState<TabId>("info");
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const { toggleFavorite, isFavorite } = useFavorites();
  const [justAdded, setJustAdded] = useState(false);
  const openCart = useCartUI((state) => state.open);
  const accent = accentColor || "#000000";

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  // Reset state when product changes
  useEffect(() => {
    setQuantity(1);
    setSelectedVariants({});
    setActiveTab("info");
  }, [product?._id]);

  if (!isOpen || !product) return null;

  const isFav = isFavorite(product._id);
  const images = product.images ?? [];
  const mainImage = images[0] || "";
  const hasDiscount = product.comparePrice && product.comparePrice > product.price;
  const discountPercent = hasDiscount ? Math.round(100 - (product.price / product.comparePrice) * 100) : 0;
  const inStock = product.quantity > 0 || product.quantity === undefined;
  const lowStock = product.quantity > 0 && product.quantity <= product.lowStockThreshold;
  const outOfStock = product.quantity === 0;

  const handleShare = async () => {
    const text = `Confira ${product.name} por ${formatCurrency(product.price)}!`;
    if (navigator.share) { try { await navigator.share({ title: product.name, text }); } catch {} }
    else { try { await navigator.clipboard.writeText(text); alert("Link copiado!"); } catch {} }
  };

  const handleAddToCart = () => { setJustAdded(true); setTimeout(() => setJustAdded(false), 2500); };

  const handleClose = () => {
    document.body.style.overflow = "";
    onClose();
  };

  // Build tabs based on what's available
  const tabs: { id: TabId; label: string }[] = [
    { id: "info", label: "Info" },
    { id: "details", label: "Detalhes" },
    ...(showReviews ? [{ id: "reviews" as TabId, label: `Avaliações${product.reviewCount > 0 ? ` (${product.reviewCount})` : ""}` }] : []),
  ];

  // Payment methods available
  const paymentMethods = [
    acceptPix !== false ? "PIX" : null,
    acceptCreditCard !== false ? "Cartão" : null,
    acceptBoleto !== false ? "Boleto" : null,
  ].filter(Boolean);

  return (
    <>
      {/* Full-screen overlay */}
      <div className="fixed inset-0 z-50 bg-white flex flex-col animate-fade-in">
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 md:px-6 h-16 border-b border-zinc-100 shrink-0">
          <button onClick={handleClose} className="p-2 -ml-2 hover:bg-zinc-100 rounded-full transition-colors" aria-label="Fechar">
            <X className="h-5 w-5 text-zinc-600" />
          </button>
          <div className="flex items-center gap-0.5">
            <button onClick={() => toggleFavorite({ id: product._id, name: product.name, price: product.price, image: mainImage })} className="p-2 hover:bg-zinc-100 rounded-full transition-colors" aria-label="Favoritar">
              <Heart className={`h-5 w-5 ${isFav ? "fill-red-500 text-red-500" : "text-zinc-500"}`} />
            </button>
            <button onClick={handleShare} className="p-2 hover:bg-zinc-100 rounded-full transition-colors" aria-label="Compartilhar">
              <Share2 className="h-5 w-5 text-zinc-500" />
            </button>
          </div>
        </div>

        {/* Content — Desktop: side-by-side, Mobile: stacked */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="md:flex md:h-full">
            {/* Image side — Desktop left half */}
            <div className="md:w-1/2 md:flex-shrink-0 relative">
              <div className="relative aspect-square w-full overflow-hidden bg-zinc-100 md:sticky md:top-0 md:h-full">
                <ProductMediaCarousel media={images} />
                <div className="absolute top-3 left-3 flex flex-col gap-1 z-10">
                  {product.isNew && <span className="bg-emerald-500 text-white text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">Novo</span>}
                  {hasDiscount && <span className="bg-red-500 text-white text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">-{discountPercent}%</span>}
                  {product.isDigital && <span className="bg-violet-500 text-white text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">Digital</span>}
                </div>
              </div>
            </div>

            {/* Info side — Desktop right half */}
            <div className="md:w-1/2 md:overflow-y-auto md:h-full">
              {/* Name + Price */}
              <div className="px-5 md:px-8 pt-5 md:pt-8 pb-3">
                {product.brand && <p className="text-[10px] md:text-xs text-zinc-400 font-semibold uppercase tracking-widest mb-0.5">{product.brand}</p>}
                <h2 className="text-xl md:text-2xl lg:text-3xl font-extrabold tracking-tight leading-tight line-clamp-2">{product.name}</h2>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-2xl md:text-3xl font-black text-zinc-900">{formatCurrency(product.price)}</span>
                  {hasDiscount && <span className="text-sm md:text-base text-zinc-400 line-through font-medium">{formatCurrency(product.comparePrice)}</span>}
                </div>
                <p className="text-[11px] md:text-xs text-zinc-400 mt-1">ou 3x de {formatCurrency(product.price / 3)} sem juros</p>
                <div className="mt-2 flex items-center gap-2.5">
                  {!inStock || outOfStock ? <span className="text-[11px] md:text-xs font-bold text-red-500">Esgotado</span>
                    : lowStock ? <span className="text-[11px] md:text-xs font-bold text-amber-600">Últimas {product.quantity} unidades!</span>
                    : <span className="text-[11px] md:text-xs font-bold text-emerald-600">Em estoque</span>
                  }
                  {showReviews && product.reviewCount > 0 && (
                    <span className="text-[11px] md:text-xs text-amber-500 font-bold flex items-center gap-0.5"><Star className="h-3.5 w-3.5 fill-amber-500" />{product.averageRating} ({product.reviewCount})</span>
                  )}
                </div>
                {freeShippingMin && (
                  <p className="text-[10px] md:text-xs text-emerald-600 font-semibold mt-1.5 flex items-center gap-1"><Truck className="h-3 w-3" />Frete grátis acima de {formatCurrency(freeShippingMin)}</p>
                )}
              </div>

              {/* Tabs */}
              <div className="flex border-b border-zinc-100 px-5 md:px-8">
                {tabs.map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 py-3 text-[11px] md:text-xs font-bold uppercase tracking-wider transition-colors relative ${activeTab === tab.id ? "text-zinc-900" : "text-zinc-400"}`}>
                    {tab.label}
                    {activeTab === tab.id && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-10 h-0.5 rounded-full" style={{ backgroundColor: accent }} />}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <div className="px-5 md:px-8 py-4 md:py-6 pb-32 md:pb-40">
                {activeTab === "info" && (
                  <div className="space-y-4">
                    {/* Quantity */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Quantidade</span>
                      <div className="flex items-center border border-zinc-200 rounded-xl overflow-hidden">
                        <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-3.5 py-2.5 hover:bg-zinc-50 text-zinc-600 active:bg-zinc-100 transition-colors"><Minus className="h-4 w-4" /></button>
                        <span className="px-4 py-2.5 text-sm font-bold min-w-[40px] text-center border-x border-zinc-200 select-none">{quantity}</span>
                        <button onClick={() => setQuantity(quantity + 1)} className="px-3.5 py-2.5 hover:bg-zinc-50 text-zinc-600 active:bg-zinc-100 transition-colors"><Plus className="h-4 w-4" /></button>
                      </div>
                    </div>
                    {/* Variants */}
                    {product.variants.length > 0 && product.variants.map(variant => (
                      <div key={variant.id}>
                        <span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2 block">{variant.name}</span>
                        <div className="flex flex-wrap gap-2">
                          {variant.options.map(option => (
                            <button key={option} onClick={() => setSelectedVariants(prev => ({ ...prev, [variant.name]: option }))}
                              className={`rounded-lg border-2 px-4 py-2 text-sm font-medium transition-all ${
                                selectedVariants[variant.name] === option
                                  ? "text-white"
                                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                              }`}
                              style={selectedVariants[variant.name] === option ? { backgroundColor: accent, borderColor: accent } : {}}>
                              {option}
                              {variant.price && <span className="ml-1.5 text-[10px] opacity-70">{formatCurrency(variant.price)}</span>}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    {/* Tags */}
                    {product.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {product.tags.map(tag => (
                          <span key={tag} className="inline-flex items-center gap-1 text-[10px] md:text-xs bg-zinc-100 text-zinc-500 px-2.5 py-1 rounded-full"><Tag className="h-2.5 w-2.5" />{tag}</span>
                        ))}
                      </div>
                    )}
                    {/* Trust badges */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div className="flex flex-col items-center gap-1.5 p-3 md:p-4 rounded-xl bg-zinc-50"><Truck className="h-5 w-5 text-zinc-500" /><span className="text-[9px] md:text-[10px] font-semibold text-zinc-600 leading-tight text-center">Frete Grátis</span></div>
                      <div className="flex flex-col items-center gap-1.5 p-3 md:p-4 rounded-xl bg-zinc-50"><Shield className="h-5 w-5 text-zinc-500" /><span className="text-[9px] md:text-[10px] font-semibold text-zinc-600 leading-tight text-center">Compra Segura</span></div>
                      <div className="flex flex-col items-center gap-1.5 p-3 md:p-4 rounded-xl bg-zinc-50"><RotateCcw className="h-5 w-5 text-zinc-500" /><span className="text-[9px] md:text-[10px] font-semibold text-zinc-600 leading-tight text-center">Troca Fácil</span></div>
                    </div>
                    {/* Payment methods */}
                    {paymentMethods.length > 0 && (
                      <p className="text-[10px] md:text-xs text-zinc-400 text-center pt-1">Pague com {paymentMethods.join(", ")}</p>
                    )}
                  </div>
                )}
                {activeTab === "details" && (
                  <div className="space-y-4">
                    {product.shortDescription && <p className="text-sm font-semibold text-zinc-700">{product.shortDescription}</p>}
                    {product.description ? <p className="text-sm text-zinc-600 leading-relaxed whitespace-pre-line">{product.description}</p> : <p className="text-sm text-zinc-400">Nenhuma descrição disponível.</p>}
                    {product.brand && <div><span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1 block">Marca</span><span className="text-sm text-zinc-700">{product.brand}</span></div>}
                    {product.model && <div><span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1 block">Modelo</span><span className="text-sm text-zinc-700">{product.model}</span></div>}
                    {product.sku && <div><span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1 block">SKU</span><span className="text-sm text-zinc-700 font-mono">{product.sku}</span></div>}
                    {product.collections.length > 0 && (
                      <div><span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1.5 block">Coleções</span>
                        <div className="flex flex-wrap gap-1.5">{product.collections.map(col => <span key={col.id || col.slug} className="rounded-lg bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-600">{col.name}</span>)}</div>
                      </div>
                    )}
                    {product.category && (
                      <div><span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1 block">Categoria</span><span className="rounded-lg bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-600">{product.category}</span></div>
                    )}
                  </div>
                )}
                {activeTab === "reviews" && (
                  <div className="space-y-3">
                    {product.reviewCount > 0 ? (
                      <>
                        <div className="flex items-center gap-3 p-4 bg-amber-50 rounded-xl">
                          <span className="text-3xl font-black text-amber-600">{product.averageRating}</span>
                          <div>
                            <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-4 w-4 ${i < Math.round(product.averageRating) ? "fill-amber-500 text-amber-500" : "text-zinc-200"}`} />)}</div>
                            <p className="text-[11px] text-zinc-500 mt-0.5">{product.reviewCount} {product.reviewCount === 1 ? "avaliação" : "avaliações"}</p>
                          </div>
                        </div>
                        {product.reviews.slice(0, 5).map(review => (
                          <div key={review.id} className="p-3 bg-zinc-50 rounded-xl">
                            <div className="flex items-center gap-1.5 mb-1">
                              <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-3 w-3 ${i < review.rating ? "fill-amber-500 text-amber-500" : "text-zinc-200"}`} />)}</div>
                              {review.isVerified && <span className="text-[9px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full font-bold">Verificado</span>}
                            </div>
                            {review.title && <p className="text-xs font-semibold text-zinc-800">{review.title}</p>}
                            {review.comment && <p className="text-[11px] text-zinc-600 mt-0.5">{review.comment}</p>}
                          </div>
                        ))}
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 gap-3">
                        <div className="h-14 w-14 rounded-full bg-zinc-100 flex items-center justify-center"><MessageCircle className="h-6 w-6 text-zinc-400" /></div>
                        <p className="text-sm text-zinc-500 font-medium">Nenhuma avaliação ainda</p>
                        <p className="text-[11px] text-zinc-400">Seja o primeiro a avaliar</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Fixed bottom action bar */}
        <div className="fixed bottom-0 left-0 right-0 z-[51] bg-white border-t border-zinc-100 px-5 md:px-8 py-4 space-y-2.5">
          <div className="store-container">
            <div className="flex flex-col md:flex-row gap-2.5">
              {/* Primary: Comprar Agora */}
              {!outOfStock ? (
                <BuyNowButton
                  item={{ id: product._id, name: product.name, price: product.price, image: mainImage, variant: selectedVariants }}
                  quantity={quantity}
                  className="w-full md:flex-1 h-12 rounded-xl text-sm font-bold gap-2"
                  accentColor={accent}
                />
              ) : (
                <button disabled className="w-full md:flex-1 h-12 rounded-xl text-sm font-bold bg-zinc-200 text-zinc-400 cursor-not-allowed flex items-center justify-center gap-2">
                  Produto Esgotado
                </button>
              )}

              {/* Secondary: Adicionar ao Carrinho */}
              {!outOfStock && (
                <AddToCartButton
                  item={{ id: product._id, name: product.name, price: product.price, image: mainImage, variant: selectedVariants }}
                  quantity={quantity}
                  className="w-full md:w-auto md:px-8 h-12 rounded-xl text-sm font-bold gap-2"
                  onAdded={handleAddToCart}
                  accentColor={accent}
                  variant="outlined"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Added to cart toast */}
      {justAdded && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 z-[60] rounded-2xl bg-emerald-50 border border-emerald-100 px-4 py-3 flex items-center gap-2 shadow-lg animate-slide-in-bottom">
          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="text-sm font-medium text-emerald-700">Adicionado ao carrinho!</span>
          <button onClick={() => { openCart(); setJustAdded(false); }} className="ml-auto text-xs font-bold text-emerald-600 hover:underline">Ver carrinho</button>
        </div>
      )}
    </>
  );
}
