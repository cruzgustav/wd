import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";
import Heart from "lucide-react/dist/esm/icons/heart";
import Share2 from "lucide-react/dist/esm/icons/share-2";
import Truck from "lucide-react/dist/esm/icons/truck";
import Shield from "lucide-react/dist/esm/icons/shield";
import RotateCcw from "lucide-react/dist/esm/icons/rotate-ccw";
import Minus from "lucide-react/dist/esm/icons/minus";
import Plus from "lucide-react/dist/esm/icons/plus";
import Check from "lucide-react/dist/esm/icons/check";
import MessageCircle from "lucide-react/dist/esm/icons/message-circle";
import Star from "lucide-react/dist/esm/icons/star";
import Tag from "lucide-react/dist/esm/icons/tag";
import ShoppingCart from "lucide-react/dist/esm/icons/shopping-cart";
import ChevronLeft from "lucide-react/dist/esm/icons/chevron-left";
import ChevronRight from "lucide-react/dist/esm/icons/chevron-right";
import { useState, useEffect, useCallback, Suspense } from "react";
import { lazy } from "react";
const BuyNowButton = lazy(() => import("./BuyNowButton").then(m => ({ default: m.BuyNowButton })));
import { useCart } from "../store/useCart";
import { useFavorites } from "../store/useFavorites";
import { useCartUI } from "../store/useCartUI";
import { formatCurrency } from "../lib/utils";
import type { FrontendProduct } from "../lib/backend";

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
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imgErrors, setImgErrors] = useState<Set<number>>(new Set());
  const { toggleFavorite, isFavorite } = useFavorites();
  const addItem = useCart((state) => state.addItem);
  const [justAdded, setJustAdded] = useState(false);
  const openCart = useCartUI((state) => state.open);
  const accent = accentColor || "#000000";

  useEffect(() => {
    if (isOpen) { document.body.style.overflow = "hidden"; }
    else { document.body.style.overflow = ""; }
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  useEffect(() => {
    setQuantity(1);
    setSelectedVariants({});
    setActiveTab("info");
    setCurrentImageIndex(0);
    setImgErrors(new Set());
  }, [product?._id]);

  if (!isOpen || !product) return null;

  const isFav = isFavorite(product._id);
  const images = product.images ?? [];
  const mainImage = images[0] || "";
  const hasDiscount = product.comparePrice && product.comparePrice > product.price;
  const discountPercent = hasDiscount ? Math.round(100 - (product.price / product.comparePrice!) * 100) : 0;
  const inStock = product.quantity > 0 || product.quantity === undefined;
  const lowStock = product.quantity > 0 && product.quantity <= product.lowStockThreshold;
  const outOfStock = product.quantity === 0;

  const cartItem = { id: product._id, name: product.name, price: product.price, image: mainImage, variant: selectedVariants };

  const handleShare = async () => {
    const text = `Confira ${product.name} por ${formatCurrency(product.price)}!`;
    if (navigator.share) { try { await navigator.share({ title: product.name, text }); } catch {} }
    else { try { await navigator.clipboard.writeText(text); alert("Link copiado!"); } catch {} }
  };

  const handleAddToCart = () => {
    addItem({ ...cartItem, quantity });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2500);
  };

  const handleClose = () => {
    document.body.style.overflow = "";
    onClose();
  };

  const goPrevImage = () => setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  const goNextImage = () => setCurrentImageIndex((prev) => (prev + 1) % images.length);

  const handleImgError = useCallback((i: number) => {
    setImgErrors((prev) => new Set(prev).add(i));
  }, []);

  const tabs: { id: TabId; label: string }[] = [
    { id: "info", label: "Info" },
    { id: "details", label: "Detalhes" },
    ...(showReviews ? [{ id: "reviews" as TabId, label: `Avaliações${product.reviewCount > 0 ? ` (${product.reviewCount})` : ""}` }] : []),
  ];

  const paymentMethods = [
    acceptPix !== false ? "PIX" : null,
    acceptCreditCard !== false ? "Cartão" : null,
    acceptBoleto !== false ? "Boleto" : null,
  ].filter(Boolean);

  const isVideoUrl = (url: string) =>
    /\.(mp4|webm|ogg)$/i.test(url) || url.includes("video");

  return (
    <>
      <div className="product-modal-backdrop" role="dialog" aria-modal="true" aria-label={product.name}>
        <div className="product-modal-content">

          {/* ═══ MOBILE: top bar ═══ */}
          <header className="flex md:hidden items-center justify-between px-4 h-14 border-b border-zinc-100 shrink-0 bg-white">
            <button onClick={handleClose} className="p-2 -ml-2 hover:bg-zinc-100 rounded-full transition-colors" aria-label="Voltar">
              <ArrowLeft className="h-5 w-5 text-zinc-600" />
            </button>
            <div className="flex items-center gap-1">
              <button onClick={() => toggleFavorite({ id: product._id, name: product.name, price: product.price, image: mainImage })} className="p-2 hover:bg-zinc-100 rounded-full transition-colors" aria-label="Favoritar">
                <Heart className={`h-5 w-5 ${isFav ? "fill-red-500 text-red-500" : "text-zinc-500"}`} />
              </button>
              <button onClick={handleShare} className="p-2 hover:bg-zinc-100 rounded-full transition-colors" aria-label="Compartilhar">
                <Share2 className="h-5 w-5 text-zinc-500" />
              </button>
            </div>
          </header>

          {/* ═══ LEFT: Media ═══ */}
          <div className="product-modal-media">
            {/* Mobile carousel */}
            <div className="md:hidden relative aspect-square w-full overflow-hidden bg-zinc-100 shrink-0">
              {images.map((url, i) => {
                // Only render current ± 1 images to reduce DOM weight
                if (Math.abs(i - currentImageIndex) > 1 && i !== 0) return null;
                const active = i === currentImageIndex;
                const isVideo = isVideoUrl(url);
                const hasError = imgErrors.has(i);
                return (
                  <div key={url + i} className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${active ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"}`}>
                    {isVideo ? (<video src={url} className="h-full w-full object-cover" controls={active} playsInline preload={i === 0 ? "metadata" : "none"} />)
                      : hasError ? (<div className="h-full w-full flex items-center justify-center bg-zinc-100"><span className="text-4xl opacity-30">📦</span></div>)
                      : (<img src={url} alt={`Produto ${i + 1}`} className="h-full w-full object-cover" loading={i === 0 ? "eager" : "lazy"} decoding="async" onError={() => handleImgError(i)} />)}
                  </div>
                );
              })}
              <div className="absolute top-3 left-3 flex flex-col gap-1 z-20">
                {product.isNew && <span className="bg-emerald-500 text-white text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">Novo</span>}
                {hasDiscount && <span className="bg-red-500 text-white text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">-{discountPercent}%</span>}
                {product.isDigital && <span className="bg-violet-500 text-white text-[9px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">Digital</span>}
              </div>
              {images.length > 1 && (
                <>
                  <button onClick={goPrevImage} className="absolute left-2 top-1/2 -translate-y-1/2 z-20 h-9 w-9 flex items-center justify-center rounded-full bg-white/80 shadow-sm hover:bg-white transition-colors"><ChevronLeft className="h-5 w-5 text-zinc-700" /></button>
                  <button onClick={goNextImage} className="absolute right-2 top-1/2 -translate-y-1/2 z-20 h-9 w-9 flex items-center justify-center rounded-full bg-white/80 shadow-sm hover:bg-white transition-colors"><ChevronRight className="h-5 w-5 text-zinc-700" /></button>
                  <div className="pointer-events-none absolute bottom-3 left-0 right-0 z-20 flex items-center justify-center gap-1.5">
                    {images.map((_, i) => (<span key={i} className={`h-1.5 rounded-full bg-white transition-all duration-300 shadow-sm ${i === currentImageIndex ? "w-4 opacity-100" : "w-1.5 opacity-60"}`} />))}
                  </div>
                </>
              )}
            </div>

            {/* Desktop: image + thumbs */}
            <div className="hidden md:flex flex-col h-full w-full">
              <div className="flex-1 relative overflow-hidden bg-zinc-50">
                {images.map((url, i) => {
                  // Only render current ± 1 images to reduce DOM weight
                  if (Math.abs(i - currentImageIndex) > 1 && i !== 0) return null;
                  const active = i === currentImageIndex;
                  const isVideo = isVideoUrl(url);
                  const hasError = imgErrors.has(i);
                  return (
                    <div key={url + i} className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${active ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"}`}>
                      {isVideo ? (<video src={url} className="h-full w-full object-contain" controls={active} playsInline preload={i === 0 ? "metadata" : "none"} />)
                        : hasError ? (<div className="h-full w-full flex items-center justify-center bg-zinc-50"><span className="text-5xl opacity-30">📦</span></div>)
                        : (<img src={url} alt={`Produto ${i + 1}`} className="h-full w-full object-contain" loading={i === 0 ? "eager" : "lazy"} decoding="async" onError={() => handleImgError(i)} />)}
                    </div>
                  );
                })}
                <div className="absolute top-5 left-5 flex flex-col gap-2 z-20">
                  {product.isNew && <span className="bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full shadow-sm">Novo</span>}
                  {hasDiscount && <span className="bg-red-500 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full shadow-sm">-{discountPercent}%</span>}
                  {product.isDigital && <span className="bg-violet-500 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full shadow-sm">Digital</span>}
                </div>
                <div className="absolute top-5 right-5 flex flex-col gap-2 z-20">
                  <button onClick={() => toggleFavorite({ id: product._id, name: product.name, price: product.price, image: mainImage })} className="h-10 w-10 flex items-center justify-center rounded-full bg-white/90 shadow-md border border-zinc-100 hover:bg-white hover:scale-105 transition-all" aria-label="Favoritar">
                    <Heart className={`h-5 w-5 ${isFav ? "fill-red-500 text-red-500" : "text-zinc-500"}`} />
                  </button>
                  <button onClick={handleShare} className="h-10 w-10 flex items-center justify-center rounded-full bg-white/90 shadow-md border border-zinc-100 hover:bg-white hover:scale-105 transition-all" aria-label="Compartilhar">
                    <Share2 className="h-5 w-5 text-zinc-500" />
                  </button>
                </div>
                {images.length > 1 && (
                  <>
                    <button onClick={goPrevImage} className="absolute left-4 top-1/2 -translate-y-1/2 z-20 h-11 w-11 flex items-center justify-center rounded-full bg-white/90 shadow-md border border-zinc-100 hover:bg-white hover:scale-105 transition-all"><ChevronLeft className="h-5 w-5 text-zinc-700" /></button>
                    <button onClick={goNextImage} className="absolute right-4 top-1/2 -translate-y-1/2 z-20 h-11 w-11 flex items-center justify-center rounded-full bg-white/90 shadow-md border border-zinc-100 hover:bg-white hover:scale-105 transition-all"><ChevronRight className="h-5 w-5 text-zinc-700" /></button>
                  </>
                )}
                {images.length > 1 && (
                  <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 bg-black/50 text-white text-[11px] font-medium px-3.5 py-1.5 rounded-full">
                    {currentImageIndex + 1} / {images.length}
                  </div>
                )}
              </div>
              {images.length > 1 && (
                <div className="shrink-0 flex gap-2.5 p-4 bg-white border-t border-zinc-100 overflow-x-auto scrollbar-hide">
                  {images.map((url, i) => {
                    const isVideo = isVideoUrl(url);
                    const hasError = imgErrors.has(i);
                    return (
                      <button key={url + i} onClick={() => setCurrentImageIndex(i)}
                        className={`shrink-0 h-[68px] w-[68px] rounded-lg overflow-hidden border-2 transition-all ${i === currentImageIndex ? "border-zinc-900 shadow-sm ring-1 ring-zinc-900/20" : "border-zinc-200 hover:border-zinc-400 opacity-60 hover:opacity-100"}`}>
                        {isVideo ? (<div className="h-full w-full flex items-center justify-center bg-zinc-100"><span className="text-lg">🎬</span></div>)
                          : hasError ? (<div className="h-full w-full flex items-center justify-center bg-zinc-100"><span className="text-sm opacity-30">📦</span></div>)
                          : (<img src={url} alt={`Thumb ${i + 1}`} className="h-full w-full object-cover" />)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ═══ RIGHT: Product Info ═══ */}
          <div className="product-modal-info">

            {/* Desktop: Header bar */}
            <header className="hidden md:flex items-center gap-4 px-8 py-5 border-b border-zinc-100 shrink-0">
              <button onClick={handleClose} className="flex items-center justify-center h-10 w-10 rounded-xl hover:bg-zinc-100 transition-colors -ml-1" aria-label="Voltar">
                <ArrowLeft className="h-5 w-5 text-zinc-600" />
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-bold text-zinc-900 truncate">{product.name}</h2>
                {product.brand && <p className="text-[10px] text-zinc-400 font-semibold uppercase tracking-widest mt-0.5">{product.brand}</p>}
              </div>
            </header>

            {/* Scrollable content */}
            <main className="flex-1 min-h-0 overflow-y-auto">

              {/* ── Desktop: Price section ── */}
              <section className="hidden md:block px-8 pt-6 pb-0" aria-label="Preço">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-black text-zinc-900">{formatCurrency(product.price)}</span>
                  {hasDiscount && <span className="text-base text-zinc-400 line-through font-medium">{formatCurrency(product.comparePrice!)}</span>}
                </div>
                <p className="text-[13px] text-zinc-400 mt-1.5">ou 3x de {formatCurrency(product.price / 3)} sem juros</p>
                <div className="mt-3 flex items-center gap-4 flex-wrap">
                  {!inStock || outOfStock ? <span className="text-[13px] font-bold text-red-500">Esgotado</span>
                    : lowStock ? <span className="text-[13px] font-bold text-amber-600">Últimas {product.quantity} unidades!</span>
                    : <span className="text-[13px] font-bold text-emerald-600">Em estoque</span>
                  }
                  {showReviews && product.reviewCount > 0 && (
                    <span className="text-[13px] text-amber-500 font-bold flex items-center gap-1"><Star className="h-4 w-4 fill-amber-500" />{product.averageRating} ({product.reviewCount})</span>
                  )}
                </div>
                {freeShippingMin && (
                  <p className="text-[12px] text-emerald-600 font-semibold mt-3 flex items-center gap-1.5"><Truck className="h-4 w-4" />Frete grátis acima de {formatCurrency(freeShippingMin)}</p>
                )}
              </section>

              {/* ── Desktop: Variants + Quantity ── */}
              <section className="hidden md:block px-8 pt-6 pb-0 space-y-5" aria-label="Opções">
                {product.variants.length > 0 && product.variants.map(variant => (
                  <div key={variant.id}>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 mb-3 block">
                      {variant.name}
                      {selectedVariants[variant.name] && <span className="text-zinc-600 normal-case tracking-normal ml-2 font-semibold">: {selectedVariants[variant.name]}</span>}
                    </span>
                    <div className="flex flex-wrap gap-2.5">
                      {variant.options.map(option => (
                        <button key={option} onClick={() => setSelectedVariants(prev => ({ ...prev, [variant.name]: option }))}
                          className={`rounded-xl border-2 px-5 py-3 text-[13px] font-medium transition-all ${
                            selectedVariants[variant.name] === option
                              ? "text-white shadow-sm"
                              : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
                          }`}
                          style={selectedVariants[variant.name] === option ? { backgroundColor: accent, borderColor: accent } : {}}>
                          {option}
                          {variant.price && <span className="ml-2 text-[10px] opacity-70">{formatCurrency(variant.price)}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">Quantidade</span>
                  <div className="flex items-center border border-zinc-200 rounded-xl overflow-hidden">
                    <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-4 py-3 hover:bg-zinc-50 text-zinc-600 active:bg-zinc-100 transition-colors"><Minus className="h-4 w-4" /></button>
                    <span className="px-5 py-3 text-sm font-bold min-w-[48px] text-center border-x border-zinc-200 select-none">{quantity}</span>
                    <button onClick={() => setQuantity(quantity + 1)} className="px-4 py-3 hover:bg-zinc-50 text-zinc-600 active:bg-zinc-100 transition-colors"><Plus className="h-4 w-4" /></button>
                  </div>
                </div>
              </section>

              {/* ── Desktop: Trust badges ── */}
              <section className="hidden md:block px-8 pt-6 pb-0" aria-label="Garantias">
                <div className="grid grid-cols-3 gap-3">
                  <div className="flex flex-col items-center gap-2 py-4 px-3 rounded-xl bg-zinc-50"><Truck className="h-5 w-5 text-zinc-500" /><span className="text-[10px] font-semibold text-zinc-600 leading-tight text-center">Frete Grátis</span></div>
                  <div className="flex flex-col items-center gap-2 py-4 px-3 rounded-xl bg-zinc-50"><Shield className="h-5 w-5 text-zinc-500" /><span className="text-[10px] font-semibold text-zinc-600 leading-tight text-center">Compra Segura</span></div>
                  <div className="flex flex-col items-center gap-2 py-4 px-3 rounded-xl bg-zinc-50"><RotateCcw className="h-5 w-5 text-zinc-500" /><span className="text-[10px] font-semibold text-zinc-600 leading-tight text-center">Troca Fácil</span></div>
                </div>
                {paymentMethods.length > 0 && (
                  <p className="text-[11px] text-zinc-400 text-center mt-3">Pague com {paymentMethods.join(", ")}</p>
                )}
              </section>

              {/* ── Desktop: divider before tabs ── */}
              <div className="hidden md:block mx-8 mt-6 border-t border-zinc-100" />

              {/* ── TABS ── */}
              <nav className="flex border-b border-zinc-100 px-5 md:px-8 md:mt-2 mt-3" aria-label="Seções do produto">
                {tabs.map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    role="tab" aria-selected={activeTab === tab.id}
                    className={`flex-1 py-3.5 text-[11px] font-bold uppercase tracking-wider transition-colors relative ${activeTab === tab.id ? "text-zinc-900" : "text-zinc-400 hover:text-zinc-600"}`}>
                    {tab.label}
                    {activeTab === tab.id && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-10 h-0.5 rounded-full" style={{ backgroundColor: accent }} />}
                  </button>
                ))}
              </nav>

              {/* ── TAB CONTENT ── */}
              <div role="tabpanel" className="px-5 py-5 md:px-8 md:py-6 pb-32 md:pb-10">
                {activeTab === "info" && (
                  <div className="space-y-5">
                    {/* Mobile: Name + Price */}
                    <section className="md:hidden" aria-label="Preço">
                      {product.brand && <p className="text-[10px] text-zinc-400 font-semibold uppercase tracking-widest mb-1">{product.brand}</p>}
                      <h2 className="text-xl font-extrabold tracking-tight leading-tight line-clamp-2">{product.name}</h2>
                      <div className="flex items-baseline gap-2 mt-3">
                        <span className="text-2xl font-black text-zinc-900">{formatCurrency(product.price)}</span>
                        {hasDiscount && <span className="text-sm text-zinc-400 line-through font-medium">{formatCurrency(product.comparePrice!)}</span>}
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1">ou 3x de {formatCurrency(product.price / 3)} sem juros</p>
                      <div className="mt-2.5 flex items-center gap-3">
                        {!inStock || outOfStock ? <span className="text-[11px] font-bold text-red-500">Esgotado</span>
                          : lowStock ? <span className="text-[11px] font-bold text-amber-600">Últimas {product.quantity} unidades!</span>
                          : <span className="text-[11px] font-bold text-emerald-600">Em estoque</span>
                        }
                        {showReviews && product.reviewCount > 0 && (
                          <span className="text-[11px] text-amber-500 font-bold flex items-center gap-0.5"><Star className="h-3.5 w-3.5 fill-amber-500" />{product.averageRating} ({product.reviewCount})</span>
                        )}
                      </div>
                      {freeShippingMin && (
                        <p className="text-[10px] text-emerald-600 font-semibold mt-2 flex items-center gap-1"><Truck className="h-3 w-3" />Frete grátis acima de {formatCurrency(freeShippingMin)}</p>
                      )}
                    </section>

                    {/* Mobile: Variants */}
                    <section className="md:hidden space-y-5" aria-label="Opções">
                      {product.variants.length > 0 && product.variants.map(variant => (
                        <div key={variant.id}>
                          <span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2.5 block">{variant.name}</span>
                          <div className="flex flex-wrap gap-2">
                            {variant.options.map(option => (
                              <button key={option} onClick={() => setSelectedVariants(prev => ({ ...prev, [variant.name]: option }))}
                                className={`rounded-lg border-2 px-4 py-2.5 text-sm font-medium transition-all ${selectedVariants[variant.name] === option ? "text-white" : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"}`}
                                style={selectedVariants[variant.name] === option ? { backgroundColor: accent, borderColor: accent } : {}}>
                                {option}
                                {variant.price && <span className="ml-1.5 text-[10px] opacity-70">{formatCurrency(variant.price)}</span>}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Quantidade</span>
                        <div className="flex items-center border border-zinc-200 rounded-xl overflow-hidden">
                          <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-3.5 py-2.5 hover:bg-zinc-50 text-zinc-600 active:bg-zinc-100 transition-colors"><Minus className="h-4 w-4" /></button>
                          <span className="px-4 py-2.5 text-sm font-bold min-w-[40px] text-center border-x border-zinc-200 select-none">{quantity}</span>
                          <button onClick={() => setQuantity(quantity + 1)} className="px-3.5 py-2.5 hover:bg-zinc-50 text-zinc-600 active:bg-zinc-100 transition-colors"><Plus className="h-4 w-4" /></button>
                        </div>
                      </div>
                    </section>

                    {product.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {product.tags.map(tag => (
                          <span key={tag} className="inline-flex items-center gap-1.5 text-[11px] bg-zinc-100 text-zinc-500 px-3 py-1.5 rounded-full"><Tag className="h-3 w-3" />{tag}</span>
                        ))}
                      </div>
                    )}

                    <div className="md:hidden grid grid-cols-3 gap-3 pt-1">
                      <div className="flex flex-col items-center gap-2 py-4 px-3 rounded-xl bg-zinc-50"><Truck className="h-5 w-5 text-zinc-500" /><span className="text-[10px] font-semibold text-zinc-600 leading-tight text-center">Frete Grátis</span></div>
                      <div className="flex flex-col items-center gap-2 py-4 px-3 rounded-xl bg-zinc-50"><Shield className="h-5 w-5 text-zinc-500" /><span className="text-[10px] font-semibold text-zinc-600 leading-tight text-center">Compra Segura</span></div>
                      <div className="flex flex-col items-center gap-2 py-4 px-3 rounded-xl bg-zinc-50"><RotateCcw className="h-5 w-5 text-zinc-500" /><span className="text-[10px] font-semibold text-zinc-600 leading-tight text-center">Troca Fácil</span></div>
                    </div>
                    {paymentMethods.length > 0 && (
                      <p className="md:hidden text-[11px] text-zinc-400 text-center pt-1">Pague com {paymentMethods.join(", ")}</p>
                    )}
                  </div>
                )}
                {activeTab === "details" && (
                  <div className="space-y-5">
                    {product.shortDescription && <p className="text-sm font-semibold text-zinc-700">{product.shortDescription}</p>}
                    {product.description ? <p className="text-sm text-zinc-600 leading-relaxed whitespace-pre-line">{product.description}</p> : <p className="text-sm text-zinc-400">Nenhuma descrição disponível.</p>}
                    {product.brand && <div><span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1.5 block">Marca</span><span className="text-sm text-zinc-700">{product.brand}</span></div>}
                    {product.model && <div><span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1.5 block">Modelo</span><span className="text-sm text-zinc-700">{product.model}</span></div>}
                    {product.sku && <div><span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1.5 block">SKU</span><span className="text-sm text-zinc-700 font-mono">{product.sku}</span></div>}
                    {product.collections.length > 0 && (
                      <div><span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2 block">Coleções</span>
                        <div className="flex flex-wrap gap-2">{product.collections.map(col => <span key={col.id || col.slug} className="rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs font-medium text-zinc-600">{col.name}</span>)}</div>
                      </div>
                    )}
                    {product.category && (
                      <div><span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1.5 block">Categoria</span><span className="rounded-lg bg-zinc-100 px-3.5 py-1.5 text-xs font-medium text-zinc-600">{product.category}</span></div>
                    )}
                  </div>
                )}
                {activeTab === "reviews" && (
                  <div className="space-y-4">
                    {product.reviewCount > 0 ? (
                      <>
                        <div className="flex items-center gap-4 p-5 bg-amber-50 rounded-xl">
                          <span className="text-3xl font-black text-amber-600">{product.averageRating}</span>
                          <div>
                            <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-4 w-4 ${i < Math.round(product.averageRating) ? "fill-amber-500 text-amber-500" : "text-zinc-200"}`} />)}</div>
                            <p className="text-[12px] text-zinc-500 mt-1">{product.reviewCount} {product.reviewCount === 1 ? "avaliação" : "avaliações"}</p>
                          </div>
                        </div>
                        {product.reviews.slice(0, 5).map(review => (
                          <div key={review.id} className="p-4 bg-zinc-50 rounded-xl">
                            <div className="flex items-center gap-2 mb-2">
                              <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-3 w-3 ${i < review.rating ? "fill-amber-500 text-amber-500" : "text-zinc-200"}`} />)}</div>
                              {review.isVerified && <span className="text-[9px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">Verificado</span>}
                            </div>
                            {review.title && <p className="text-xs font-semibold text-zinc-800">{review.title}</p>}
                            {review.comment && <p className="text-[12px] text-zinc-600 mt-1">{review.comment}</p>}
                          </div>
                        ))}
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-12 gap-3">
                        <div className="h-14 w-14 rounded-full bg-zinc-100 flex items-center justify-center"><MessageCircle className="h-6 w-6 text-zinc-400" /></div>
                        <p className="text-sm text-zinc-500 font-medium">Nenhuma avaliação ainda</p>
                        <p className="text-[11px] text-zinc-400">Seja o primeiro a avaliar</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </main>

            {/* Desktop: Action buttons footer */}
            <footer className="hidden md:flex shrink-0 px-8 py-5 border-t border-zinc-100 gap-3 bg-white">
              {!outOfStock ? (
                <>
                  <button onClick={handleAddToCart}
                    className="flex items-center justify-center h-14 w-16 shrink-0 rounded-xl border-2 transition-all hover:opacity-90 active:scale-95 bg-transparent"
                    style={{ borderColor: accent, color: accent }}
                    aria-label="Adicionar ao carrinho">
                    <ShoppingCart className="h-5 w-5" />
                  </button>
                  <Suspense fallback={<div className="flex-1 h-14 rounded-xl bg-zinc-100 animate-pulse" />}><BuyNowButton item={cartItem} quantity={quantity} className="flex-1 h-14 rounded-xl text-[15px] font-bold gap-2" accentColor={accent} /></Suspense>
                </>
              ) : (
                <button disabled className="flex-1 h-14 rounded-xl text-[15px] font-bold bg-zinc-200 text-zinc-400 cursor-not-allowed flex items-center justify-center gap-2">Produto Esgotado</button>
              )}
            </footer>
          </div>

          {/* Mobile: Fixed bottom bar */}
          <footer className="md:hidden fixed bottom-0 left-0 right-0 z-[51] bg-white border-t border-zinc-100 px-5 py-3.5 flex gap-3 safe-area-bottom">
            {!outOfStock ? (
              <>
                <button onClick={handleAddToCart}
                  className="flex items-center justify-center h-12 w-14 shrink-0 rounded-xl border-2 transition-all hover:opacity-90 active:scale-95 bg-transparent"
                  style={{ borderColor: accent, color: accent }}
                  aria-label="Adicionar ao carrinho">
                  <ShoppingCart className="h-5 w-5" />
                </button>
                <Suspense fallback={<div className="flex-1 h-12 rounded-xl bg-zinc-100 animate-pulse" />}><BuyNowButton item={cartItem} quantity={quantity} className="flex-1 h-12 rounded-xl text-sm font-bold gap-2" accentColor={accent} /></Suspense>
              </>
            ) : (
              <button disabled className="flex-1 h-12 rounded-xl text-sm font-bold bg-zinc-200 text-zinc-400 cursor-not-allowed flex items-center justify-center gap-2">Produto Esgotado</button>
            )}
          </footer>
        </div>
      </div>

      {/* Toast */}
      {justAdded && (
        <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:w-80 z-[60] rounded-2xl bg-emerald-50 border border-emerald-100 px-4 py-3 flex items-center gap-2 shadow-lg animate-slide-in-bottom">
          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="text-sm font-medium text-emerald-700">Adicionado ao carrinho!</span>
          <button onClick={() => { openCart(); setJustAdded(false); }} className="ml-auto text-xs font-bold text-emerald-600 hover:underline">Ver carrinho</button>
        </div>
      )}
    </>
  );
}
