import { useCart } from "../store/useCart";
import type { CartItem } from "../store/useCart";
import { getStoreBasePath } from "../lib/backend";
import Zap from "lucide-react/dist/esm/icons/zap";

interface BuyNowButtonProps {
  item: Omit<CartItem, "quantity">;
  quantity?: number;
  className?: string;
  accentColor?: string;
}

export function BuyNowButton({ item, quantity = 1, className, accentColor }: BuyNowButtonProps) {
  const addItem = useCart((state) => state.addItem);
  const handleBuyNow = () => {
    addItem({ ...item, quantity });
    const basePath = getStoreBasePath();
    window.location.href = `${basePath}/checkout`;
  };

  const color = accentColor || "#000";

  return (
    <button onClick={handleBuyNow}
      className={`flex items-center justify-center gap-2 rounded-lg px-6 py-3 font-bold text-white transition-all hover:brightness-110 active:scale-[0.98] shadow-lg ${className}`}
      style={{ backgroundColor: color }}>
      <Zap className="h-5 w-5" />
      Comprar Agora
    </button>
  );
}
