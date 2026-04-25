import X from "lucide-react/dist/esm/icons/x";
import ShoppingCart from "lucide-react/dist/esm/icons/shopping-cart";
import Trash2 from "lucide-react/dist/esm/icons/trash-2";
import Heart from "lucide-react/dist/esm/icons/heart";
import ArrowLeft from "lucide-react/dist/esm/icons/arrow-left";
import { useFavorites } from "../store/useFavorites";
import { useCart } from "../store/useCart";
import { formatCurrency } from "../lib/utils";

interface FavoritesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FavoritesModal({ isOpen, onClose }: FavoritesModalProps) {
  const { items, toggleFavorite } = useFavorites();
  const addItem = useCart((state) => state.addItem);

  if (!isOpen) return null;

  return (
    <div className="app-overlay animate-slide-in-bottom">
      <div className="flex flex-col h-full max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-zinc-100 shrink-0">
          <button onClick={onClose} className="p-1.5 -ml-1.5 hover:bg-zinc-100 rounded-xl transition-colors">
            <ArrowLeft className="h-5 w-5 text-zinc-700" />
          </button>
          <div className="flex items-center gap-2 flex-1">
            <Heart className="h-4 w-4 text-red-500 fill-red-500" />
            <h2 className="text-base font-bold">Favoritos</h2>
            {items.length > 0 && <span className="text-[10px] text-zinc-400 font-semibold">({items.length})</span>}
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-zinc-400">
              <Heart className="h-14 w-14 opacity-20" />
              <p className="font-medium text-sm">Nenhum favorito ainda.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="flex gap-3 p-3 rounded-2xl bg-zinc-50">
                  <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-zinc-300">📦</div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div>
                      <h3 className="font-semibold text-sm line-clamp-1">{item.name}</h3>
                      <p className="font-bold text-sm mt-0.5">{formatCurrency(item.price)}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => addItem({ ...item, quantity: 1 })}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-xs text-white font-medium hover:bg-zinc-800 transition-colors"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Add ao Carrinho
                      </button>
                      <button onClick={() => toggleFavorite(item)} className="flex items-center justify-center rounded-lg border border-zinc-200 p-2 text-zinc-400 hover:text-red-400 hover:border-red-200 transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
