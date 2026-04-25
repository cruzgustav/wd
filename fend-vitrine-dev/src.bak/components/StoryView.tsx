import { useState, useEffect } from "react";
import { X, Heart, MessageCircle, Share2, ShoppingBag } from "lucide-react";
import { useFavorites } from "../store/useFavorites";
import { formatCurrency } from "../lib/utils";
import { ProductMediaCarousel } from "./ProductMediaCarousel";

interface StoryViewProps {
  product: any;
  onClose: () => void;
  onNext?: () => void;
  onPrev?: () => void;
  onProductClick?: (product: any) => void;
}

export function StoryView({ product, onClose, onNext, onPrev, onProductClick }: StoryViewProps) {
  const { toggleFavorite, isFavorite } = useFavorites();
  const [progress, setProgress] = useState(0);
  const isFav = isFavorite(product._id);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => (prev < 100 ? prev + 1 : 100));
    }, 50);
    return () => clearInterval(timer);
  }, [product]);

  return (
    <div className="app-overlay bg-black text-white">
      <div className="relative w-full h-full max-w-lg mx-auto">
        {/* Background blur */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <img src={product.images[0]} alt="background" className="w-full h-full object-cover blur-[40px] opacity-60 scale-125 transform-gpu" />
        </div>

        {/* Main image */}
        <div className="absolute inset-0 z-10 [&_.bg-zinc-100]:!bg-transparent [&_.bg-zinc-100]:!rounded-none [&_img]:!object-contain [&_video]:!object-contain">
          <ProductMediaCarousel media={product.images ?? []} />
        </div>

        {/* UI overlay */}
        <div className="absolute inset-0 z-20 flex flex-col pointer-events-none justify-between">
          {/* Top */}
          <div className="pointer-events-auto bg-gradient-to-b from-black/80 via-black/40 to-transparent pt-3 pb-6">
            <div className="flex gap-1 px-3">
              <div className="h-[3px] flex-1 bg-white/30 rounded-full overflow-hidden">
                <div className="h-full bg-white transition-all duration-50" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <div className="flex items-center justify-between px-3 mt-2">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full border-2 border-white overflow-hidden shadow-md">
                  <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
                </div>
                <div className="drop-shadow-md">
                  <p className="text-xs font-bold">{product.name}</p>
                  <p className="text-[9px] opacity-90 uppercase tracking-widest font-semibold">Destaque</p>
                </div>
              </div>
              <button onClick={onClose} className="p-1.5 hover:bg-white/20 rounded-full transition-colors drop-shadow-md">
                <X className="h-6 w-6" />
              </button>
            </div>
          </div>

          {/* Bottom */}
          <div className="pointer-events-auto bg-gradient-to-t from-black via-black/80 to-transparent p-4 pt-24">
            <div className="flex items-end justify-between gap-3">
              <div className="flex-1">
                <h2 className="text-base font-bold drop-shadow-md">{product.name}</h2>
                <p className="text-[11px] line-clamp-2 opacity-90 mt-0.5 drop-shadow-md">{product.description}</p>
                <p className="text-xl font-black mt-1.5 drop-shadow-md">{formatCurrency(product.price)}</p>
              </div>
              <div className="flex flex-col gap-4 items-center">
                <button onClick={() => toggleFavorite({ id: product._id, name: product.name, price: product.price, image: product.images[0] })} className="flex flex-col items-center gap-0.5 transition-transform active:scale-90">
                  <Heart className={`h-7 w-7 drop-shadow-md ${isFav ? "fill-red-500 text-red-500" : ""}`} />
                  <span className="text-[9px] font-bold drop-shadow-md">Amei</span>
                </button>
                <button className="flex flex-col items-center gap-0.5 transition-transform active:scale-90">
                  <MessageCircle className="h-7 w-7 drop-shadow-md" />
                  <span className="text-[9px] font-bold drop-shadow-md">12</span>
                </button>
                <button className="flex flex-col items-center gap-0.5 transition-transform active:scale-90">
                  <Share2 className="h-7 w-7 drop-shadow-md" />
                  <span className="text-[9px] font-bold drop-shadow-md">Enviar</span>
                </button>
              </div>
            </div>
            <button
              onClick={() => { if (onProductClick) onProductClick(product); onClose(); }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-white py-3.5 font-black text-black transition-transform active:scale-95 shadow-lg text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              QUERO ESTE
            </button>
          </div>
        </div>

        {/* Tap zones for prev/next */}
        <div className="absolute inset-y-28 inset-x-0 z-30 flex">
          <div className="w-1/3 h-full cursor-pointer" onClick={onPrev} />
          <div className="w-1/3 h-full" />
          <div className="w-1/3 h-full cursor-pointer" onClick={onNext} />
        </div>
      </div>
    </div>
  );
}
